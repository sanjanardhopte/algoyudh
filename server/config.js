import './env.js';

export const PORT = process.env.PORT || 4000;
export const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const MAX_PLAYERS = 4;
export const MAX_ENTRIES = 8;
export const MAX_ROOMS = 200;
export const COUNTDOWN_MS = 5000;
export const GRACE_MS = 15000;
export const PENDING_GRACE_MS = 4000;
export const CLEANUP_MS = 120000;
export const VOTE_MS = 20000;
export const MAX_MATCH_MS = 45 * 60 * 1000;
export const SUBMIT_COOLDOWN_MS = 3000;
export const RUN_COOLDOWN_MS = 1500;
export const CHAT_COOLDOWN_MS = 500;
export const DONE = new Set(['solved', 'gaveup']);

export const JWT_SECRET = process.env.JWT_SECRET;
export const ACCESS_TTL_S = 15 * 60;
export const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const REFRESH_GRACE_MS = 10 * 1000;
export const IS_PROD = process.env.NODE_ENV === 'production';
export const AVATARS = ['🦊', '🐼', '🐯', '🦉', '🐙', '🤖', '👾', '🦄', '🐲', '🚀'];