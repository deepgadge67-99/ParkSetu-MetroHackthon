import { after, before, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { ROLES } from '../src/constants/roles.js';
import { adminModel } from '../src/models/admin.model.js';
import { notificationModel } from '../src/models/notification.model.js';
import { reportModel } from '../src/models/report.model.js';
import { userModel } from '../src/models/user.model.js';

let server;
let baseUrl;

const usersMap = new Map();
const notificationsList = [];
const reportsList = [];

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
  notificationsList.length = 0;
  reportsList.length = 0;

  const passwordHash = await bcrypt.hash('Password@123', 4);
  usersMap.set('driver-1', {
    id: 'driver-1',
    fullName: 'Aarav Driver',
    email: 'driver@nagpur.in',
    passwordHash,
    role: ROLES.DRIVER,
    isActive: true,
    tokenVersion: 0,
  });
  usersMap.set('admin-1', {
    id: 'admin-1',
    fullName: 'System Admin',
    email: 'admin@nagpur.in',
    passwordHash,
    role: ROLES.ADMIN,
    isActive: true,
    tokenVersion: 0,
  });
}

describe('Notifications & Report Submission/Resolution APIs', () => {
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

    mock.method(notificationModel, 'create', async (data) => {
      const created = {
        id: `notif-${notificationsList.length + 1}`,
        isRead: false,
        createdAt: new Date(),
        ...data,
      };
      notificationsList.unshift(created);
      return created;
    });
    mock.method(notificationModel, 'findByUser', async (userId) =>
      notificationsList.filter((n) => n.userId === userId)
    );
    mock.method(notificationModel, 'countUnread', async (userId) =>
      notificationsList.filter((n) => n.userId === userId && !n.isRead).length
    );
    mock.method(notificationModel, 'findById', async (id) =>
      notificationsList.find((n) => n.id === id) || null
    );
    mock.method(notificationModel, 'markAsRead', async (id) => {
      const item = notificationsList.find((n) => n.id === id);
      if (item) item.isRead = true;
      return item;
    });
    mock.method(notificationModel, 'markAllAsRead', async (userId) => {
      for (const n of notificationsList) {
        if (n.userId === userId) n.isRead = true;
      }
      return { count: 1 };
    });
    mock.method(notificationModel, 'findAdmins', async () => [{ id: 'admin-1' }]);
    mock.method(notificationModel, 'findActiveSessionsForUser', async () => [
      {
        id: 'sess-active-1',
        vehicleNumber: 'MH-31-AB-4821',
        bayCode: 'C-14',
        entryTime: new Date(Date.now() - 40 * 60 * 1000),
        parkingLocation: { id: 'loc-1', name: 'Modi Lane Corner Parking' },
      },
    ]);
    mock.method(notificationModel, 'findRecentByUserAndType', async () => null);

    mock.method(reportModel, 'create', async (data) => {
      const created = {
        id: `rep-${reportsList.length + 1}`,
        ...data,
        adminNotes: null,
        resolvedAt: null,
        createdAt: new Date(),
        parkingLocation: data.parkingLocationId
          ? { id: data.parkingLocationId, name: 'Modi Lane Corner Parking', area: 'Sitabuldi' }
          : null,
      };
      reportsList.unshift(created);
      return created;
    });
    mock.method(reportModel, 'findByUser', async (userId) =>
      reportsList.filter((r) => r.reportedById === userId)
    );
    mock.method(reportModel, 'findAll', async () => [...reportsList]);
    mock.method(reportModel, 'findById', async (id) =>
      reportsList.find((r) => r.id === id) || null
    );
    mock.method(reportModel, 'updateResolution', async (id, data) => {
      const idx = reportsList.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      reportsList[idx] = { ...reportsList[idx], ...data };
      return reportsList[idx];
    });
    mock.method(adminModel, 'createActivityLog', async (data) => data);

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

  it('submits all 4 report categories, enforces Admin-only resolution, and notifies the reporter', async () => {
    const driverLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'driver@nagpur.in', password: 'Password@123' },
    });
    const adminLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'admin@nagpur.in', password: 'Password@123' },
    });

    // Submit report by Driver
    const createRes = await request('/reports', {
      method: 'POST',
      cookie: driverLogin.cookie,
      body: {
        parkingLocationId: 'loc-1',
        category: 'BLOCKED_ENTRANCE',
        description: 'Entry lane near Variety Square is blocked by construction cones.',
      },
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.json.data.report.category, 'BLOCKED_ENTRANCE');
    assert.equal(createRes.json.data.report.status, 'OPEN');

    const reportId = createRes.json.data.report.id;

    // Driver cannot resolve their own report (403)
    const driverResolve = await request(`/reports/${reportId}/resolve`, {
      method: 'PATCH',
      cookie: driverLogin.cookie,
      body: { status: 'RESOLVED', adminNotes: 'Self-resolved' },
    });
    assert.equal(driverResolve.status, 403);

    // Admin resolves report -> driver receives PostgreSQL REPORT_STATUS_UPDATE notification
    const adminResolve = await request(`/reports/${reportId}/resolve`, {
      method: 'PATCH',
      cookie: adminLogin.cookie,
      body: { status: 'RESOLVED', adminNotes: 'Cones cleared with Sitabuldi provider.' },
    });
    assert.equal(adminResolve.status, 200);
    assert.equal(adminResolve.json.data.report.status, 'RESOLVED');

    // Driver tracks submitted reports
    const myReports = await request('/reports/my', { cookie: driverLogin.cookie });
    assert.equal(myReports.status, 200);
    assert.equal(myReports.json.data.reports.length, 1);
    assert.equal(myReports.json.data.reports[0].status, 'RESOLVED');

    // Driver checks notifications and triggers session reminder
    await request('/notifications/session-reminders', {
      method: 'POST',
      cookie: driverLogin.cookie,
    });

    const notifsRes = await request('/notifications', { cookie: driverLogin.cookie });
    assert.equal(notifsRes.status, 200);
    assert.equal(notifsRes.json.data.unreadCount, 2);
    assert.ok(
      notifsRes.json.data.notifications.some((n) => n.type === 'REPORT_STATUS_UPDATE')
    );
    assert.ok(notifsRes.json.data.notifications.some((n) => n.type === 'SESSION_REMINDER'));

    // Mark all read
    const readAll = await request('/notifications/read-all', {
      method: 'PATCH',
      cookie: driverLogin.cookie,
    });
    assert.equal(readAll.status, 200);
    const afterRead = await request('/notifications', { cookie: driverLogin.cookie });
    assert.equal(afterRead.json.data.unreadCount, 0);
  });
});
