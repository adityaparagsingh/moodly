import express from 'express';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import friendRoutes from './routes/friends.js';
import roomRoutes from './routes/rooms.js';
import ratingRoutes from './routes/ratings.js';
import memoryRoutes from './routes/memories.js';
import stickerRoutes from './routes/stickers.js';
import notificationRoutes from './routes/notifications.js';
import streakRoutes from './routes/streaks.js';
import dashboardRoutes from './routes/dashboard.js';
import chatRoutes from './routes/chat.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  const allowedOrigins = env.CLIENT_URL.split(',').map((s) => s.trim()).filter(Boolean);
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true); // mobile apps / curl
        if (allowedOrigins.includes(origin)) return cb(null, true);
        try {
          const u = new URL(origin);
          const isLocal = ['localhost', '127.0.0.1', '0.0.0.0'].includes(u.hostname);
          if (isLocal) return cb(null, true);
          const host = u.hostname;
          if (host.endsWith('.vercel.app')) return cb(null, true);
          if (host.endsWith('.loca.lt') || host.endsWith('.trycloudflare.com') || host.endsWith('.ngrok-free.app')) return cb(null, true);
        } catch {}
        return cb(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(mongoSanitize());
  if (env.NODE_ENV !== 'test') app.use(morgan('dev'));

  app.use(
    '/api/',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.use('/uploads', express.static(path.resolve('uploads')));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, name: 'Moodly API', ts: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/friends', friendRoutes);
  app.use('/api/rooms', roomRoutes);
  app.use('/api/ratings', ratingRoutes);
  app.use('/api/memories', memoryRoutes);
  app.use('/api/stickers', stickerRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/streaks', streakRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/chat', chatRoutes);

  // Serve built client (single-origin deploy)
  const clientDist = path.resolve('../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(clientDist, 'index.html'), (err) => {
      if (err) next();
    });
  });

  app.use((req, res) => {
    res.status(404).json({ message: `Not found: ${req.method} ${req.path}` });
  });

  app.use(errorHandler);
  return app;
}
