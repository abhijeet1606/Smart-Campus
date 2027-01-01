const router = require('express').Router();
const crypto = require('crypto');
const { PutCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { db, TABLES } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { publishNotification } = require('../notifications');

router.get('/', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const feedback = [];
    let ExclusiveStartKey;
    do {
      const page = await db.send(new ScanCommand({ TableName: TABLES.feedback, ExclusiveStartKey }));
      feedback.push(...(page.Items || []));
      ExclusiveStartKey = page.LastEvaluatedKey;
    } while (ExclusiveStartKey);
    feedback.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    res.json({ feedback });
  } catch (err) {
    console.error('Load feedback error:', err);
    res.status(500).json({ message: 'Could not load feedback.' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const { type, message } = req.body || {};
    if (!message || !String(message).trim()) return res.status(400).json({ message: 'Please enter your feedback.' });
    const item = {
      id: `FB-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      feedbackId: `FB-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      userId: req.user.id, userName: req.user.name,
      type: type || 'General suggestion', message: String(message).trim(), createdAt: new Date().toISOString()
    };
    item.id = item.feedbackId;
    await db.send(new PutCommand({ TableName: TABLES.feedback, Item: item,
      ConditionExpression: 'attribute_not_exists(feedbackId)' }));
    await publishNotification(
      'New Smart Campus feedback received',
      `New student feedback has been submitted.\nStudent: ${item.userName}\nType: ${item.type}\nFeedback: ${item.message}`
    );
    res.status(201).json({ feedback: item, message: 'Thank you! Your feedback has been submitted.' });
  } catch (err) {
    console.error('Submit feedback error:', err);
    res.status(500).json({ message: 'Could not submit feedback.' });
  }
});
module.exports = router;
