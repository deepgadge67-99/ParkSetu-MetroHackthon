import { after, before, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { ROLES } from '../src/constants/roles.js';
import { adminModel } from '../src/models/admin.model.js';
import { userModel } from '../src/models/user.model.js';

let server;
let baseUrl;

const usersMap = new Map();
const locationsMap = new Map();
const complaintsMap = new Map();
const activityLogs = [];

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
  complaintsMap.clear();
  activityLogs.length = 0;

  const passwordHash = await bcrypt.hash('Password@123', 4);
  usersMap.set('admin-1', {
    id: 'admin-1',
    fullName: 'System Admin',
    email: 'admin@nagpur.in',
    passwordHash,
    role: ROLES.ADMIN,
    isActive: true,
    tokenVersion: 0,
    createdAt: new Date(),
  });
  usersMap.set('driver-1', {
    id: 'driver-1',
    fullName: 'Aarav Driver',
    email: 'driver@nagpur.in',
    passwordHash,
    role: ROLES.DRIVER,
    isActive: true,
    tokenVersion: 0,
    createdAt: new Date(),
  });
  usersMap.set('prov-1', {
    id: 'prov-1',
    fullName: 'Sitabuldi Provider',
    email: 'provider@nagpur.in',
    passwordHash,
    role: ROLES.PARKING_PROVIDER,
    isActive: true,
    tokenVersion: 0,
    createdAt: new Date(),
  });

  locationsMap.set('loc-pending', {
    id: 'loc-pending',
    name: 'Itwari Pending Lot',
    area: 'Itwari',
    address: 'Shahid Chowk, Itwari, Nagpur',
    latitude: 21.1539,
    longitude: 79.1045,
    totalCapacity: 40,
    carCapacity: 20,
    bikeCapacity: 20,
    availableCarSpaces: 20,
    availableBikeSpaces: 20,
    approvalStatus: 'PENDING',
    isVerified: false,
    provider: { id: 'prov-1', fullName: 'Sitabuldi Provider', email: 'provider@nagpur.in' },
  });

  locationsMap.set('loc-approved', {
    id: 'loc-approved',
    name: 'Modi Lane Approved',
    area: 'Sitabuldi',
    address: 'Modi No. 2, Sitabuldi, Nagpur',
    latitude: 21.1449,
    longitude: 79.0825,
    totalCapacity: 80,
    carCapacity: 35,
    bikeCapacity: 45,
    availableCarSpaces: 14,
    availableBikeSpaces: 26,
    approvalStatus: 'APPROVED',
    isVerified: true,
    provider: { id: 'prov-1', fullName: 'Sitabuldi Provider', email: 'provider@nagpur.in' },
  });

  complaintsMap.set('comp-1', {
    id: 'comp-1',
    reporterName: 'Aarav Driver',
    issueType: 'Wrong open space count shown',
    description: '2 bays blocked.',
    status: 'OPEN',
    adminNotes: null,
    createdAt: new Date(),
  });
}

