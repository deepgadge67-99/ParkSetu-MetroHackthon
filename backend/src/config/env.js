import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (value) =>
  (value || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret =
  process.env.JWT_SECRET ||
  (nodeEnv === 'production' ? '' : 'parksmart-nagpur-dev-jwt-secret-change-in-production-2026');

if (!jwtSecret) {
  throw new Error('JWT_SECRET environment variable is required in production.');
}

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT) || 5000,
  clientUrls: parseOrigins(process.env.CLIENT_URL),
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  authCookieName: process.env.AUTH_COOKIE_NAME || 'parksmart_token',
  cookieSameSite:
    process.env.AUTH_COOKIE_SAME_SITE || (nodeEnv === 'production' ? 'none' : 'lax'),
  cookieMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
};
