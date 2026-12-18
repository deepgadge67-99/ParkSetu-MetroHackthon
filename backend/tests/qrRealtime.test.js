import http from 'node:http';
import { after, before, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { io as createClientSocket } from 'socket.io-client';
import app from '../src/app.js';
import { ROLES } from '../src/constants/roles.js';
import { bookingModel } from '../src/models/booking.model.js';
import { notificationModel } from '../src/models/notification.model.js';
import { providerModel } from '../src/models/provider.model.js';
import { userModel } from '../src/models/user.model.js';
import { initSocketServer } from '../src/realtime/socketServer.js';

let server;
let baseUrl;
let socketBaseUrl;

const usersMap = new Map();
const locationsMap = new Map();
const bookingsMap = new Map();
const sessionsMap = new Map();
const availabilityHistoryList = [];

function extractCookie(response) {
  const setCookie = response.headers.get('set-cookie');
  if (!setCookie) return null;
  return setCookie.split(';')[0];
}

async function request(path, { method = 'GET', body, cookie } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, json, cookie: extractCookie(res) };
}

function buildMockTx() {
  return {
    parkingLocation: {
      findUnique: async ({ where }) => locationsMap.get(where.id) || null,
      update: async ({ where, data }) => {
        const updated = { ...locationsMap.get(where.id), ...data };
        locationsMap.set(where.id, updated);
        return updated;
      },
    },
    booking: {
      findFirst: async () => null,
      update: async ({ where, data }) => {
        const updated = { ...bookingsMap.get(where.id), ...data };
        bookingsMap.set(where.id, updated);
        return updated;
      },
    },
    parkingSession: {
      findFirst: async ({ where }) => {
        return (
          Array.from(sessionsMap.values()).find((s) => {
            if (where.status && s.status !== where.status) return false;
            if (where.parkingLocationId && s.parkingLocationId !== where.parkingLocationId) {
              return false;
            }
            if (where.vehicleNumber && s.vehicleNumber !== where.vehicleNumber) return false;
            if (where.OR) {
              return where.OR.some(
                (cond) =>
                  (cond.vehicleNumber && s.vehicleNumber === cond.vehicleNumber) ||
                  (cond.driverId && s.driverId === cond.driverId)
              );
            }
            return true;
          }) || null
        );
      },
      create: async ({ data }) => {
        const id = `sess-${sessionsMap.size + 1}`;
        const created = { id, ...data, createdAt: new Date(), updatedAt: new Date() };
        sessionsMap.set(id, created);
        return { ...created, parkingLocation: locationsMap.get(created.parkingLocationId) };
      },
      update: async ({ where, data }) => {
        const updated = { ...sessionsMap.get(where.id), ...data };
        sessionsMap.set(where.id, updated);
        return { ...updated, parkingLocation: locationsMap.get(updated.parkingLocationId) };
      },
    },
    availabilityHistory: {
      create: async ({ data }) => {
        const entry = { id: `hist-${availabilityHistoryList.length + 1}`, ...data, recordedAt: new Date() };
        availabilityHistoryList.unshift(entry);
        return entry;
      },
    },
  };
}

async function resetFixtures() {
  usersMap.clear();
  locationsMap.clear();
  bookingsMap.clear();
  sessionsMap.clear();
  availabilityHistoryList.length = 0;

  const passwordHash = await bcrypt.hash('Password@123', 4);
  usersMap.set('driver-1', {
    id: 'driver-1',
    fullName: 'Aarav Deshmukh',
    email: 'driver@nagpur.in',
    passwordHash,
    role: ROLES.DRIVER,
    isActive: true,
    tokenVersion: 0,
  });
  usersMap.set('prov-1', {
    id: 'prov-1',
    fullName: 'Sitabuldi Provider',
    email: 'provider@nagpur.in',
    passwordHash,
    role: ROLES.PARKING_PROVIDER,
    isActive: true,
    tokenVersion: 0,
  });

  locationsMap.set('loc-1', {
    id: 'loc-1',
    name: 'Modi Lane Corner Parking',
    slug: 'modi-lane-corner',
    area: 'Sitabuldi',
    carCapacity: 10,
    bikeCapacity: 15,
    totalCapacity: 25,
    availableCarSpaces: 5,
    availableBikeSpaces: 10,
    supportsCar: true,
    supportsBike: true,
    isFree: false,
    carRatePerHour: 20,
    bikeRatePerHour: 10,
    approvalStatus: 'APPROVED',
    isVerified: true,
    qrTokenSecret: 'initial-secret-abc',
    availabilitySource: 'PROVIDER_MANUAL',
    lastAvailabilityAt: new Date(),
    providerId: 'prov-1',
  });
}

