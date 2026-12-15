import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

async function main() {
  await connectDB();
  const app = createApp();
  const server = http.createServer(app);

  const io = new SocketIOServer(server, {
    cors: { origin: env.CLIENT_URL, credentials: true },
  });

  io.on('connection', (socket) => {
    // client can join personal room for notifications
    const userId = socket.handshake.auth?.userId;
    if (userId) socket.join(`user:${userId}`);
    socket.on('join-user', (uid: string) => {
      if (uid) socket.join(`user:${uid}`);
    });
    socket.on('join-room', (roomId: string) => {
      if (roomId) socket.join(`room:${roomId}`);
    });
  });

  // make io accessible to routes if needed later
  app.set('io', io);

  server.listen(env.PORT, '0.0.0.0', () => {
    console.log(`🚀 Moodly API running on http://localhost:${env.PORT}`);
  });

  const shutdown = () => {
    console.log('Shutting down...');
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
