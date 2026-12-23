import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import Session from '../models/Session.js';
import { ACCESS_TTL_S, IS_PROD, JWT_SECRET, REFRESH_GRACE_MS, REFRESH_TTL_MS } from '../config.js';

const COOKIE = 'ay_refresh';
const sha = (value) => crypto.createHash('sha256').update(value).digest('hex');
const newToken = () => crypto.randomBytes(32).toString('base64url');

export function signAccess(user) {
  return jwt.sign({ name: user.username, av: user.avatar }, JWT_SECRET, {
    subject: String(user._id),
    expiresIn: ACCESS_TTL_S,
    algorithm: 'HS256'
  });
}

export function verifyAccess(token) {
  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    return { id: payload.sub, username: payload.name, avatar: payload.av };
  } catch {
    return null;
  }
}

function setCookie(res, value) {
  res.cookie(COOKIE, value, {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    path: '/api/auth',
    maxAge: REFRESH_TTL_MS
  });
}

export const clearCookie = (res) => res.clearCookie(COOKIE, { path: '/api/auth' });

function readCookie(req) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === COOKIE) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

export async function startSession(res, userId, userAgent) {
  const raw = newToken();
  await Session.create({
    userId,
    tokenHash: sha(raw),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    userAgent: userAgent.slice(0, 200)
  });
  setCookie(res, raw);
}

// every refresh swaps the token for a new one. Presenting an old token after the
// grace window means it was copied, so the whole session is deleted.
export async function rotateSession(req, res) {
  const raw = readCookie(req);
  if (!raw) return null;
  const hash = sha(raw);
  const now = new Date();
  const next = newToken();

  const rotated = await Session.findOneAndUpdate(
    { tokenHash: hash, expiresAt: { $gt: now } },
    {
      $set: {
        tokenHash: sha(next),
        prevHash: hash,
        rotatedAt: now,
        expiresAt: new Date(now.getTime() + REFRESH_TTL_MS)
      }
    }
  ).lean();
  if (rotated) {
    setCookie(res, next);
    return rotated.userId;
  }

  const old = await Session.findOne({ prevHash: hash, expiresAt: { $gt: now } }).lean();
  if (!old) return null;
  if (old.rotatedAt && now - old.rotatedAt < REFRESH_GRACE_MS) return old.userId;
  await Session.deleteOne({ _id: old._id });
  return null;
}

export async function endSession(req, res) {
  const raw = readCookie(req);
  if (raw) {
    const hash = sha(raw);
    await Session.deleteOne({ $or: [{ tokenHash: hash }, { prevHash: hash }] });
  }
  clearCookie(res);
}