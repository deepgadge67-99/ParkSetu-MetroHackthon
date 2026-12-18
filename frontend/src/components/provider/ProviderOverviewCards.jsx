import { Bike, Building2, CarFront, CheckCircle2, Users } from 'lucide-react';
import Card from '../ui/Card.jsx';

export default function ProviderOverviewCards({ metrics }) {
  const items = [
    {
      label: 'Total Locations',
      value: metrics?.totalLocations ?? 0,
      subtext: `${metrics?.statusCounts?.APPROVED ?? 0} approved • ${metrics?.statusCounts?.PENDING ?? 0} pending`,
      icon: Building2,
      color: 'bg-slate-900 text-white',
    },
    {
      label: 'Total Car Capacity',
      value: metrics?.totalCarCapacity ?? 0,
      subtext: `${metrics?.availableCarSpaces ?? 0} car spaces open`,
      icon: CarFront,
      color: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Total Bike Capacity',
      value: metrics?.totalBikeCapacity ?? 0,
      subtext: `${metrics?.availableBikeSpaces ?? 0} bike spaces open`,
      icon: Bike,
      color: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'Currently Occupied',
      value: metrics?.occupiedSpaces ?? 0,
      subtext: `${metrics?.activeSessionsCount ?? 0} active sessions`,
      icon: Users,
      color: 'bg-orange-50 text-orange-700',
    },
    {
      label: 'Available Spaces',
      value: metrics?.availableSpaces ?? 0,
      subtext: `Out of ${metrics?.totalCapacity ?? 0} total capacity`,
      icon: CheckCircle2,
      color: 'bg-emerald-600 text-white',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {items.map(({ label, value, subtext, icon: Icon, color }) => (
        <Card key={label} variant="default" padding="md">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
            <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${color}`}>
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{subtext}</p>
        </Card>
      ))}
    </div>
  );
}
