import { after, before, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { ROLES } from '../src/constants/roles.js';
import { adminModel } from '../src/models/admin.model.js';
import { userModel } from '../src/models/user.model.js';

let server;
let baseUrl;
const inMemoryUsers = new Map();

function extractCookie(response) {
  const setCookie = response.headers.get('set-cookie');
  if (!setCookie) return null;
  return setCookie.split(';')[0];
}

async function request(path, { method = 'GET', body, cookie } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) {
    headers.Cookie = cookie;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = await res.json();
  return {
    status: res.status,
    json,
    cookie: extractCookie(res),
    setCookieHeader: res.headers.get('set-cookie'),
  };
}

async function seedInMemoryRoles() {
  inMemoryUsers.clear();
  const passwordHash = await bcrypt.hash('Password@123', 4);
  const accounts = [
    {
      id: 'user-driver-1',
      fullName: 'Aarav Deshmukh',
      email: 'driver@parksmartnagpur.in',
      phone: '9823011101',
      passwordHash,
      role: ROLES.DRIVER,
      isActive: true,
      tokenVersion: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'user-provider-1',
      fullName: 'Sitabuldi Hub Solutions',
      email: 'provider@parksmartnagpur.in',
      phone: '9823011102',
      passwordHash,
      role: ROLES.PARKING_PROVIDER,
      isActive: true,
      tokenVersion: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'user-admin-1',
      fullName: 'ParkSmart System Admin',
      email: 'admin@parksmartnagpur.in',
      phone: '9823011103',
      passwordHash,
      role: ROLES.ADMIN,
      isActive: true,
      tokenVersion: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'user-authority-1',
      fullName: 'Nagpur Traffic Control Desk',
      email: 'authority@parksmartnagpur.in',
      phone: '9823011104',
      passwordHash,
      role: ROLES.TRAFFIC_AUTHORITY,
      isActive: true,
      tokenVersion: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  for (const user of accounts) {
    inMemoryUsers.set(user.id, user);
  }
}

describe('ParkSmart Nagpur Authentication & 4-Role RBAC', () => {
  before(async () => {
    mock.method(userModel, 'findByEmail', async (email) => {
      for (const user of inMemoryUsers.values()) {
        if (user.email === email) return { ...user };
      }
      return null;
    });

    mock.method(userModel, 'findSafeById', async (id) => {
      const user = inMemoryUsers.get(id);
      if (!user) return null;
      const { passwordHash: _ph, ...safe } = user;
      return { ...safe };
    });

    mock.method(userModel, 'createUser', async (data) => {
      const id = `user-${inMemoryUsers.size + 1}`;
      const record = {
        id,
        fullName: data.fullName,
        email: data.email,
        phone: data.phone ?? null,
        passwordHash: data.passwordHash,
        role: data.role,
        isActive: true,
        tokenVersion: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      inMemoryUsers.set(id, record);
      const { passwordHash: _ph, ...safe } = record;
      return safe;
    });

    mock.method(userModel, 'listUsers', async () => {
      return Array.from(inMemoryUsers.values()).map(({ passwordHash: _ph, ...safe }) => safe);
    });

    mock.method(userModel, 'updateRole', async (id, role) => {
      const user = inMemoryUsers.get(id);
      user.role = role;
      user.tokenVersion += 1;
      const { passwordHash: _ph, ...safe } = user;
      return { ...safe };
    });

    mock.method(adminModel, 'getOverviewAggregates', async () => {
      const counts = new Map();
      for (const u of inMemoryUsers.values()) {
        counts.set(u.role, (counts.get(u.role) || 0) + 1);
      }
      return {
        usersByRole: Array.from(counts.entries()).map(([role, count]) => ({
          role,
          _count: { id: count },
        })),
        locations: [],
        totalComplaints: 0,
        openComplaints: 0,
      };
    });

    mock.method(adminModel, 'findUsersPaginated', async () => {
      const items = Array.from(inMemoryUsers.values()).map(({ passwordHash: _ph, ...safe }) => safe);
      return { items, total: items.length };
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
    await seedInMemoryRoles();
  });

  after(async () => {
    mock.restoreAll();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('registers a Driver with bcryptjs password hash and sets an HttpOnly cookie', async () => {
    const res = await request('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Rohan Kulkarni',
        email: 'rohan@nagpur.in',
        phone: '9823099999',
        password: 'Password@123',
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.json.success, true);
    assert.equal(res.json.data.user.role, ROLES.DRIVER);
    assert.equal(res.json.data.user.passwordHash, undefined);
    assert.ok(res.setCookieHeader.includes('HttpOnly'));

    const stored = Array.from(inMemoryUsers.values()).find((u) => u.email === 'rohan@nagpur.in');
    assert.ok(stored.passwordHash.startsWith('$2'));
    assert.notEqual(stored.passwordHash, 'Password@123');
  });

  it('never trusts a privileged role supplied by the browser during registration', async () => {
    const res = await request('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Attacker User',
        email: 'attacker@nagpur.in',
        password: 'Password@123',
        role: ROLES.ADMIN,
      },
    });

    assert.equal(res.status, 403);
    assert.equal(res.json.success, false);
  });

  it('rejects unauthenticated access to /auth/me and role portals', async () => {
    const meRes = await request('/auth/me');
    assert.equal(meRes.status, 401);

    const adminRes = await request('/admin/overview');
    assert.equal(adminRes.status, 401);
  });

  it('authenticates all 4 roles, restores /auth/me session, and enforces strict RBAC', async () => {
    const loginDriver = await request('/auth/login', {
      method: 'POST',
      body: { email: 'driver@parksmartnagpur.in', password: 'Password@123' },
    });
    const loginProvider = await request('/auth/login', {
      method: 'POST',
      body: { email: 'provider@parksmartnagpur.in', password: 'Password@123' },
    });
    const loginAdmin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'admin@parksmartnagpur.in', password: 'Password@123' },
    });
    const loginAuthority = await request('/auth/login', {
      method: 'POST',
      body: { email: 'authority@parksmartnagpur.in', password: 'Password@123' },
    });

    assert.equal(loginDriver.status, 200);
    assert.equal(loginProvider.status, 200);
    assert.equal(loginAdmin.status, 200);
    assert.equal(loginAuthority.status, 200);

    // Persistent session check via /auth/me
    const meDriver = await request('/auth/me', { cookie: loginDriver.cookie });
    assert.equal(meDriver.status, 200);
    assert.equal(meDriver.json.data.user.role, ROLES.DRIVER);

    // Driver allowed on /portals/driver, blocked on others including /admin/*
    assert.equal((await request('/portals/driver', { cookie: loginDriver.cookie })).status, 200);
    assert.equal((await request('/portals/provider', { cookie: loginDriver.cookie })).status, 403);
    assert.equal((await request('/portals/authority', { cookie: loginDriver.cookie })).status, 403);
    assert.equal((await request('/admin/overview', { cookie: loginDriver.cookie })).status, 403);
    assert.equal((await request('/admin/users', { cookie: loginDriver.cookie })).status, 403);

    // Parking Provider allowed on /portals/provider, blocked on others
    assert.equal((await request('/portals/provider', { cookie: loginProvider.cookie })).status, 200);
    assert.equal((await request('/portals/driver', { cookie: loginProvider.cookie })).status, 403);
    assert.equal((await request('/admin/overview', { cookie: loginProvider.cookie })).status, 403);

    // Traffic Authority allowed on /portals/authority, blocked on others
    assert.equal((await request('/portals/authority', { cookie: loginAuthority.cookie })).status, 200);
    assert.equal((await request('/portals/provider', { cookie: loginAuthority.cookie })).status, 403);
    assert.equal((await request('/admin/overview', { cookie: loginAuthority.cookie })).status, 403);

    // Admin allowed on /admin/*, blocked on non-admin single-role portals
    assert.equal((await request('/admin/overview', { cookie: loginAdmin.cookie })).status, 200);
    assert.equal((await request('/admin/users', { cookie: loginAdmin.cookie })).status, 200);
    assert.equal((await request('/portals/driver', { cookie: loginAdmin.cookie })).status, 403);
  });

  it('clears the session cookie on logout', async () => {
    const loginRes = await request('/auth/login', {
      method: 'POST',
      body: { email: 'driver@parksmartnagpur.in', password: 'Password@123' },
    });
    assert.equal(loginRes.status, 200);

    const logoutRes = await request('/auth/logout', {
      method: 'POST',
      cookie: loginRes.cookie,
    });
    assert.equal(logoutRes.status, 200);
    assert.ok(logoutRes.setCookieHeader.includes('parksmart_token=;'));
  });
});
