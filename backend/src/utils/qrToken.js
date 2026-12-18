import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const QR_TOKEN_KIND = 'PARKSMART_LOCATION_QR';

export function generateLocationQrSecret() {
  return crypto.randomBytes(24).toString('hex');
}

function buildSigningSecret(locationQrSecret) {
  return `${env.jwtSecret}:${locationQrSecret}`;
}

export function signLocationQrToken(location) {
  if (!location?.id || !location?.qrTokenSecret) {
    throw new Error('Cannot sign QR token without location ID and qrTokenSecret.');
  }

  return jwt.sign(
    {
      kind: QR_TOKEN_KIND,
      locationId: location.id,
      slug: location.slug,
      jti: crypto.randomUUID(),
    },
    buildSigningSecret(location.qrTokenSecret),
    { algorithm: 'HS256' }
  );
}

export function decodeQrTokenUnsafe(token) {
  if (typeof token !== 'string' || !token.trim()) {
    return null;
  }
  const decoded = jwt.decode(token.trim());
  if (!decoded || typeof decoded !== 'object' || decoded.kind !== QR_TOKEN_KIND) {
    return null;
  }
  return decoded;
}

export function verifyLocationQrToken(token, location) {
  if (!location?.qrTokenSecret) {
    return null;
  }
  const decoded = jwt.verify(token.trim(), buildSigningSecret(location.qrTokenSecret), {
    algorithms: ['HS256'],
  });
  if (
    !decoded ||
    typeof decoded !== 'object' ||
    decoded.kind !== QR_TOKEN_KIND ||
    decoded.locationId !== location.id
  ) {
    throw new Error('QR token payload mismatch.');
  }
  return decoded;
}
