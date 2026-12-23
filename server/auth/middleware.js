import { verifyAccess } from './tokens.js';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? '';
  const user = header.startsWith('Bearer ') ? verifyAccess(header.slice(7)) : null;
  if (!user) return res.status(401).json({ error: 'please log in' });
  req.user = user;
  next();
}