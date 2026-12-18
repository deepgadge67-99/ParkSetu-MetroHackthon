import { History, MapPin } from 'lucide-react';
import Card from '../ui/Card.jsx';

export default function RecentlyViewedBar({ spots, onSelectSpot }) {
  if (!spots || spots.length === 0) return null;

  return (
    <Card variant="muted" padding="sm">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <History className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          Recently Viewed:
        </span>

        {spots.map((spot) => (
          <button
            key={spot.id}
            type="button"
            onClick={() => onSelectSpot(spot)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-emerald-400 hover:text-emerald-700"
          >
            <MapPin className="h-3 w-3 text-emerald-600" aria-hidden="true" />
            <span>{spot.name}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}
