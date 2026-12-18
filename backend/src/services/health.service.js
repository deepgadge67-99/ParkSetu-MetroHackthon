import { env } from '../config/env.js';
import { checkDatabaseConnection } from '../config/prisma.js';

export async function getSystemHealth() {
  const dbStatus = await checkDatabaseConnection();

  return {
    status: dbStatus.connected ? 'ok' : 'degraded',
    service: 'ParkSmart Nagpur API',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      provider: 'postgresql',
      status: dbStatus.connected ? 'connected' : 'disconnected',
      ...(env.nodeEnv === 'development' && dbStatus.error ? { detail: dbStatus.error } : {}),
    },
  };
}
