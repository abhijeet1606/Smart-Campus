
const router = require('express').Router();
const multer = require('multer');
const crypto = require('crypto');

const {
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand
} = require('@aws-sdk/lib-dynamodb');

const {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand
} = require('@aws-sdk/client-s3');

const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const { db, TABLES, COMPLAINTS_INDEX } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { publishNotification } = require('../notifications');

const AWS_REGION = process.env.AWS_REGION || 'ap-south-1';
const S3_BUCKET = process.env.S3_BUCKET;

const s3 = new S3Client({ region: AWS_REGION });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image attachments are allowed.'));
    }
  }
});

async function scanAll(params) {
  const items = [];
  let ExclusiveStartKey;

  do {
    const page = await db.send(
      new ScanCommand({ ...params, ExclusiveStartKey })
    );

    items.push(...(page.Items || []));
    ExclusiveStartKey = page.LastEvaluatedKey;

  } while (ExclusiveStartKey);

  return items;
}

// Get complaints
router.get('/', requireAuth, async (req, res) => {
  try {
    let list;

    if (req.user.role === 'admin') {
      list = await scanAll({
        TableName: TABLES.complaints
      });
    } else {
      const result = await db.send(new QueryCommand({
        TableName: TABLES.complaints,
        IndexName: COMPLAINTS_INDEX,
        KeyConditionExpression: 'userId = :userId',
        ExpressionAttributeValues: {
          ':userId': req.user.id
        },
        ScanIndexForward: false
      }));

      list = result.Items || [];
    }

    list.sort((a, b) =>
      String(b.createdAt).localeCompare(String(a.createdAt))
    );

    res.json({ complaints: list });

  } catch (err) {
    console.error('Load complaints error:', err);

    res.status(500).json({
      message: 'Could not load complaints. Check the complaints table and GSI.'
    });
  }
});

// Submit a complaint
router.post('/', requireAuth, upload.single('attachment'), async (req, res) => {
  let uploadedObjectKey = null;

  try {
    const { category, priority, subject, description } = req.body || {};

    if (!category || !priority || !subject || !description) {
      return res.status(400).json({
        message: 'Please complete all required complaint fields.'
      });
    }

    if (req.file && !S3_BUCKET) {
      return res.status(500).json({
        message: 'S3_BUCKET is not configured in the backend .env file.'
      });
    }

    const createdAt = new Date().toISOString();
    const complaintId = `SC-${new Date().getFullYear()}-${crypto.randomUUID()}`;

    let attachment = null;

    // Upload image to private S3 bucket
    if (req.file) {
      const safeName = req.file.originalname.replace(
        /[^a-zA-Z0-9._-]/g,
        '_'
      );

      uploadedObjectKey =
        `complaints/${req.user.id}/${complaintId}/${Date.now()}-${safeName}`;

      await s3.send(new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: uploadedObjectKey,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
        ServerSideEncryption: 'AES256'
      }));

      attachment = {
        bucket: S3_BUCKET,
        key: uploadedObjectKey,
        fileName: req.file.originalname,
        contentType: req.file.mimetype,
        size: req.file.size
      };
    }

    const complaint = {
      id: complaintId,
      complaintId,
      userId: req.user.id,
      studentName: req.user.name,
      studentEmail: req.user.email,
      category,
      priority,
      subject: String(subject).trim(),
      description: String(description).trim(),
      attachment,

      // Retained for compatibility with older frontend code.
      imageUrl: null,

      status: 'Submitted',
      createdAt
    };

    try {
      await db.send(new PutCommand({
        TableName: TABLES.complaints,
        Item: complaint,
        ConditionExpression: 'attribute_not_exists(complaintId)'
      }));

    } catch (dbError) {
      // Remove uploaded image if DynamoDB save fails.
      if (uploadedObjectKey) {
        await s3.send(new DeleteObjectCommand({
          Bucket: S3_BUCKET,
          Key: uploadedObjectKey
        })).catch(cleanupError => {
          console.error(
            'Could not clean up S3 upload after database failure:',
            cleanupError
          );
        });
      }

      throw dbError;
    }

    // SNS notification for new complaint
    await publishNotification(
      'New Smart Campus complaint submitted',
      `A new complaint has been submitted.
Complaint ID: ${complaint.complaintId}
Student: ${complaint.studentName}
Category: ${complaint.category}
Subject: ${complaint.subject}
Priority: ${complaint.priority}
Status: ${complaint.status}`
    );

    res.status(201).json({
      complaint,
      message: 'Complaint submitted successfully.'
    });

  } catch (err) {
    console.error('Submit complaint error:', err);

    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: 'Please choose an image smaller than 1 MB.'
      });
    }

    if (err.message === 'Only image attachments are allowed.') {
      return res.status(400).json({
        message: err.message
      });
    }

    res.status(500).json({
      message: 'Could not submit complaint. Check DynamoDB and S3 permissions/configuration.'
    });
  }
});

