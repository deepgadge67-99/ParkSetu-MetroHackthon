import { after, before, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { ROLES } from '../src/constants/roles.js';
import { bookingModel } from '../src/models/booking.model.js';
import { notificationModel } from '../src/models/notification.model.js';
import { userModel } from '../src/models/user.model.js';

let server;
let baseUrl;

const usersMap = new Map();
const locationsMap = new Map();
const bookingsMap = new Map();
const sessionsMap = new Map();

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
      findMany: async ({ where }) => {
        return Array.from(bookingsMap.values()).filter((b) => {
          if (where?.status && b.status !== where.status) return false;
          if (where?.expiresAt?.lt && !(new Date(b.expiresAt) < where.expiresAt.lt)) return false;
          return true;
        });
      },
      findUnique: async ({ where }) => {
        const b = bookingsMap.get(where.id);
        if (!b) return null;
        return {
          ...b,
          parkingLocation: locationsMap.get(b.parkingLocationId),
          driver: usersMap.get(b.driverId),
        };
      },
      findFirst: async ({ where }) => {
        return (
          Array.from(bookingsMap.values()).find((b) => {
            if (where.status?.in && !where.status.in.includes(b.status)) return false;
            if (where.OR) {
              const matchesOr = where.OR.some(
                (cond) =>
                  (cond.driverId && b.driverId === cond.driverId) ||
                  (cond.vehicleNumber && b.vehicleNumber === cond.vehicleNumber)
              );
              if (!matchesOr) return false;
            }
            if (where.arrivalTime?.lt && !(new Date(b.arrivalTime) < where.arrivalTime.lt)) {
              return false;
            }
            if (where.endTime?.gt && !(new Date(b.endTime) > where.endTime.gt)) {
              return false;
            }
            return true;
          }) || null
        );
      },
      count: async ({ where }) => {
        return Array.from(bookingsMap.values()).filter((b) => {
          if (where.parkingLocationId && b.parkingLocationId !== where.parkingLocationId) return false;
          if (where.vehicleType && b.vehicleType !== where.vehicleType) return false;
          if (where.status?.in && !where.status.in.includes(b.status)) return false;
          if (where.arrivalTime?.lt && !(new Date(b.arrivalTime) < where.arrivalTime.lt)) {
            return false;
          }
          if (where.endTime?.gt && !(new Date(b.endTime) > where.endTime.gt)) {
            return false;
          }
          return true;
        }).length;
      },
      create: async ({ data }) => {
        const id = `bk-${bookingsMap.size + 1}`;
        const record = { id, ...data, createdAt: new Date(), updatedAt: new Date() };
        bookingsMap.set(id, record);
        return {
          ...record,
          parkingLocation: locationsMap.get(record.parkingLocationId),
        };
      },
      update: async ({ where, data }) => {
        const updated = { ...bookingsMap.get(where.id), ...data, updatedAt: new Date() };
        bookingsMap.set(where.id, updated);
        return {
          ...updated,
          parkingLocation: locationsMap.get(updated.parkingLocationId),
        };
      },
    },
    parkingSession: {
      findFirst: async ({ where }) => {
        return (
          Array.from(sessionsMap.values()).find((s) => {
            if (where.status && s.status !== where.status) return false;
            if (where.vehicleNumber && s.vehicleNumber !== where.vehicleNumber) return false;
            if (where.OR) {
              return where.OR.some(
                (cond) =>
                  (cond.bookingId && s.bookingId === cond.bookingId) ||
                  (cond.vehicleNumber && s.vehicleNumber === cond.vehicleNumber)
              );
            }
            return true;
          }) || null
        );
      },
      findUnique: async ({ where }) => {
        const s = sessionsMap.get(where.id);
        if (!s) return null;
        return {
          ...s,
          parkingLocation: locationsMap.get(s.parkingLocationId),
        };
      },
      create: async ({ data }) => {
        const id = `sess-${sessionsMap.size + 1}`;
        const record = { id, ...data, createdAt: new Date(), updatedAt: new Date() };
        sessionsMap.set(id, record);
        return {
          ...record,
          parkingLocation: locationsMap.get(record.parkingLocationId),
        };
      },
      update: async ({ where, data }) => {
        const updated = { ...sessionsMap.get(where.id), ...data, updatedAt: new Date() };
        sessionsMap.set(where.id, updated);
        return {
          ...updated,
          parkingLocation: locationsMap.get(updated.parkingLocationId),
        };
      },
    },
  };
}

