import helmet from 'helmet';

const IS_PROD = process.env.NODE_ENV === 'production';

export function applySecurity(app, allowedOrigins) {
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);

  app.use(
    helmet({
      contentSecurityPolicy: IS_PROD
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'", 'https://cdn.jsdelivr.net', 'https://challenges.cloudflare.com'],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
              fontSrc: ["'self'", 'data:', 'https://cdn.jsdelivr.net'],
              imgSrc: ["'self'", 'data:', 'blob:'],
              workerSrc: ["'self'", 'blob:'],
              connectSrc: ["'self'", 'ws:', 'wss:', 'https://cdn.jsdelivr.net', 'https://challenges.cloudflare.com'],
              frameSrc: ['https://challenges.cloudflare.com'],
              objectSrc: ["'none'"],
              baseUri: ["'self'"],
              upgradeInsecureRequests: null,
              frameAncestors: ["'none'"]
            }
          }
        : false,
      crossOriginEmbedderPolicy: false
    })
  );

  // blocks cross-site form posts and fetches that carry the login cookie
  app.use((req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origin = req.get('origin');
    if (origin && !allowedOrigins.includes(origin)) return res.status(403).json({ error: 'origin not allowed' });
    next();
  });
}

export function clientIp(socket) {
  const forwarded = socket.handshake.headers['x-forwarded-for'];
  if (process.env.TRUST_PROXY && forwarded) return String(forwarded).split(',')[0].trim();
  return socket.handshake.address;
}

const perIp = new Map();
const MAX_SOCKETS_PER_IP = Number(process.env.MAX_SOCKETS_PER_IP) || 15;

export function limitSockets(io) {
  io.use((socket, next) => {
    const ip = clientIp(socket);
    const count = perIp.get(ip) ?? 0;
    if (count >= MAX_SOCKETS_PER_IP) return next(new Error('too many connections'));
    perIp.set(ip, count + 1);
    socket.on('disconnect', () => {
      const left = (perIp.get(ip) ?? 1) - 1;
      if (left <= 0) perIp.delete(ip);
      else perIp.set(ip, left);
    });
    next();
  });

  // one socket may send at most 80 events per 10 seconds, then it is dropped
  io.on('connection', (socket) => {
    let windowStart = Date.now();
    let events = 0;
    socket.use((_packet, next) => {
      const now = Date.now();
      if (now - windowStart > 10000) {
        windowStart = now;
        events = 0;
      }
      events += 1;
      if (events > 80) return socket.disconnect(true);
      next();
    });
  });
}
