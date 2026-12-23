import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import User from '../models/User.js';
import Session from '../models/Session.js';
import { AVATARS } from '../config.js';
import { hashPassword, verifyPassword } from '../auth/password.js';
import { clearCookie, endSession, rotateSession, signAccess, startSession } from '../auth/tokens.js';
import { requireAuth } from '../auth/middleware.js';
import { verifyCaptcha } from '../auth/captcha.js';

const router = Router();
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 });
const registerLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10 });

const registerSchema = z.strictObject({
  username: z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/, 'Username: 3-20 letters, numbers or underscores'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(120)
    .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter a valid email'),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    captcha: z.string().max(2048).optional()
});
const loginSchema = z.strictObject({
  identifier: z.string().trim().min(1).max(120),
  password: z.string().min(1).max(128)
});
const avatarSchema = z.strictObject({ avatar: z.enum(AVATARS) });

const publicUser = (u) => ({
  id: String(u._id),
  username: u.username,
  email: u.email,
  avatar: u.avatar,
  createdAt: u.createdAt,
  lastLoginAt: u.lastLoginAt
});

const issue = async (req, res, user, status = 200) => {
  await startSession(res, user._id, req.get('user-agent') ?? '');
  res.status(status).json({ token: signAccess(user), user: publicUser(user) });
};

router.post('/register', registerLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const { username, email, password, captcha } = parsed.data;
  if (!(await verifyCaptcha(captcha, req.ip))) {
    return res.status(400).json({ error: 'Captcha check failed. Please try again.' });
  }

  try {
    const user = await User.create({
      username,
      usernameLower: username.toLowerCase(),
      email,
      passwordHash: await hashPassword(password),
      avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
      lastLoginAt: new Date()
    });
    await issue(req, res, user, 201);
  } catch (err) {
    if (err?.code === 11000) return res.status(409).json({ error: 'That username or email is already registered' });
    throw err;
  }
});

router.post('/login', loginLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: 'Enter your username or email and password' });
  const { identifier, password } = parsed.data;

  const lookup = identifier.toLowerCase();
   const user = await User.findOne({ $or: [{ usernameLower: lookup }, { email: lookup }] });
  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    return res.status(429).json({ error: 'Too many failed attempts. Try again in a few minutes.' });
  }
  const ok = user ? await verifyPassword(password, user.passwordHash) : (await hashPassword(password), false);
  if (!ok) {
    if (user) {
      const lock = user.failedLogins + 1 >= 8;
      await User.updateOne(
        { _id: user._id },
        lock ? { $set: { failedLogins: 0, lockedUntil: new Date(Date.now() + 15 * 60 * 1000) } } : { $inc: { failedLogins: 1 } }
      );
    }
    return res.status(401).json({ error: 'Wrong username, email or password' });
  }
  user.lastLoginAt = new Date();
  user.failedLogins = 0;
  user.lockedUntil = null;
  await user.save();
  await issue(req, res, user);
});

router.post('/refresh', async (req, res) => {
  const userId = await rotateSession(req, res);
  const user = userId ? await User.findById(userId) : null;
  if (!user) {
    clearCookie(res);
    return res.status(401).json({ error: 'signed out' });
  }
  res.json({ token: signAccess(user), user: publicUser(user) });
});

router.post('/logout', async (req, res) => {
  await endSession(req, res);
  res.json({ ok: true });
});

router.post('/logout-all', requireAuth, async (req, res) => {
  await Session.deleteMany({ userId: req.user.id });
  clearCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ error: 'please log in' });
  res.json({ user: publicUser(user) });
});

router.patch('/avatar', requireAuth, async (req, res) => {
  const parsed = avatarSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: 'invalid avatar' });
  const user = await User.findByIdAndUpdate(req.user.id, { avatar: parsed.data.avatar }, { returnDocument: 'after' });
  res.json({ token: signAccess(user), user: publicUser(user) });
});

export default router;