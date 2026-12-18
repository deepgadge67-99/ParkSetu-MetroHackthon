import { Clock, Info, QrCode } from 'lucide-react';

function getFreshnessMeta(lastUpdated, freshness) {
  const tier = freshness?.tier || 'fresh';
  const label = freshness?.label || lastUpdated || 'Recently updated';
  const source = freshness?.source || 'PROVIDER_MANUAL';

  const sourceLabel =
    source === 'QR_SCAN'
      ? 'QR Gate Scan'
      : source === 'BOOKING_SYSTEM'
        ? 'Booking Update'
        : 'Manual Provider Entry (Not sensor-based)';

  const badgeStyles =
    tier === 'fresh'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : tier === 'recent'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-slate-200 bg-slate-100 text-slate-700';

  const dotStyle =
    tier === 'fresh'
      ? 'bg-emerald-500'
      : tier === 'recent'
        ? 'bg-amber-500'
        : 'bg-slate-400';

  return { tier, label, source, sourceLabel, badgeStyles, dotStyle };
}

export default function AvailabilityFreshnessBadge({ lastUpdated, freshness }) {
  const meta = getFreshnessMeta(lastUpdated, freshness);

  return (
    <div className={`rounded-xl border px-3 py-2 text-[11px] ${meta.badgeStyles}`}>
      <div className="flex items-center justify-between gap-2 font-semibold">
        <span className="inline-flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${meta.dotStyle}`} aria-hidden="true" />
          <Clock className="h-3 w-3" aria-hidden="true" />
          Updated {meta.label}
        </span>
        <span className="uppercase tracking-wide">{meta.tier}</span>
      </div>
      <p className="mt-1 flex items-center gap-1 text-[10px] opacity-85">
        {meta.source === 'QR_SCAN' ? (
          <QrCode className="h-3 w-3 shrink-0" aria-hidden="true" />
        ) : (
          <Info className="h-3 w-3 shrink-0" aria-hidden="true" />
        )}
        <span>Source: {meta.sourceLabel}</span>
      </p>
    </div>
  );
}
