import { BarChart3 } from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Card from '../ui/Card.jsx';

export default function ProviderReportsSection({ reports }) {
  if (!reports) return null;

  const { summary, locationBreakdown } = reports;

  return (
    <Card variant="elevated" padding="md" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">Parking Reports &amp; Utilization</h2>
        </div>
        <Badge color="emerald">{summary.overallOccupancyPct}% Overall Occupancy</Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-slate-50 p-3.5">
          <p className="text-xs text-slate-500">Completed Revenue</p>
          <p className="mt-1 text-xl font-bold text-slate-900">₹{summary.totalRevenue}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3.5">
          <p className="text-xs text-slate-500">Total Sessions</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{summary.totalSessions}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3.5">
          <p className="text-xs text-slate-500">Car Sessions</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{summary.carSessions}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3.5">
          <p className="text-xs text-slate-500">Bike Sessions</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{summary.bikeSessions}</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
              <th className="py-2.5 pr-3">Location</th>
              <th className="py-2.5 pr-3">Status</th>
              <th className="py-2.5 pr-3">Occupancy</th>
              <th className="py-2.5 pr-3">Sessions</th>
              <th className="py-2.5">Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
            {locationBreakdown.map((row) => (
              <tr key={row.id}>
                <td className="py-3 pr-3 font-semibold text-slate-900">{row.name}</td>
                <td className="py-3 pr-3">
                  <Badge color={row.approvalStatus === 'APPROVED' ? 'emerald' : 'amber'}>
                    {row.approvalStatus}
                  </Badge>
                </td>
                <td className="py-3 pr-3 text-slate-700">
                  {row.occupied}/{row.totalCapacity} ({row.occupancyPct}%)
                </td>
                <td className="py-3 pr-3 text-slate-700">{row.totalSessions}</td>
                <td className="py-3 font-semibold text-emerald-700">₹{row.revenue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
