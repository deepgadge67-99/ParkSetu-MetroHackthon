import { after, before, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { ROLES } from '../src/constants/roles.js';
import { authorityModel } from '../src/models/authority.model.js';
import { userModel } from '../src/models/user.model.js';

let server;
let baseUrl;

const usersMap = new Map();
let locationsFixture = [];
let historyFixture = [];
let sessionsFixture = [];
let bookingsFixture = [];
let complaintsFixture = [];
let observationsFixture = [];

function extractCookie(response) {
  const setCookie = response.headers.get('set-cookie');
  if (!setCookie) return null;
  return setCookie.split(';')[0];
}

async function request(path, { method = 'GET', body, cookie, parseJson = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = parseJson ? await res.json() : await res.text();
  return { status: res.status, body: payload, cookie: extractCookie(res) };
}

async function resetFixtures() {
  usersMap.clear();
  const passwordHash = await bcrypt.hash('Password@123', 4);
  usersMap.set('auth-1', {
    id: 'auth-1',
    fullName: 'Nagpur Traffic Control',
    email: 'authority@nagpur.in',
    passwordHash,
    role: ROLES.TRAFFIC_AUTHORITY,
    isActive: true,
    tokenVersion: 0,
  });
  usersMap.set('driver-1', {
    id: 'driver-1',
    fullName: 'Aarav Driver',
    email: 'driver@nagpur.in',
    passwordHash,
    role: ROLES.DRIVER,
    isActive: true,
    tokenVersion: 0,
  });

  locationsFixture = [
    {
      id: 'loc-1',
      name: 'Modi Lane Corner Parking',
      area: 'Sitabuldi',
      latitude: 21.1449,
      longitude: 79.0825,
      parkingType: 'SIDE_STREET_BAY',
      totalCapacity: 80,
      availableCarSpaces: 14,
      availableBikeSpaces: 26,
      approvalStatus: 'APPROVED',
      isVerified: true,
    },
    {
      id: 'loc-2',
      name: 'Dharampeth WHC Corner Annex',
      area: 'Dharampeth',
      latitude: 21.1415,
      longitude: 79.0631,
      parkingType: 'COVERED_LOT',
      totalCapacity: 60,
      availableCarSpaces: 10,
      availableBikeSpaces: 20,
      approvalStatus: 'APPROVED',
      isVerified: true,
    },
  ];

  const today = new Date();
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

  historyFixture = [
    {
      id: 'h-1',
      parkingLocationId: 'loc-1',
      occupiedSpaces: 40,
      totalCapacity: 80,
      recordedAt: yesterday,
      parkingLocation: { id: 'loc-1', name: 'Modi Lane Corner Parking', area: 'Sitabuldi' },
    },
    {
      id: 'h-2',
      parkingLocationId: 'loc-1',
      occupiedSpaces: 48,
      totalCapacity: 80,
      recordedAt: today,
      parkingLocation: { id: 'loc-1', name: 'Modi Lane Corner Parking', area: 'Sitabuldi' },
    },
  ];

  sessionsFixture = [
    {
      id: 's-1',
      vehicleType: 'CAR',
      entryTime: today,
      parkingLocation: { id: 'loc-1', name: 'Modi Lane Corner Parking', area: 'Sitabuldi' },
    },
  ];

  bookingsFixture = [
    {
      id: 'b-1',
      vehicleType: 'BIKE',
      arrivalTime: today,
      parkingLocation: { id: 'loc-2', name: 'Dharampeth WHC Corner Annex', area: 'Dharampeth' },
    },
  ];

  complaintsFixture = [
    {
      id: 'c-1',
      reporterName: 'Aarav Driver',
      issueType: 'Wrong open space count shown',
      description: '2 bays blocked.',
      status: 'OPEN',
      createdAt: today,
      parkingLocation: { id: 'loc-1', name: 'Modi Lane Corner Parking', area: 'Sitabuldi' },
    },
  ];

  observationsFixture = [
    {
      id: 'obs-1',
      corridorName: 'Sitabuldi Main Road',
      area: 'Sitabuldi',
      latitude: 21.1458,
      longitude: 79.0882,
      observedParkedCount: 40,
      congestionLevel: 'HIGH',
      pilotPhase: 'BEFORE_PILOT',
      isSimulated: false,
      observedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    },
    {
      id: 'obs-2',
      corridorName: 'Sitabuldi Main Road',
      area: 'Sitabuldi',
      latitude: 21.1458,
      longitude: 79.0882,
      observedParkedCount: 20,
      congestionLevel: 'MODERATE',
      pilotPhase: 'AFTER_PILOT',
      isSimulated: false,
      observedAt: today,
    },
  ];
}

describe('Traffic Authority & Analytics APIs', () => {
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

    mock.method(authorityModel, 'findApprovedLocations', async ({ area } = {}) =>
      locationsFixture.filter((l) => !area || area === 'ALL' || l.area === area)
    );
    mock.method(authorityModel, 'findAvailabilityHistory', async ({ area } = {}) =>
      historyFixture.filter((h) => !area || area === 'ALL' || h.parkingLocation.area === area)
    );
    mock.method(authorityModel, 'findSessionsInRange', async ({ area } = {}) =>
      sessionsFixture.filter((s) => !area || area === 'ALL' || s.parkingLocation.area === area)
    );
    mock.method(authorityModel, 'findBookingsInRange', async ({ area } = {}) =>
      bookingsFixture.filter((b) => !area || area === 'ALL' || b.parkingLocation.area === area)
    );
    mock.method(authorityModel, 'findComplaints', async ({ area } = {}) =>
      complaintsFixture.filter((c) => !area || area === 'ALL' || c.parkingLocation.area === area)
    );
    mock.method(authorityModel, 'findMainRoadObservations', async ({ area } = {}) =>
      observationsFixture.filter((o) => !area || area === 'ALL' || o.area === area)
    );
    mock.method(authorityModel, 'findAllPilotObservations', async ({ area } = {}) =>
      observationsFixture.filter((o) => !area || area === 'ALL' || o.area === area)
    );
    mock.method(authorityModel, 'createMainRoadObservation', async (data) => {
      const created = { id: `obs-${observationsFixture.length + 1}`, ...data };
      observationsFixture.unshift(created);
      return created;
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

  it('enforces Traffic Authority permissions and read-only isolation from admin routes', async () => {
    const driverLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'driver@nagpur.in', password: 'Password@123' },
    });
    const authorityLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'authority@nagpur.in', password: 'Password@123' },
    });

    // Driver cannot read authority analytics
    assert.equal(
      (await request('/authority/analytics', { cookie: driverLogin.cookie })).status,
      403
    );

    // Traffic Authority cannot mutate admin locations/approvals (read-only isolation)
    assert.equal(
      (
        await request('/admin/locations/loc-1/approve', {
          method: 'POST',
          cookie: authorityLogin.cookie,
        })
      ).status,
      403
    );
  });

  it('computes overview KPIs, side-lane utilization, measured pilot comparison, observation logging, and CSV export', async () => {
    const authorityLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'authority@nagpur.in', password: 'Password@123' },
    });

    const res = await request('/authority/analytics', { cookie: authorityLogin.cookie });
    assert.equal(res.status, 200);

    const data = res.body.data;
    assert.equal(data.overview.totalApprovedLocations, 2);
    assert.equal(data.overview.totalCapacity, 140);
    assert.equal(data.overview.currentOccupancy, 70); // (80-40) + (60-30)
    assert.equal(data.overview.occupancyPercentage, 50);
    assert.equal(data.overview.sideLaneUtilizationPct, 50); // loc-1 is SIDE_STREET_BAY: 40/80
    assert.equal(data.pilotComparison.beforeAvgMainRoadParked, 40);
    assert.equal(data.pilotComparison.afterAvgMainRoadParked, 20);
    assert.equal(data.pilotComparison.measuredReductionPct, 50);
    assert.equal(data.pilotComparison.simulatedTargetBenchmark.isSimulated, true);

    // Log a new field observation
    const obsRes = await request('/authority/observations', {
      method: 'POST',
      cookie: authorityLogin.cookie,
      body: {
        corridorName: 'Central Avenue',
        area: 'Sitabuldi',
        observedParkedCount: 18,
        congestionLevel: 'LOW',
        pilotPhase: 'AFTER_PILOT',
      },
    });
    assert.equal(obsRes.status, 201);
    assert.equal(obsRes.body.data.observation.isSimulated, false);

    // Download CSV report
    const csvRes = await request('/authority/reports/export?format=csv', {
      cookie: authorityLogin.cookie,
      parseJson: false,
    });
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.body, /ParkSmart Nagpur - Traffic Authority Analytics Report/);
    assert.match(csvRes.body, /Simulated Benchmark Target \(Not Measured\)/);
  });
});
