import { BarChart3 } from 'lucide-react';
import { PARKING_STATS, ZONE_UTILIZATION_PREVIEW } from '../../data/landingData.js';
import Card from '../ui/Card.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';

export default function StatsSection() {
  return (
    <section
      id="statistics"
      className="relative overflow-hidden border-b border-slate-800 bg-slate-950 bg-grid-pattern-dark py-16 text-white sm:py-20"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-emerald-500/15 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Parking Statistics"
          title="Built Around Measurable Urban Impact"
          description="Structured capacity across Nagpur’s commercial hubs turns wasted cruising time into predictable, organized parking."
          theme="dark"
        />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PARKING_STATS.map((stat) => (
            <Card
              key={stat.label}
              variant="dark"
              padding="md"
              className="border-slate-800 bg-slate-900/80 transition-colors hover:border-emerald-500/40"
            >
              <p className="font-display text-3xl font-extrabold text-emerald-400 sm:text-4xl">
                {stat.value}
              </p>
              <h3 className="mt-2 text-base font-semibold text-white">{stat.label}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{stat.detail}</p>
            </Card>
          ))}
        </div>

        {/* Zone Utilization Snapshot Card */}
        <Card variant="dark" padding="lg" className="mt-8 border-slate-800 bg-slate-900/70">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h3 className="text-base font-bold text-white">
                Peak-Hour Zone Load Distribution (Preview)
              </h3>
            </div>
            <span className="text-xs text-slate-400">
              Balances traffic away from saturated kerbside blocks
            </span>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ZONE_UTILIZATION_PREVIEW.map((item) => (
              <div key={item.zone} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-200">{item.zone}</span>
                  <span className="text-xs font-medium text-emerald-400">{item.status}</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                    style={{ width: `${item.occupancy}%` }}
                  />
                </div>
                <p className="text-xs text-slate-400">{item.occupancy}% typical peak utilization</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
}
