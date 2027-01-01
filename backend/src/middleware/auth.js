const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'local-development-secret-change-before-deployment';
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please sign in to continue.' });
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch (_err) { return res.status(401).json({ message: 'Your session has expired. Please sign in again.' }); }
}
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Administrator access required.' });
  next();
}
function createToken(payload) { return jwt.sign(payload, SECRET, { expiresIn: '8h' }); }
module.exports = { requireAuth, requireAdmin, createToken };
