import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { userModel } from '../models/user.model.js';
import { verifyAuthToken } from '../utils/jwt.js';

let ioInstance = null;

function parseCookieHeader(cookieHeader = '') {
  const result = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function formatFreshness(lastAvailabilityAt) {
  const ms = new Date(lastAvailabilityAt).getTime();
  const ageMinutes = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (ageMinutes < 1) return { ageMinutes: 0, label: 'Just now', tier: 'fresh' };
  if (ageMinutes <= 5) return { ageMinutes, label: `${ageMinutes} mins ago`, tier: 'fresh' };
  if (ageMinutes <= 30) return { ageMinutes, label: `${ageMinutes} mins ago`, tier: 'recent' };
  return { ageMinutes, label: `${ageMinutes} mins ago`, tier: 'stale' };
}

function computeStatus(available, capacity) {
  if (available <= 0) return 'full';
  const ratio = capacity > 0 ? available / capacity : 0;
  if (available <= 10 || ratio <= 0.25) return 'limited';
  return 'available';
}

export function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin || env.clientUrls.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Socket CORS blocked origin: ${origin}`));
      },
      credentials: true,
    },
  });

  // Authenticate every Socket.IO connection via HttpOnly JWT cookie or auth token
  ioInstance.use(async (socket, next) => {
    try {
      const cookies = parseCookieHeader(socket.handshake.headers?.cookie || '');
      const token =
        cookies[env.authCookieName] || socket.handshake.auth?.token || null;

      if (!token) {
        return next(new Error('Unauthorized: authentication cookie required for live updates.'));
      }

      const decoded = verifyAuthToken(token);
      if (!decoded?.sub) {
        return next(new Error('Unauthorized: invalid socket token.'));
      }

      const user = await userModel.findSafeById(decoded.sub);
      if (!user || !user.isActive || user.tokenVersion !== decoded.tokenVersion) {
        return next(new Error('Unauthorized: session inactive or expired.'));
      }

      socket.user = {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      };
      return next();
    } catch {
      return next(new Error('Unauthorized: invalid or expired session.'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const { id, role } = socket.user;
    socket.join(`user:${id}`);
    socket.join(`role:${role}`);

    if (role === 'PARKING_PROVIDER') {
      socket.join(`provider:${id}`);
    }

    // Never accept occupancy values from clients — server is the sole source of truth.
    socket.emit('realtime:connected', {
      connected: true,
      userId: id,
      role,
      timestamp: new Date().toISOString(),
    });
  });

  return ioInstance;
}

export function getSocketServer() {
  return ioInstance;
}

export function emitAvailabilityUpdate(location, historyEntry = null) {
  if (!ioInstance || !location) return;

  const totalAvailable = location.availableCarSpaces + location.availableBikeSpaces;
  const payload = {
    locationId: location.id,
    name: location.name,
    area: location.area,
    carCapacity: location.carCapacity,
    bikeCapacity: location.bikeCapacity,
    totalCapacity: location.totalCapacity,
    availableCarSpaces: location.availableCarSpaces,
    availableBikeSpaces: location.availableBikeSpaces,
    occupiedSpaces: Math.max(0, location.totalCapacity - totalAvailable),
    availabilityStatus: computeStatus(totalAvailable, location.totalCapacity),
    availabilitySource: location.availabilitySource || 'PROVIDER_MANUAL',
    lastAvailabilityAt: location.lastAvailabilityAt,
    freshness: formatFreshness(location.lastAvailabilityAt),
    historyEntry,
  };

  // Broadcast only to authorized connected clients
  const targets = ioInstance
    .to('role:DRIVER')
    .to('role:ADMIN')
    .to('role:TRAFFIC_AUTHORITY');

  if (location.providerId) {
    targets.to(`provider:${location.providerId}`);
  }

  targets.emit('parking:availability_updated', payload);
}

export function emitUserNotification(userId, notification) {
  if (!ioInstance || !userId || !notification) return;
  ioInstance.to(`user:${userId}`).emit('notification:new', notification);
}
