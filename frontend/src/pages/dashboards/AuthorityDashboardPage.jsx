import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Download, RefreshCw, TrafficCone } from 'lucide-react';
import AuthorityChartsSection from '../../components/authority/AuthorityChartsSection.jsx';
import AuthorityOverviewCards from '../../components/authority/AuthorityOverviewCards.jsx';
import ObservationsAndComplaintsSection from '../../components/authority/ObservationsAndComplaintsSection.jsx';
import ParkingHeatmapSection from '../../components/authority/ParkingHeatmapSection.jsx';
import PilotComparisonSection from '../../components/authority/PilotComparisonSection.jsx';
import DashboardShell from '../../components/dashboard/DashboardShell.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useRealtimeAvailability } from '../../hooks/useRealtimeAvailability.js';
import {
  createRoadObservation,
  fetchAuthorityAnalytics,
  getAuthorityReportDownloadUrl,
} from '../../services/authorityService.js';

function formatIsoDate(date) {
  return date.toISOString().slice(0, 10);
}

function getPresetDates(days) {
  const end = new Date();
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  return { startDate: formatIsoDate(start), endDate: formatIsoDate(end) };
}

export default function AuthorityDashboardPage() {
  const { user } = useAuth();
  const initialDates = getPresetDates(14);

  const [filters, setFilters] = useState({
    startDate: initialDates.startDate,
    endDate: initialDates.endDate,
    area: 'ALL',
  });
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAuthorityAnalytics(filters);
      setAnalytics(data);
    } catch (err) {
      setError(err.message || 'Unable to load Traffic Authority analytics.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const { connected: realtimeConnected } = useRealtimeAvailability(() => {
    loadAnalytics();
  });

  const handlePreset = (days) => {
    const range = getPresetDates(days);
    setFilters((prev) => ({ ...prev, ...range }));
  };

  const handleLogObservation = async (payload) => {
    await createRoadObservation(payload);
    setFeedback(`Recorded measured main-road observation for ${payload.corridorName}.`);
    await loadAnalytics();
  };

  const availableAreas = analytics?.filters?.availableAreas || [];
  const csvDownloadUrl = getAuthorityReportDownloadUrl(filters, 'csv');
  const jsonDownloadUrl = getAuthorityReportDownloadUrl(filters, 'json');

  return (
    <DashboardShell
      title="Traffic Authority & Analytics Dashboard"
      subtitle="Evaluate Nagpur parking pressure, side-lane bay absorption, main-road observations, and pilot outcomes."
      badgeColor="slate"
      icon={TrafficCone}
      portalData={analytics ? { portal: 'Traffic Authority Analytics (Read-Only Oversight)' } : null}
      loading={loading}
      error={error}
    >
      {feedback && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-900"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback('')}
            className="cursor-pointer text-xs font-semibold text-emerald-800 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Date-Range Filters, Area Filter & Downloadable Reports */}
      <Card variant="elevated" padding="md">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <Calendar className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <h2 className="text-sm font-bold text-slate-900">
              Date-Wise Analytics Filters &amp; Reports
            </h2>
            {realtimeConnected && (
              <Badge color="emerald" dot>
                Real-Time Sync Active
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={csvDownloadUrl}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download CSV Report
            </a>
            <a
              href={jsonDownloadUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON
            </a>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
          <div>
            <label htmlFor="auth-start-date" className="block text-xs font-semibold text-slate-600">
              Start Date
            </label>
            <input
              id="auth-start-date"
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters((p) => ({ ...p, startDate: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="auth-end-date" className="block text-xs font-semibold text-slate-600">
              End Date
            </label>
            <input
              id="auth-end-date"
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((p) => ({ ...p, endDate: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="auth-area-filter" className="block text-xs font-semibold text-slate-600">
              Nagpur Area
            </label>
            <select
              id="auth-area-filter"
              value={filters.area}
              onChange={(e) => setFilters((p) => ({ ...p, area: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="ALL">All Areas</option>
              {availableAreas.map((areaName) => (
                <option key={areaName} value={areaName}>
                  {areaName}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Button variant="outline" size="sm" onClick={() => handlePreset(7)}>
              7 Days
            </Button>
            <Button variant="outline" size="sm" onClick={() => handlePreset(14)}>
              14 Days
            </Button>
            <Button variant="outline" size="sm" onClick={() => handlePreset(30)}>
              30 Days
            </Button>
          </div>

          <div>
            <Button
              variant="secondary"
              size="md"
              fullWidth
              leftIcon={RefreshCw}
              disabled={loading}
              onClick={loadAnalytics}
            >
              {loading ? 'Refreshing...' : 'Refresh Analytics'}
            </Button>
          </div>
        </div>
      </Card>

      {/* 1-4 + Overview KPIs */}
      <AuthorityOverviewCards overview={analytics?.overview} />

      {/* Recharts: Occupancy Bar, Utilization Line, Area Comparison & Demand */}
      <AuthorityChartsSection
        occupancyByLocation={analytics?.occupancyByLocation}
        availabilityTrends={analytics?.availabilityTrends}
        areaStatistics={analytics?.areaStatistics}
        demandTrends={analytics?.demandTrends}
      />

      {/* Leaflet Parking Pressure & Road Observation Heatmap */}
      <ParkingHeatmapSection heatmap={analytics?.heatmap} />

      {/* Before-and-After Pilot Comparison (Measured vs Simulated) */}
      <PilotComparisonSection pilotComparison={analytics?.pilotComparison} />

      {/* Area-wise Table, Main-Road Observations & Read-Only Complaints */}
      <ObservationsAndComplaintsSection
        userRole={user?.role}
        observations={analytics?.mainRoadObservations}
        complaints={analytics?.complaints}
        areaStatistics={analytics?.areaStatistics}
        onLogObservation={handleLogObservation}
      />
    </DashboardShell>
  );
}
