import { after, before, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { ROLES } from '../src/constants/roles.js';
import { notificationModel } from '../src/models/notification.model.js';
import { providerModel } from '../src/models/provider.model.js';
import { userModel } from '../src/models/user.model.js';

let server;
let baseUrl;
const usersMap = new Map();
const locationsMap = new Map();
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

async function resetFixtures() {
  usersMap.clear();
  locationsMap.clear();
  sessionsMap.clear();

  const passwordHash = await bcrypt.hash('Password@123', 4);
  usersMap.set('prov-1', {
    id: 'prov-1',
    fullName: 'Provider One',
    email: 'provider1@nagpur.in',
    passwordHash,
    role: ROLES.PARKING_PROVIDER,
    isActive: true,
    tokenVersion: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  usersMap.set('prov-2', {
    id: 'prov-2',
    fullName: 'Provider Two',
    email: 'provider2@nagpur.in',
    passwordHash,
    role: ROLES.PARKING_PROVIDER,
    isActive: true,
    tokenVersion: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  locationsMap.set('loc-1', {
    id: 'loc-1',
    name: 'Modi Lane Corner',
    slug: 'modi-lane-corner',
    address: 'Modi No. 2, Sitabuldi, Nagpur',
    area: 'Sitabuldi',
    latitude: 21.1449,
    longitude: 79.0825,
    parkingType: 'SIDE_STREET_BAY',
    totalCapacity: 50,
    carCapacity: 20,
    bikeCapacity: 30,
    availableCarSpaces: 10,
    availableBikeSpaces: 20,
    supportsCar: true,
    supportsBike: true,
    isFree: false,
    carRatePerHour: 20,
    bikeRatePerHour: 10,
    openingTime: '07:00',
    closingTime: '23:00',
    operatingHours: '7:00 AM – 11:00 PM',
    parkingRules: 'No heavy trucks',
    approvalStatus: 'APPROVED',
    isVerified: true,
    providerId: 'prov-1',
    lastAvailabilityAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  locationsMap.set('loc-2', {
    id: 'loc-2',
    name: 'Other Provider Lot',
    slug: 'other-provider-lot',
    address: 'Sadar, Nagpur',
    area: 'Sadar',
    latitude: 21.1586,
    longitude: 79.0764,
    parkingType: 'OPEN_LOT',
    totalCapacity: 30,
    carCapacity: 15,
    bikeCapacity: 15,
    availableCarSpaces: 15,
    availableBikeSpaces: 15,
    supportsCar: true,
    supportsBike: true,
    isFree: true,
    carRatePerHour: 0,
    bikeRatePerHour: 0,
    openingTime: '08:00',
    closingTime: '21:00',
    operatingHours: '8:00 AM – 9:00 PM',
    parkingRules: null,
    approvalStatus: 'PENDING',
    isVerified: false,
    providerId: 'prov-2',
    lastAvailabilityAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  sessionsMap.set('sess-1', {
    id: 'sess-1',
    parkingLocationId: 'loc-1',
    driverName: 'Aarav Deshmukh',
    vehicleNumber: 'MH-31-AB-4821',
    vehicleType: 'CAR',
    bayCode: 'C-09',
    status: 'ACTIVE',
    entryTime: new Date(),
    exitTime: null,
    feeAmount: 20,
    parkingLocation: locationsMap.get('loc-1'),
  });
}

describe('Parking Provider Module APIs', () => {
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
    mock.method(userModel, 'createUser', async (data) => {
      const id = `prov-${usersMap.size + 1}`;
      const record = { id, ...data, isActive: true, tokenVersion: 0, createdAt: new Date(), updatedAt: new Date() };
      usersMap.set(id, record);
      const { passwordHash: _ph, ...safe } = record;
      return safe;
    });

    mock.method(providerModel, 'findLocationsByProvider', async (providerId) =>
      Array.from(locationsMap.values()).filter((l) => l.providerId === providerId)
    );
    mock.method(providerModel, 'findLocationById', async (id) => locationsMap.get(id) || null);
    mock.method(providerModel, 'createLocation', async (data) => {
      const id = `loc-${locationsMap.size + 1}`;
      const created = { id, ...data, createdAt: new Date(), updatedAt: new Date() };
      locationsMap.set(id, created);
      return created;
    });
    mock.method(providerModel, 'updateLocation', async (id, data) => {
      const updated = { ...locationsMap.get(id), ...data, updatedAt: new Date() };
      locationsMap.set(id, updated);
      return updated;
    });
    mock.method(providerModel, 'findSessionsByProvider', async (providerId, status) =>
      Array.from(sessionsMap.values()).filter(
        (s) => s.parkingLocation.providerId === providerId && (!status || s.status === status)
      )
    );
    mock.method(providerModel, 'findSessionById', async (id) => sessionsMap.get(id) || null);
    mock.method(notificationModel, 'findUsersWithUpcomingBookings', async () => []);
    mock.method(providerModel, 'completeSession', async (id, exitTime) => {
      const updated = { ...sessionsMap.get(id), status: 'COMPLETED', exitTime };
      sessionsMap.set(id, updated);
      return updated;
    });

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

  it('registers a Parking Provider without trusting browser-supplied Admin role', async () => {
    const blocked = await request('/auth/register-provider', {
      method: 'POST',
      body: {
        fullName: 'Malicious Provider',
        email: 'bad@nagpur.in',
        password: 'Password@123',
        role: ROLES.ADMIN,
      },
    });
    assert.equal(blocked.status, 403);

    const ok = await request('/auth/register-provider', {
      method: 'POST',
      body: {
        fullName: 'Dharampeth Lots Pvt Ltd',
        email: 'dharampeth@nagpur.in',
        phone: '9823012345',
        password: 'Password@123',
      },
    });
    assert.equal(ok.status, 201);
    assert.equal(ok.json.data.user.role, ROLES.PARKING_PROVIDER);
  });

  it('creates new locations strictly as PENDING even if approvalStatus is injected', async () => {
    const login = await request('/auth/login', {
      method: 'POST',
      body: { email: 'provider1@nagpur.in', password: 'Password@123' },
    });

    const res = await request('/provider/locations', {
      method: 'POST',
      cookie: login.cookie,
      body: {
        name: 'New Sitabuldi Annex',
        address: 'Modi Lane 4, Sitabuldi, Nagpur',
        latitude: 21.145,
        longitude: 79.083,
        parkingType: 'COVERED_LOT',
        carCapacity: 25,
        bikeCapacity: 35,
        openingTime: '07:00',
        closingTime: '22:00',
        isFree: false,
        pricePerHour: 25,
        parkingRules: 'CCTV monitored.',
        approvalStatus: 'APPROVED',
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.json.data.location.approvalStatus, 'PENDING');
    assert.equal(res.json.data.location.isVerified, false);
    assert.equal(res.json.data.location.totalCapacity, 60);
  });

  it('prevents providers from managing another provider location and blocks over-capacity availability', async () => {
    const login = await request('/auth/login', {
      method: 'POST',
      body: { email: 'provider1@nagpur.in', password: 'Password@123' },
    });

    // Ownership check against loc-2 (owned by prov-2)
    const forbiddenEdit = await request('/provider/locations/loc-2/availability', {
      method: 'PATCH',
      cookie: login.cookie,
      body: { availableCarSpaces: 5, availableBikeSpaces: 5 },
    });
    assert.equal(forbiddenEdit.status, 403);

    // Availability > capacity check on own loc-1 (carCapacity=20, bikeCapacity=30)
    const overCapacity = await request('/provider/locations/loc-1/availability', {
      method: 'PATCH',
      cookie: login.cookie,
      body: { availableCarSpaces: 25, availableBikeSpaces: 10 },
    });
    assert.equal(overCapacity.status, 400);

    // Valid availability update
    const validUpdate = await request('/provider/locations/loc-1/availability', {
      method: 'PATCH',
      cookie: login.cookie,
      body: { availableCarSpaces: 15, availableBikeSpaces: 22 },
    });
    assert.equal(validUpdate.status, 200);
    assert.equal(validUpdate.json.data.location.availableCarSpaces, 15);
  });

  it('returns overview metrics, sessions, checkout, and parking reports for owned lots', async () => {
    const login = await request('/auth/login', {
      method: 'POST',
      body: { email: 'provider1@nagpur.in', password: 'Password@123' },
    });

    const overview = await request('/provider/overview', { cookie: login.cookie });
    assert.equal(overview.status, 200);
    assert.equal(overview.json.data.metrics.totalLocations, 1);
    assert.equal(overview.json.data.metrics.totalCarCapacity, 20);
    assert.equal(overview.json.data.metrics.totalBikeCapacity, 30);

    const checkout = await request('/provider/sessions/sess-1/checkout', {
      method: 'POST',
      cookie: login.cookie,
    });
    assert.equal(checkout.status, 200);
    assert.equal(checkout.json.data.session.status, 'COMPLETED');

    const reports = await request('/provider/reports', { cookie: login.cookie });
    assert.equal(reports.status, 200);
    assert.equal(reports.json.data.summary.totalRevenue, 20);
  });
});