// Generate secure pre-signed URL for complaint attachment
router.get('/:id/attachment-url', requireAuth, async (req, res) => {
  try {
    if (!S3_BUCKET) {
      return res.status(500).json({
        message: 'S3_BUCKET is not configured.'
      });
    }

    const result = await db.send(new GetCommand({
      TableName: TABLES.complaints,
      Key: { complaintId: req.params.id }
    }));

    const complaint = result.Item;

    if (!complaint) {
      return res.status(404).json({
        message: 'Complaint not found.'
      });
    }

    // Students can only access their own attachments.
    // Admins can access all complaint attachments.
    if (
      req.user.role !== 'admin' &&
      complaint.userId !== req.user.id
    ) {
      return res.status(403).json({
        message: 'You are not allowed to access this attachment.'
      });
    }

    if (!complaint.attachment || !complaint.attachment.key) {
      return res.status(404).json({
        message: 'No S3 attachment is available for this complaint.'
      });
    }

    const url = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: complaint.attachment.bucket || S3_BUCKET,
        Key: complaint.attachment.key
      }),
      { expiresIn: 300 }
    );

    res.json({
      url,
      expiresIn: 300
    });

  } catch (err) {
    console.error('Create attachment URL error:', err);

    res.status(500).json({
      message: 'Could not generate the attachment link. Check S3 permissions.'
    });
  }
});

// Update complaint status (Admin only)
router.patch('/:id/status', requireAuth, requireAdmin, async (req, res) => {
  const allowed = [
    'Submitted',
    'Under Review',
    'In Progress',
    'Resolved',
    'Rejected'
  ];

  const { status } = req.body || {};

  if (!allowed.includes(status)) {
    return res.status(400).json({
      message: 'Invalid complaint status.'
    });
  }

  try {
    const existing = await db.send(new GetCommand({
      TableName: TABLES.complaints,
      Key: { complaintId: req.params.id }
    }));

    if (!existing.Item) {
      return res.status(404).json({
        message: 'Complaint not found.'
      });
    }

    const result = await db.send(new UpdateCommand({
      TableName: TABLES.complaints,
      Key: { complaintId: req.params.id },

      UpdateExpression:
        'SET #status = :status, updatedAt = :updatedAt',

      ExpressionAttributeNames: {
        '#status': 'status'
      },

      ExpressionAttributeValues: {
        ':status': status,
        ':updatedAt': new Date().toISOString()
      },

      ReturnValues: 'ALL_NEW'
    }));

    // SNS notification for status update
    await publishNotification(
      'Smart Campus complaint status updated',
      `A complaint status has been updated.
Complaint ID: ${result.Attributes.complaintId}
Student: ${result.Attributes.studentName || 'Student'}
New status: ${status}`
    );

    res.json({
      complaint: result.Attributes,
      message: 'Complaint status updated.'
    });

  } catch (err) {
    console.error('Update complaint status error:', err);

    res.status(500).json({
      message: 'Could not update complaint status.'
    });
  }
});

module.exports = router;