describe('QR Parking & Real-Time Socket.IO System', () => {
  before(async () => {
    mock.method(userModel, 'findByEmail', async (email) => {
      for (const u of usersMap.values()) {
        if (u.email === email) return { ...u };
      }
      return null;
    });
    mock.method(userModel, 'findSafeById', async (id) => {
      const u = usersMap.get(id);
      if (!u) return null;
      const { passwordHash: _ph, ...safe } = u;
      return { ...safe };
    });
    mock.method(providerModel, 'findLocationById', async (id) => locationsMap.get(id) || null);
    mock.method(providerModel, 'updateLocation', async (id, data) => {
      const updated = { ...locationsMap.get(id), ...data };
      locationsMap.set(id, updated);
      return updated;
    });
    mock.method(bookingModel, 'runTransaction', async (fn) => fn(buildMockTx()));
    mock.method(notificationModel, 'findUsersWithUpcomingBookings', async () => []);

    const httpServer = http.createServer(app);
    initSocketServer(httpServer);

    await new Promise((resolve) => {
      server = httpServer.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api/v1`;
        socketBaseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  beforeEach(async () => {
    await resetFixtures();
  });

  after(async () => {
    mock.restoreAll();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('issues signed QR tokens to owner providers, rejects forged/rotated tokens, and prevents duplicate QR sessions', async () => {
    const providerLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'provider@nagpur.in', password: 'Password@123' },
    });
    const driverLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'driver@nagpur.in', password: 'Password@123' },
    });

    // Driver cannot generate provider QR codes
    assert.equal(
      (await request('/qr/location/loc-1', { cookie: driverLogin.cookie })).status,
      403
    );

    const qrRes = await request('/qr/location/loc-1', { cookie: providerLogin.cookie });
    assert.equal(qrRes.status, 200);
    assert.ok(qrRes.json.data.qrToken);
    assert.ok(qrRes.json.data.qrDataUrl.startsWith('data:image/png;base64,'));

    // Forged QR token rejected (401)
    const forgedToken = jwt.sign(
      { kind: 'PARKSMART_LOCATION_QR', locationId: 'loc-1' },
      'wrong-secret'
    );
    const forgedRes = await request('/qr/scan', {
      method: 'POST',
      cookie: driverLogin.cookie,
      body: {
        qrToken: forgedToken,
        action: 'CHECK_IN',
        vehicleType: 'CAR',
        vehicleNumber: 'MH-31-AB-4821',
      },
    });
    assert.equal(forgedRes.status, 401);

    // Valid QR check-in updates capacity & records AvailabilityHistory
    const scanIn = await request('/qr/scan', {
      method: 'POST',
      cookie: driverLogin.cookie,
      body: {
        qrToken: qrRes.json.data.qrToken,
        action: 'CHECK_IN',
        vehicleType: 'CAR',
        vehicleNumber: 'MH-31-AB-4821',
      },
    });
    assert.equal(scanIn.status, 201);
    assert.equal(locationsMap.get('loc-1').availableCarSpaces, 4);
    assert.equal(availabilityHistoryList.length, 1);
    assert.equal(availabilityHistoryList[0].source, 'QR_SCAN');

    // Repeated scan prevented from creating duplicate active session (409)
    const duplicateScan = await request('/qr/scan', {
      method: 'POST',
      cookie: driverLogin.cookie,
      body: {
        qrToken: qrRes.json.data.qrToken,
        action: 'CHECK_IN',
        vehicleType: 'CAR',
        vehicleNumber: 'MH-31-AB-4821',
      },
    });
    assert.equal(duplicateScan.status, 409);

    // QR check-out completes session & restores capacity
    const scanOut = await request('/qr/scan', {
      method: 'POST',
      cookie: driverLogin.cookie,
      body: {
        qrToken: qrRes.json.data.qrToken,
        action: 'CHECK_OUT',
        vehicleNumber: 'MH-31-AB-4821',
      },
    });
    assert.equal(scanOut.status, 200);
    assert.equal(scanOut.json.data.session.status, 'COMPLETED');
    assert.equal(locationsMap.get('loc-1').availableCarSpaces, 5);

    // Rotating QR invalidates old token
    const rotateRes = await request('/qr/location/loc-1/rotate', {
      method: 'POST',
      cookie: providerLogin.cookie,
    });
    assert.equal(rotateRes.status, 200);
    assert.notEqual(rotateRes.json.data.qrToken, qrRes.json.data.qrToken);

    const oldTokenScan = await request('/qr/scan', {
      method: 'POST',
      cookie: driverLogin.cookie,
      body: {
        qrToken: qrRes.json.data.qrToken,
        action: 'CHECK_IN',
        vehicleType: 'CAR',
        vehicleNumber: 'MH-31-AB-4821',
      },
    });
    assert.equal(oldTokenScan.status, 401);
  });

  it('rejects unauthenticated Socket.IO clients and broadcasts real-time updates to authenticated clients', async () => {
    // 1. Unauthenticated Socket.IO connection fails
    await assert.rejects(
      () =>
        new Promise((resolve, reject) => {
          const sock = createClientSocket(socketBaseUrl, { transports: ['websocket'] });
          sock.on('connect', () => {
            sock.disconnect();
            resolve();
          });
          sock.on('connect_error', (err) => {
            sock.disconnect();
            reject(err);
          });
        })
    );

    // 2. Authenticated Driver Socket receives real-time update on QR check-in
    const driverLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'driver@nagpur.in', password: 'Password@123' },
    });
    const providerLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'provider@nagpur.in', password: 'Password@123' },
    });
    const qrRes = await request('/qr/location/loc-1', { cookie: providerLogin.cookie });

    const socket = createClientSocket(socketBaseUrl, {
      extraHeaders: { Cookie: driverLogin.cookie },
      transports: ['websocket'],
    });

    const updatePromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timed out waiting for Socket.IO event')), 4000);
      socket.on('parking:availability_updated', (payload) => {
        clearTimeout(timeout);
        resolve(payload);
      });
    });

    await new Promise((resolve, reject) => {
      socket.on('connect', resolve);
      socket.on('connect_error', reject);
    });

    await request('/qr/scan', {
      method: 'POST',
      cookie: driverLogin.cookie,
      body: {
        qrToken: qrRes.json.data.qrToken,
        action: 'CHECK_IN',
        vehicleType: 'CAR',
        vehicleNumber: 'MH-31-AB-7777',
      },
    });

    const broadcast = await updatePromise;
    socket.disconnect();

    assert.equal(broadcast.locationId, 'loc-1');
    assert.equal(broadcast.availableCarSpaces, 4);
    assert.equal(broadcast.availabilitySource, 'QR_SCAN');
  });
});