async function resetFixtures() {
  usersMap.clear();
  locationsMap.clear();
  bookingsMap.clear();
  sessionsMap.clear();

  const passwordHash = await bcrypt.hash('Password@123', 4);
  usersMap.set('driver-1', {
    id: 'driver-1',
    fullName: 'Aarav Deshmukh',
    email: 'driver1@nagpur.in',
    passwordHash,
    role: ROLES.DRIVER,
    isActive: true,
    tokenVersion: 0,
  });
  usersMap.set('driver-2', {
    id: 'driver-2',
    fullName: 'Sneha Joshi',
    email: 'driver2@nagpur.in',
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

  locationsMap.set('loc-bookable', {
    id: 'loc-bookable',
    name: 'Modi Lane Corner Parking',
    address: 'Modi No. 2, Sitabuldi, Nagpur',
    area: 'Sitabuldi',
    carCapacity: 2,
    bikeCapacity: 5,
    totalCapacity: 7,
    availableCarSpaces: 1,
    availableBikeSpaces: 4,
    supportsCar: true,
    supportsBike: true,
    supportsBooking: true,
    isFree: false,
    carRatePerHour: 20,
    bikeRatePerHour: 10,
    openingTime: '00:00',
    closingTime: '23:59',
    operatingHours: '24 Hours Open',
    approvalStatus: 'APPROVED',
    isVerified: true,
    providerId: 'prov-1',
  });

  locationsMap.set('loc-walkin-only', {
    id: 'loc-walkin-only',
    name: 'Shankar Nagar Roadside Bay',
    address: 'Shankar Nagar, Nagpur',
    area: 'Shankar Nagar',
    carCapacity: 10,
    bikeCapacity: 10,
    totalCapacity: 20,
    availableCarSpaces: 8,
    availableBikeSpaces: 8,
    supportsCar: true,
    supportsBike: true,
    supportsBooking: false,
    isFree: true,
    carRatePerHour: 0,
    bikeRatePerHour: 0,
    openingTime: '07:00',
    closingTime: '22:00',
    operatingHours: '7:00 AM – 10:00 PM',
    approvalStatus: 'APPROVED',
    isVerified: true,
    providerId: 'prov-1',
  });
}

describe('Booking & Parking Session Transactional Rules', () => {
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

    mock.method(bookingModel, 'runTransaction', async (fn) => {
      const tx = buildMockTx();
      return fn(tx);
    });
    mock.method(notificationModel, 'create', async (data) => data);

    mock.method(bookingModel, 'findDriverBookings', async (driverId) =>
      Array.from(bookingsMap.values())
        .filter((b) => b.driverId === driverId)
        .map((b) => ({
          ...b,
          parkingLocation: locationsMap.get(b.parkingLocationId),
        }))
    );

    mock.method(bookingModel, 'findDriverSessions', async (driverId) =>
      Array.from(sessionsMap.values())
        .filter((s) => s.driverId === driverId)
        .map((s) => ({
          ...s,
          parkingLocation: locationsMap.get(s.parkingLocationId),
        }))
    );

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api/v1`;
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

  it('rejects reservations at non-bookable roadside locations and past timestamps', async () => {
    const login = await request('/auth/login', {
      method: 'POST',
      body: { email: 'driver1@nagpur.in', password: 'Password@123' },
    });

    const futureArrival = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const walkInOnlyRes = await request('/bookings', {
      method: 'POST',
      cookie: login.cookie,
      body: {
        parkingLocationId: 'loc-walkin-only',
        vehicleType: 'CAR',
        vehicleNumber: 'MH-31-AB-4821',
        arrivalTime: futureArrival,
        durationMinutes: 120,
      },
    });
    assert.equal(walkInOnlyRes.status, 400);
    assert.match(walkInOnlyRes.json.message, /Walk-in parking only/i);

    const pastRes = await request('/bookings', {
      method: 'POST',
      cookie: login.cookie,
      body: {
        parkingLocationId: 'loc-bookable',
        vehicleType: 'CAR',
        vehicleNumber: 'MH-31-AB-4821',
        arrivalTime: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        durationMinutes: 60,
      },
    });
    assert.equal(pastRes.status, 400);
  });

  it('prevents double booking, enforces capacity limits, and releases capacity on cancel', async () => {
    const driver1 = await request('/auth/login', {
      method: 'POST',
      body: { email: 'driver1@nagpur.in', password: 'Password@123' },
    });
    const driver2 = await request('/auth/login', {
      method: 'POST',
      body: { email: 'driver2@nagpur.in', password: 'Password@123' },
    });

    const arrival = new Date(Date.now() + 20 * 60 * 1000).toISOString();

    // Driver 1 books the last available car space (availableCarSpaces: 1 -> 0)
    const created = await request('/bookings', {
      method: 'POST',
      cookie: driver1.cookie,
      body: {
        parkingLocationId: 'loc-bookable',
        vehicleType: 'CAR',
        vehicleNumber: 'MH-31-AB-4821',
        arrivalTime: arrival,
        durationMinutes: 120,
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.json.data.booking.status, 'CONFIRMED');
    assert.equal(locationsMap.get('loc-bookable').availableCarSpaces, 0);

    // Double booking attempt by Driver 1 in overlapping window -> 409
    const doubleBook = await request('/bookings', {
      method: 'POST',
      cookie: driver1.cookie,
      body: {
        parkingLocationId: 'loc-bookable',
        vehicleType: 'CAR',
        vehicleNumber: 'MH-31-AB-9999',
        arrivalTime: arrival,
        durationMinutes: 60,
      },
    });
    assert.equal(doubleBook.status, 409);

    // Driver 2 attempts to reserve when availableCarSpaces === 0 -> 409
    const overCapacity = await request('/bookings', {
      method: 'POST',
      cookie: driver2.cookie,
      body: {
        parkingLocationId: 'loc-bookable',
        vehicleType: 'CAR',
        vehicleNumber: 'MH-31-CD-1111',
        arrivalTime: arrival,
        durationMinutes: 60,
      },
    });
    assert.equal(overCapacity.status, 409);

    // Driver 1 cancels -> capacity released back to 1
    const bookingId = created.json.data.booking.id;
    const cancelRes = await request(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
      cookie: driver1.cookie,
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.json.data.booking.status, 'CANCELLED');
    assert.equal(locationsMap.get('loc-bookable').availableCarSpaces, 1);
  });

  it('handles check-in, prevents duplicate active sessions, calculates duration/fee on check-out, and releases capacity', async () => {
    const driver1 = await request('/auth/login', {
      method: 'POST',
      body: { email: 'driver1@nagpur.in', password: 'Password@123' },
    });

    const arrival = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const booked = await request('/bookings', {
      method: 'POST',
      cookie: driver1.cookie,
      body: {
        parkingLocationId: 'loc-bookable',
        vehicleType: 'CAR',
        vehicleNumber: 'MH-31-AB-4821',
        arrivalTime: arrival,
        durationMinutes: 60,
      },
    });
    const bookingId = booked.json.data.booking.id;

    // Check-in from booking
    const checkInRes = await request('/sessions/check-in', {
      method: 'POST',
      cookie: driver1.cookie,
      body: { bookingId },
    });
    assert.equal(checkInRes.status, 201);
    assert.equal(checkInRes.json.data.session.status, 'ACTIVE');
    assert.equal(bookingsMap.get(bookingId).status, 'CHECKED_IN');

    // Duplicate active walk-in check-in for same vehicle -> 409
    const dupSession = await request('/sessions/check-in', {
      method: 'POST',
      cookie: driver1.cookie,
      body: {
        parkingLocationId: 'loc-walkin-only',
        vehicleType: 'CAR',
        vehicleNumber: 'MH-31-AB-4821',
      },
    });
    assert.equal(dupSession.status, 409);

    // Check-out -> calculates durationMinutes & feeAmount, completes booking, restores capacity to 1
    const sessionId = checkInRes.json.data.session.id;
    const checkOutRes = await request(`/sessions/${sessionId}/check-out`, {
      method: 'POST',
      cookie: driver1.cookie,
    });
    assert.equal(checkOutRes.status, 200);
    assert.equal(checkOutRes.json.data.session.status, 'COMPLETED');
    assert.ok(checkOutRes.json.data.session.durationMinutes >= 1);
    assert.equal(checkOutRes.json.data.session.feeAmount, 20);
    assert.equal(bookingsMap.get(bookingId).status, 'COMPLETED');
    assert.equal(locationsMap.get('loc-bookable').availableCarSpaces, 1);
  });

  it('expires stale un-checked-in bookings and restores reserved capacity', async () => {
    const driver1 = await request('/auth/login', {
      method: 'POST',
      body: { email: 'driver1@nagpur.in', password: 'Password@123' },
    });

    // Inject an overdue confirmed booking whose expiresAt is in the past
    bookingsMap.set('bk-stale', {
      id: 'bk-stale',
      bookingCode: 'BK-NGP-STALE',
      parkingLocationId: 'loc-bookable',
      driverId: 'driver-1',
      vehicleType: 'CAR',
      vehicleNumber: 'MH-31-XY-0001',
      arrivalTime: new Date(Date.now() - 90 * 60 * 1000),
      durationMinutes: 60,
      endTime: new Date(Date.now() - 30 * 60 * 1000),
      expiresAt: new Date(Date.now() - 60 * 60 * 1000),
      estimatedAmount: 20,
      status: 'CONFIRMED',
    });
    locationsMap.get('loc-bookable').availableCarSpaces = 0;

    // Triggering /bookings/my reconciles expired bookings and releases capacity
    const myRes = await request('/bookings/my', { cookie: driver1.cookie });
    assert.equal(myRes.status, 200);
    assert.equal(bookingsMap.get('bk-stale').status, 'EXPIRED');
    assert.equal(locationsMap.get('loc-bookable').availableCarSpaces, 1);
  });
});
