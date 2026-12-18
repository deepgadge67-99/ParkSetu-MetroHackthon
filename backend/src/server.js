import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import prisma, { checkDatabaseConnection } from './config/prisma.js';
import { initSocketServer } from './realtime/socketServer.js';

let server;

async function startServer() {
  const dbStatus = await checkDatabaseConnection();

  if (dbStatus.connected) {
    console.log('[DB] PostgreSQL connected via Prisma.');
  } else {
    console.warn(`[DB] PostgreSQL not reachable yet: ${dbStatus.error}`);
  }

  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  server = httpServer.listen(env.port, () => {
    console.log(
      `[Server] ParkSmart Nagpur backend + Socket.IO running on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });
}

async function shutdown(signal) {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await prisma.$disconnect();
      console.log('[Server] Closed HTTP server and disconnected Prisma.');
      process.exit(0);
    });
  } else {
    await prisma.$disconnect();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer().catch(async (error) => {
  console.error('[Server] Fatal startup error:', error);
  await prisma.$disconnect();
  process.exit(1);
});
