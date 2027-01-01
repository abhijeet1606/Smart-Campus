require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const authRoutes = require('./src/routes/auth');
const complaintRoutes = require('./src/routes/complaints');
const feedbackRoutes = require('./src/routes/feedback');

const app = express();
const PORT = process.env.PORT || 3000;
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/feedback', feedbackRoutes);
app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'Smart Campus API', database: 'Amazon DynamoDB', region: process.env.AWS_REGION || 'ap-south-1' }));
app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ message: 'API route not found' });
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});
app.use((err, _req, res, _next) => {
  console.error('Request error:', err);
  res.status(400).json({ message: err.message || 'Invalid request.' });
});
app.listen(PORT, () => console.log(`Smart Campus (DynamoDB) running at http://localhost:${PORT}`));