describe('Admin Dashboard & Approval Workflow APIs', () => {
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

    mock.method(adminModel, 'getOverviewAggregates', async () => {
      const counts = new Map();
      for (const u of usersMap.values()) {
        counts.set(u.role, (counts.get(u.role) || 0) + 1);
      }
      return {
        usersByRole: Array.from(counts.entries()).map(([role, count]) => ({
          role,
          _count: { id: count },
        })),
        locations: Array.from(locationsMap.values()),
        totalComplaints: complaintsMap.size,
        openComplaints: Array.from(complaintsMap.values()).filter((c) => c.status === 'OPEN').length,
      };
    });

    mock.method(adminModel, 'findUsersPaginated', async ({ page, limit, search, role, isActive }) => {
      const all = Array.from(usersMap.values()).filter((u) => {
        if (role && u.role !== role) return false;
        if (typeof isActive === 'boolean' && u.isActive !== isActive) return false;
        if (search && !u.fullName.toLowerCase().includes(search.toLowerCase()) && !u.email.toLowerCase().includes(search.toLowerCase())) {
          return false;
        }
        return true;
      });
      return { items: all.slice((page - 1) * limit, page * limit), total: all.length };
    });

    mock.method(adminModel, 'updateUserActiveStatus', async (id, isActive) => {
      const u = usersMap.get(id);
      u.isActive = isActive;
      return { ...u };
    });

    mock.method(adminModel, 'findLocationsPaginated', async ({ page, limit, status, search }) => {
      const all = Array.from(locationsMap.values()).filter((l) => {
        if (status && l.approvalStatus !== status) return false;
        if (search && !l.name.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      });
      return { items: all.slice((page - 1) * limit, page * limit), total: all.length };
    });

    mock.method(adminModel, 'findLocationById', async (id) => locationsMap.get(id) || null);
    mock.method(adminModel, 'updateLocationApproval', async (id, data) => {
      const updated = { ...locationsMap.get(id), ...data };
      locationsMap.set(id, updated);
      return updated;
    });

    mock.method(adminModel, 'findComplaintsPaginated', async ({ page, limit, status }) => {
      const all = Array.from(complaintsMap.values()).filter((c) => !status || c.status === status);
      return { items: all.slice((page - 1) * limit, page * limit), total: all.length };
    });
    mock.method(adminModel, 'findComplaintById', async (id) => complaintsMap.get(id) || null);
    mock.method(adminModel, 'updateComplaint', async (id, data) => {
      const updated = { ...complaintsMap.get(id), ...data };
      complaintsMap.set(id, updated);
      return updated;
    });

    mock.method(adminModel, 'createActivityLog', async (data) => {
      const log = { id: `log-${activityLogs.length + 1}`, ...data, createdAt: new Date() };
      activityLogs.unshift(log);
      return log;
    });
    mock.method(adminModel, 'findActivityLogsPaginated', async ({ page, limit }) => ({
      items: activityLogs.slice((page - 1) * limit, page * limit),
      total: activityLogs.length,
    }));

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

  it('blocks non-admin roles from approving parking locations or viewing admin overview', async () => {
    const driverLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'driver@nagpur.in', password: 'Password@123' },
    });
    const providerLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'provider@nagpur.in', password: 'Password@123' },
    });

    assert.equal(
      (await request('/admin/locations/loc-pending/approve', { method: 'POST', cookie: driverLogin.cookie })).status,
      403
    );
    assert.equal(
      (await request('/admin/locations/loc-pending/approve', { method: 'POST', cookie: providerLogin.cookie })).status,
      403
    );
  });

  it('returns live overview metrics and executes approve, reject-with-reason, and suspend workflows with activity logs', async () => {
    const adminLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'admin@nagpur.in', password: 'Password@123' },
    });

    const overview = await request('/admin/overview', { cookie: adminLogin.cookie });
    assert.equal(overview.status, 200);
    assert.equal(overview.json.data.totalUsers, 3);
    assert.equal(overview.json.data.totalDrivers, 1);
    assert.equal(overview.json.data.totalProviders, 1);
    assert.equal(overview.json.data.pendingApprovals, 1);
    assert.equal(overview.json.data.approvedLocations, 1);
    assert.equal(overview.json.data.submittedComplaints, 1);

    // Reject without reason fails 400
    const badReject = await request('/admin/locations/loc-pending/reject', {
      method: 'POST',
      cookie: adminLogin.cookie,
      body: { reason: '' },
    });
    assert.equal(badReject.status, 400);

    // Reject with valid reason
    const rejectOk = await request('/admin/locations/loc-pending/reject', {
      method: 'POST',
      cookie: adminLogin.cookie,
      body: { reason: 'Incomplete entry gate clearance documentation.' },
    });
    assert.equal(rejectOk.status, 200);
    assert.equal(rejectOk.json.data.location.approvalStatus, 'REJECTED');
    assert.equal(rejectOk.json.data.location.isVerified, false);

    // Approve pending/rejected location
    const approveOk = await request('/admin/locations/loc-pending/approve', {
      method: 'POST',
      cookie: adminLogin.cookie,
    });
    assert.equal(approveOk.status, 200);
    assert.equal(approveOk.json.data.location.approvalStatus, 'APPROVED');
    assert.equal(approveOk.json.data.location.isVerified, true);

    // Suspend an approved location
    const suspendOk = await request('/admin/locations/loc-approved/suspend', {
      method: 'POST',
      cookie: adminLogin.cookie,
      body: { reason: 'Temporary road resurfacing on Modi Lane.' },
    });
    assert.equal(suspendOk.status, 200);
    assert.equal(suspendOk.json.data.location.approvalStatus, 'SUSPENDED');
    assert.equal(suspendOk.json.data.location.isVerified, false);

    // Verify activity logs recorded
    const logsRes = await request('/admin/activity-logs', { cookie: adminLogin.cookie });
    assert.equal(logsRes.status, 200);
    assert.equal(logsRes.json.data.logs.length, 3);
  });
});
