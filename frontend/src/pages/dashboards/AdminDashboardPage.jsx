import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  Shield,
  UserPlus,
  XCircle,
} from 'lucide-react';
import DashboardShell from '../../components/dashboard/DashboardShell.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { ROLE_LABELS, ROLES } from '../../constants/roles.js';
import { useAuth } from '../../context/AuthContext.jsx';
import apiClient from '../../services/apiClient.js';
import { fetchAdminOverview, provisionAdminUser, updateAdminUserRole } from '../../services/portalService.js';
import { fetchAdminReports, resolveAdminReport } from '../../services/reportService.js';

const ROLE_OPTIONS = Object.values(ROLES);
const REPORT_STATUSES = ['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'];

export default function AdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [reports, setReports] = useState([]);
  const [reportFilter, setReportFilter] = useState('ALL');
  const [resolutionNotes, setResolutionNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const [newUser, setNewUser] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: ROLES.PARKING_PROVIDER,
  });
  const [creating, setCreating] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewRes, usersRes, locationsRes, reportsRes] = await Promise.all([
        fetchAdminOverview(),
        apiClient.get('/admin/users', { params: { limit: 25 } }),
        apiClient.get('/admin/locations', { params: { limit: 25 } }),
        fetchAdminReports(reportFilter !== 'ALL' ? { status: reportFilter } : {}),
      ]);
      setOverview(overviewRes);
      setUsers(usersRes.data?.data?.users || []);
      setLocations(locationsRes.data?.data?.locations || []);
      setReports(reportsRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [reportFilter]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleProvision = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    setActionMessage('');
    try {
      const created = await provisionAdminUser({
        ...newUser,
        phone: newUser.phone.trim() || undefined,
      });
      setActionMessage(`Provisioned ${ROLE_LABELS[created.role]} account for ${created.email}.`);
      setNewUser({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        role: ROLES.PARKING_PROVIDER,
      });
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (userId, nextRole) => {
    setError('');
    setActionMessage('');
    try {
      const updated = await updateAdminUserRole(userId, nextRole);
      setActionMessage(`Updated ${updated.email} to ${ROLE_LABELS[updated.role]}.`);
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleApproveLocation = async (locId) => {
    setError('');
    setActionMessage('');
    try {
      const res = await apiClient.post(`/admin/locations/${locId}/approve`);
      setActionMessage(res.data?.message || 'Location approved.');
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRejectLocation = async (locId) => {
    const reason = window.prompt('Enter rejection reason (5+ chars):');
    if (!reason) return;
    setError('');
    setActionMessage('');
    try {
      const res = await apiClient.post(`/admin/locations/${locId}/reject`, { reason });
      setActionMessage(res.data?.message || 'Location rejected.');
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleResolveReport = async (reportId, status) => {
    setError('');
    setActionMessage('');
    try {
      await resolveAdminReport(reportId, {
        status,
        adminNotes: resolutionNotes[reportId] || `Updated to ${status} by Admin.`,
      });
      setActionMessage(`Report updated to ${status} and notification sent to reporter.`);
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <DashboardShell
      title="Admin Control Center"
      subtitle="Manage users, approve parking submissions, and resolve driver-submitted reports."
      badgeColor="orange"
      icon={Shield}
      portalData={overview}
      loading={loading}
      error={error}
    >
      {actionMessage && (
        <Card
          role="status"
          variant="default"
          padding="sm"
          className="border-emerald-200 bg-emerald-50 text-sm font-medium text-emerald-900"
        >
          {actionMessage}
        </Card>
      )}

      {/* PostgreSQL Overview Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card variant="default" padding="md">
          <p className="text-xs font-semibold text-slate-500 uppercase">Total Users</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">
            {overview?.totalUsers ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {overview?.totalDrivers ?? 0} Drivers &bull; {overview?.totalProviders ?? 0} Providers
          </p>
        </Card>

        <Card variant="default" padding="md">
          <p className="text-xs font-semibold text-slate-500 uppercase">Parking Locations</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">
            {overview?.totalLocations ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {overview?.approvedLocations ?? 0} Approved &bull; {overview?.pendingApprovals ?? 0}{' '}
            Pending
          </p>
        </Card>

        <Card variant="default" padding="md">
          <p className="text-xs font-semibold text-slate-500 uppercase">Bay Occupancy</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">
            {overview?.occupiedSpaces ?? 0} / {overview?.totalCapacity ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {overview?.availableSpaces ?? 0} spaces available now
          </p>
        </Card>

        <Card variant="default" padding="md">
          <p className="text-xs font-semibold text-slate-500 uppercase">Submitted Reports</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">
            {overview?.submittedComplaints ?? 0}
          </p>
          <p className="mt-1 text-xs text-rose-600">{overview?.openComplaints ?? 0} open</p>
        </Card>
      </div>

      {/* Admin Report Resolution */}
      <Card variant="elevated" padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <ClipboardCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">Admin Report Resolution</h2>
              <p className="text-xs text-slate-500">
                Resolving or reviewing a report automatically notifies the submitting user.
              </p>
            </div>
          </div>

          <select
            aria-label="Filter reports by status"
            value={reportFilter}
            onChange={(e) => setReportFilter(e.target.value)}
            className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value="ALL">All Statuses</option>
            {REPORT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-3">
          {reports.length === 0 ? (
            <p className="text-sm text-slate-500">No submitted reports found for this filter.</p>
          ) : (
            reports.map((report) => (
              <div
                key={report.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge color={report.status === 'RESOLVED' ? 'emerald' : report.status === 'OPEN' ? 'rose' : 'amber'}>
                      {report.status}
                    </Badge>
                    <span className="font-bold text-slate-900">{report.issueType}</span>
                    {report.parkingLocation?.name && (
                      <span className="text-slate-600">• {report.parkingLocation.name}</span>
                    )}
                  </div>
                  <p className="text-sm text-slate-800">{report.description}</p>
                  <p className="text-slate-500">
                    Submitted by {report.reporterName} on{' '}
                    {new Date(report.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    placeholder="Resolution note..."
                    value={resolutionNotes[report.id] ?? report.adminNotes ?? ''}
                    onChange={(e) =>
                      setResolutionNotes((prev) => ({ ...prev, [report.id]: e.target.value }))
                    }
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleResolveReport(report.id, 'IN_REVIEW')}
                    >
                      In Review
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={CheckCircle2}
                      onClick={() => handleResolveReport(report.id, 'RESOLVED')}
                    >
                      Resolve
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={XCircle}
                      onClick={() => handleResolveReport(report.id, 'DISMISSED')}
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Parking Approval Queue */}
      <Card variant="default" padding="md" className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">
              Parking Location Approvals ({locations.length})
            </h2>
          </div>
        </div>

        <div className="space-y-3">
          {locations.map((loc) => (
            <div
              key={loc.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    color={
                      loc.approvalStatus === 'APPROVED'
                        ? 'emerald'
                        : loc.approvalStatus === 'PENDING'
                          ? 'amber'
                          : 'rose'
                    }
                  >
                    {loc.approvalStatus}
                  </Badge>
                  <span className="text-sm font-bold text-slate-900">{loc.name}</span>
                </div>
                <p className="mt-0.5 text-slate-600">
                  {loc.address} &bull; {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)} &bull;
                  Capacity {loc.totalCapacity}
                </p>
              </div>

              {loc.approvalStatus !== 'APPROVED' && (
                <div className="flex gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleApproveLocation(loc.id)}
                  >
                    Approve
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRejectLocation(loc.id)}
                  >
                    Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* User Management */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card variant="elevated" padding="md" className="lg:col-span-5">
          <h2 className="text-lg font-bold text-slate-900">Provision Role Account</h2>
          <p className="mt-1 text-xs text-slate-500">
            Only authenticated Admins can create Parking Provider, Traffic Authority, or Admin
            accounts.
          </p>

          <form onSubmit={handleProvision} className="mt-4 space-y-3">
            <input
              type="text"
              required
              placeholder="Full name"
              value={newUser.fullName}
              onChange={(e) => setNewUser((p) => ({ ...p, fullName: e.target.value }))}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="email"
              required
              placeholder="Email address"
              value={newUser.email}
              onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="tel"
              placeholder="Mobile (10 digits, optional)"
              value={newUser.phone}
              onChange={(e) => setNewUser((p) => ({ ...p, phone: e.target.value }))}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="password"
              required
              placeholder="Password (8+ chars, upper/lower/digit)"
              value={newUser.password}
              onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <select
              value={newUser.role}
              onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            >
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </select>

            <Button
              type="submit"
              variant="primary"
              size="md"
              fullWidth
              disabled={creating}
              leftIcon={UserPlus}
            >
              {creating ? 'Provisioning...' : 'Create Account'}
            </Button>
          </form>
        </Card>

        <Card variant="default" padding="md" className="overflow-hidden lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900">Registered Users ({users.length})</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 pr-3">User</th>
                  <th className="py-2.5 pr-3">Role</th>
                  <th className="py-2.5">Assign Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-slate-900">{u.fullName}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 pr-3">
                      <Badge color="slate">{ROLE_LABELS[u.role] || u.role}</Badge>
                    </td>
                    <td className="py-3">
                      <select
                        aria-label={`Change role for ${u.email}`}
                        disabled={u.id === currentUser?.id}
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {ROLE_OPTIONS.map((role) => (
                          <option key={role} value={role}>
                            {ROLE_LABELS[role]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
