import './env.js';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { rateLimit } from 'express-rate-limit';
import { Server } from 'socket.io';

import { ALLOWED_ORIGINS, JWT_SECRET, PORT } from './config.js';
import { verifyAccess } from './auth/tokens.js';
import { cleanupStrays, runnerMode } from './runner.js';
import { applySecurity, limitSockets } from './security.js';
import { setIo } from './services/io.js';
import authRouter from './routes/auth.js';
import meRouter from './routes/me.js';
import roomsRouter from './routes/rooms.js';
import quizRouter from './routes/quiz.js';
import publicRouter from './routes/public.js';
import { registerSockets } from './sockets/index.js';

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is missing in server/.env');
  process.exit(1);
}
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('JWT_SECRET is missing or shorter than 32 characters in server/.env');
  process.exit(1);
}

process.on('unhandledRejection', (err) => console.error('unhandled rejection:', err));

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 1e5,
  cors: { origin: ALLOWED_ORIGINS, methods: ['GET', 'POST'] }
});
setIo(io);

applySecurity(app, ALLOWED_ORIGINS);
limitSockets(io);

// guests may connect (public chat). Players are identified only by a verified token.
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  const user = token ? verifyAccess(token) : null;
  if (user) socket.data.user = user;
  next();
});

app.use(
  cors({
    credentials: true,
    origin: (origin, callback) =>
      !origin || ALLOWED_ORIGINS.includes(origin)
        ? callback(null, true)
        : callback(new Error('origin not allowed'))
  })
);
app.use(express.json({ limit: '50kb' }));
app.use('/api/', rateLimit({ windowMs: 60 * 1000, limit: 120 }));

app.use('/api/auth', authRouter);
app.use('/api/me', meRouter);
app.use('/api/rooms', roomsRouter);
app.use('/api/quiz', quizRouter);
app.use('/api', publicRouter);

// production: one server hosts the API and the built client, so cookies stay same-origin
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { maxAge: '1h' }));
  app.use((req, res, next) =>
    req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/socket.io')
      ? res.sendFile(path.join(dist, 'index.html'))
      : next()
  );
}

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ error: 'server error' });
});

registerSockets(io);

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('connected to mongodb');
    console.log(`code runner: ${runnerMode}`);
    cleanupStrays().catch((err) => console.error('docker not reachable:', err.message));
    server.listen(PORT, () => console.log(`server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('mongodb connection error:', err.message);
    process.exit(1);
  });
