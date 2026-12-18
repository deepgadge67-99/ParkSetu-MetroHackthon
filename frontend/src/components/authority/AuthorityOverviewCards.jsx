import {
  Activity,
  AlertTriangle,
  Building2,
  CornerUpRight,
  Eye,
  Layers,
} from 'lucide-react';
import Card from '../ui/Card.jsx';

export default function AuthorityOverviewCards({ overview }) {
  const cards = [
    {
      label: 'Approved Locations',
      value: overview?.totalApprovedLocations ?? 0,
      detail: 'Verified legal hubs across Nagpur',
      icon: Building2,
      tone: 'bg-emerald-600 text-white',
    },
    {
      label: 'Total Capacity',
      value: overview?.totalCapacity ?? 0,
      detail: `${overview?.availableSpaces ?? 0} spaces currently open`,
      icon: Layers,
      tone: 'bg-slate-900 text-white',
    },
    {
      label: 'Current Occupancy',
      value: `${overview?.currentOccupancy ?? 0}`,
      detail: `${overview?.occupancyPercentage ?? 0}% of total capacity occupied`,
      icon: Activity,
      tone: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'Side-Lane Utilization',
      value: `${overview?.sideLaneUtilizationPct ?? 0}%`,
      detail: `${overview?.sideLaneOccupied ?? 0}/${overview?.sideLaneCapacity ?? 0} bays across ${
        overview?.sideLaneLocationsCount ?? 0
      } side-lane hubs`,
      icon: CornerUpRight,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Road Observations',
      value: overview?.totalObservationsInRange ?? 0,
      detail: 'Measured kerbside field counts',
      icon: Eye,
      tone: 'bg-orange-50 text-orange-700',
    },
    {
      label: 'Parking Complaints',
      value: overview?.totalComplaintsInRange ?? 0,
      detail: `${overview?.openComplaintsCount ?? 0} currently open (read-only)`,
      icon: AlertTriangle,
      tone: 'bg-rose-50 text-rose-700',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map(({ label, value, detail, icon: Icon, tone }) => (
        <Card key={label} variant="default" padding="md">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              {label}
            </span>
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone}`}>
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </Card>
      ))}
    </div>
  );
}
