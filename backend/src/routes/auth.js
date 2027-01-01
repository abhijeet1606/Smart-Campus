const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { GetCommand, PutCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { db, TABLES } = require('../db');
const { createToken } = require('../middleware/auth');

router.post('/register', async (req, res) => {
  try {
    const { name, studentId, email, password } = req.body || {};
    if (!name || !studentId || !email || !password || String(password).length < 6)
      return res.status(400).json({ message: 'Enter all details. Password must contain at least 6 characters.' });

    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedStudentId = String(studentId).trim();
    const existingEmail = await db.send(new GetCommand({
      TableName: TABLES.users, Key: { email: normalizedEmail }, ConsistentRead: true
    }));
    if (existingEmail.Item)
      return res.status(409).json({ message: 'An account with this email or student ID already exists.' });

    // Student ID is not a table key in the provisioned schema; scan is acceptable for this small academic demo.
    const existingStudentId = await db.send(new ScanCommand({
      TableName: TABLES.users,
      FilterExpression: '#studentId = :studentId',
      ExpressionAttributeNames: { '#studentId': 'studentId' },
      ExpressionAttributeValues: { ':studentId': normalizedStudentId },
      ProjectionExpression: 'email', Limit: 100
    }));
    if ((existingStudentId.Items || []).length)
      return res.status(409).json({ message: 'An account with this email or student ID already exists.' });

    const user = {
      id: `U-${Date.now()}-${require('crypto').randomBytes(3).toString('hex')}`,
      name: String(name).trim(), studentId: normalizedStudentId, email: normalizedEmail,
      passwordHash: await bcrypt.hash(String(password), 10), role: 'student',
      createdAt: new Date().toISOString()
    };
    await db.send(new PutCommand({
      TableName: TABLES.users, Item: user,
      ConditionExpression: 'attribute_not_exists(email)'
    }));
    const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    res.status(201).json({ token: createToken(safeUser), user: safeUser });
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException')
      return res.status(409).json({ message: 'An account with this email already exists.' });
    console.error('Registration error:', err);
    res.status(500).json({ message: 'Could not create account. Check DynamoDB permissions and table configuration.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const result = await db.send(new GetCommand({ TableName: TABLES.users, Key: { email: normalizedEmail } }));
    const user = result.Item;
    if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash || '')))
      return res.status(401).json({ message: 'Invalid email or password.' });
    const safeUser = { id: user.id, name: user.name, email: user.email, role: 'student' };
    res.json({ token: createToken(safeUser), user: safeUser });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Could not log in. Check DynamoDB connection and permissions.' });
  }
});

router.post('/admin/login', (req, res) => {
  const { email, password } = req.body || {};
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@smartcampus.demo').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
  if (String(email || '').trim().toLowerCase() !== adminEmail || password !== adminPassword)
    return res.status(401).json({ message: 'Incorrect administrator credentials.' });
  const user = { id: 'admin', name: 'Campus Administrator', email: adminEmail, role: 'admin' };
  res.json({ token: createToken(user), user });
});
module.exports = router;
