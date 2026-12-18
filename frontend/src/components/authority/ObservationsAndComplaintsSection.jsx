import { useState } from 'react';
import { AlertTriangle, Eye, PlusCircle } from 'lucide-react';
import { ROLES } from '../../constants/roles.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

export default function ObservationsAndComplaintsSection({
  userRole,
  observations = [],
  complaints = [],
  areaStatistics = [],
  onLogObservation,
}) {
  const canLogObservation = userRole === ROLES.TRAFFIC_AUTHORITY;

  const [form, setForm] = useState({
    corridorName: '',
    area: 'Sitabuldi',
    latitude: '21.1458',
    longitude: '79.0882',
    observedParkedCount: '15',
    congestionLevel: 'MODERATE',
    pilotPhase: 'AFTER_PILOT',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!onLogObservation) return;
    setFormError('');
    setSubmitting(true);
    try {
      await onLogObservation({
        corridorName: form.corridorName.trim(),
        area: form.area.trim(),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        observedParkedCount: Number(form.observedParkedCount),
        congestionLevel: form.congestionLevel,
        pilotPhase: form.pilotPhase,
        notes: form.notes.trim(),
      });
      setForm((prev) => ({ ...prev, corridorName: '', notes: '' }));
    } catch (err) {
      setFormError(err.message || 'Unable to log observation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Area-wise Parking Statistics Table */}
      <Card variant="default" padding="md">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Area-Wise Parking Statistics</h2>
            <p className="text-xs text-slate-500">
              Capacity, bay occupancy, side-lane utilization, and measured road pressure by Nagpur
              zone
            </p>
          </div>
          <Badge color="slate">{areaStatistics.length} Areas</Badge>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                <th className="py-2.5 pr-3">Area</th>
                <th className="py-2.5 pr-3">Approved Lots</th>
                <th className="py-2.5 pr-3">Occupancy</th>
                <th className="py-2.5 pr-3">Side-Lane Util.</th>
                <th className="py-2.5 pr-3">Sessions / Bookings</th>
                <th className="py-2.5 pr-3">Avg Road Parked</th>
                <th className="py-2.5">Complaints</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {areaStatistics.map((row) => (
                <tr key={row.area}>
                  <td className="py-3 pr-3 font-semibold text-slate-900">{row.area}</td>
                  <td className="py-3 pr-3 text-slate-700">{row.locationsCount}</td>
                  <td className="py-3 pr-3 text-slate-700">
                    {row.occupiedSpaces}/{row.totalCapacity} ({row.occupancyPct}%)
                  </td>
                  <td className="py-3 pr-3">
                    <Badge color={row.sideLaneCount > 0 ? 'emerald' : 'slate'}>
                      {row.sideLaneCount > 0 ? `${row.sideLaneUtilizationPct}%` : 'No side-lane lot'}
                    </Badge>
                  </td>
                  <td className="py-3 pr-3 text-slate-700">
                    {row.sessionsCount} / {row.bookingsCount}
                  </td>
                  <td className="py-3 pr-3 font-semibold text-orange-700">
                    {row.roadObservationSamples > 0 ? `${row.avgMainRoadParked} vehicles` : '—'}
                  </td>
                  <td className="py-3 text-slate-700">{row.complaintsCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main-Road Parking Observations + Field Entry */}
        <Card variant="default" padding="md" className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-orange-600" aria-hidden="true" />
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Main-Road Parking Observations
                </h2>
                <p className="text-xs text-slate-500">
                  Collected field observations of kerbside vehicles parked on arterial roads
                </p>
              </div>
            </div>
            <Badge color="orange">{observations.length} Logged</Badge>
          </div>

          {canLogObservation && (
            <form
              onSubmit={handleSubmit}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
            >
              <p className="text-xs font-bold text-slate-800 uppercase">
                Log New Field Observation (Measured)
              </p>
              {formError && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {formError}
                </p>
              )}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Road / Corridor name"
                  value={form.corridorName}
                  onChange={(e) => setForm((p) => ({ ...p, corridorName: e.target.value }))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Area (e.g., Sitabuldi)"
                  value={form.area}
                  onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="number"
                  min="0"
                  required
                  placeholder="Observed parked vehicles"
                  value={form.observedParkedCount}
                  onChange={(e) => setForm((p) => ({ ...p, observedParkedCount: e.target.value }))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <select
                  value={form.congestionLevel}
                  onChange={(e) => setForm((p) => ({ ...p, congestionLevel: e.target.value }))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                >
                  <option value="LOW">Congestion: LOW</option>
                  <option value="MODERATE">Congestion: MODERATE</option>
                  <option value="HIGH">Congestion: HIGH</option>
                  <option value="CRITICAL">Congestion: CRITICAL</option>
                </select>
                <select
                  value={form.pilotPhase}
                  onChange={(e) => setForm((p) => ({ ...p, pilotPhase: e.target.value }))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                >
                  <option value="AFTER_PILOT">Phase: After Pilot</option>
                  <option value="BEFORE_PILOT">Phase: Before Pilot</option>
                </select>
                <input
                  type="text"
                  placeholder="Field notes (optional)"
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                leftIcon={PlusCircle}
                disabled={submitting}
              >
                {submitting ? 'Recording...' : 'Record Measured Observation'}
              </Button>
            </form>
          )}

          <div className="space-y-2.5">
            {observations.length === 0 ? (
              <p className="text-sm text-slate-500">
                No main-road observations found in this date range.
              </p>
            ) : (
              observations.map((obs) => (
                <div
                  key={obs.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge color={obs.isSimulated ? 'amber' : 'emerald'}>
                        {obs.isSimulated ? 'Simulated' : 'Measured Field Count'}
                      </Badge>
                      <Badge color="slate">{obs.pilotPhase.replace(/_/g, ' ')}</Badge>
                      <Badge color={obs.congestionLevel === 'HIGH' || obs.congestionLevel === 'CRITICAL' ? 'rose' : 'orange'}>
                        {obs.congestionLevel}
                      </Badge>
                    </div>
                    <p className="font-bold text-slate-900">{obs.corridorName}</p>
                    <p className="text-slate-500">
                      {obs.area} &bull; {new Date(obs.observedAt).toLocaleDateString()}
                      {obs.notes ? ` • ${obs.notes}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-bold text-slate-900">{obs.observedParkedCount}</p>
                    <p className="text-[11px] text-slate-500">vehicles on road</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Parking Complaints (Read-Only for Authority) */}
        <Card variant="default" padding="md" className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-rose-600" aria-hidden="true" />
              <div>
                <h2 className="text-lg font-bold text-slate-900">Parking Complaints</h2>
                <p className="text-xs text-slate-500">
                  Read-only oversight of driver-submitted issues
                </p>
              </div>
            </div>
            <Badge color="slate">Read-Only</Badge>
          </div>

          <div className="space-y-2.5">
            {complaints.length === 0 ? (
              <p className="text-sm text-slate-500">
                No complaints recorded within the selected filter range.
              </p>
            ) : (
              complaints.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge color={c.status === 'OPEN' ? 'rose' : 'amber'}>{c.status}</Badge>
                    <span className="text-slate-400">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-1.5 font-bold text-slate-900">{c.issueType}</p>
                  <p className="mt-0.5 text-slate-600">{c.description}</p>
                  <p className="mt-1 text-slate-500">
                    {c.parkingLocation?.name || 'General'} &bull; By {c.reporterName}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
