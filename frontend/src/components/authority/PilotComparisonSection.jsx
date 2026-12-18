import { AlertCircle, ArrowDownRight, CheckCircle2, Info } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Badge from '../ui/Badge.jsx';
import Card from '../ui/Card.jsx';

export default function PilotComparisonSection({ pilotComparison }) {
  if (!pilotComparison) return null;

  const {
    hasMeasuredBefore,
    hasMeasuredAfter,
    beforeSampleCount,
    afterSampleCount,
    beforeAvgMainRoadParked,
    afterAvgMainRoadParked,
    measuredReductionPct,
    areaComparison = [],
    simulatedTargetBenchmark,
  } = pilotComparison;

  const chartData = areaComparison.map((row) => ({
    area: row.area,
    'Before Pilot (Measured)': row.beforeAvgParked ?? 0,
    'After Pilot (Measured)': row.afterAvgParked ?? 0,
  }));

  return (
    <Card variant="elevated" padding="md" className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge color="emerald" dot>
              Measured Field Observations
            </Badge>
            <Badge color="amber">Simulated Benchmark Separated</Badge>
          </div>
          <h2 className="mt-2 text-lg font-bold text-slate-900">
            Before-and-After Pilot Comparison
          </h2>
          <p className="text-xs text-slate-600">
            Compares actual recorded main-road parking field counts before vs. after corner-bay
            activation. Estimated benchmarks are explicitly separated and never shown as measured
            results.
          </p>
        </div>
      </div>

      {/* Measured Metrics vs Simulated Benchmark */}
      <div className="grid gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold text-slate-500">
            Before Pilot (Measured Avg)
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900">
            {hasMeasuredBefore ? `${beforeAvgMainRoadParked} vehicles` : 'No data'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Based on {beforeSampleCount} collected field survey(s)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold text-slate-500">
            After Pilot (Measured Avg)
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900">
            {hasMeasuredAfter ? `${afterAvgMainRoadParked} vehicles` : 'No data'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Based on {afterSampleCount} collected field survey(s)
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Measured Main-Road Change
          </p>
          <p className="mt-1 flex items-center gap-1 font-display text-2xl font-bold text-emerald-900">
            {measuredReductionPct !== null ? (
              <>
                <ArrowDownRight className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                {measuredReductionPct}%
              </>
            ) : (
              'Pending'
            )}
          </p>
          <p className="mt-1 text-[11px] text-emerald-800">
            Calculated solely from collected PostgreSQL observations
          </p>
        </div>

        {/* Explicitly Labeled Simulated Target */}
        <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
            <AlertCircle className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
            Simulated Planning Target
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-amber-950">
            {simulatedTargetBenchmark?.targetRoadReductionPct}% target
          </p>
          <p className="mt-1 text-[11px] font-medium text-amber-800">
            SIMULATED BENCHMARK — NOT A MEASURED RESULT
          </p>
        </div>
      </div>

      {/* Measured Before/After Chart */}
      {chartData.length > 0 ? (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="area" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="Before Pilot (Measured)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="After Pilot (Measured)" fill="#059669" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          <Info className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <span>No before/after field observations available for the selected area filter.</span>
        </div>
      )}
    </Card>
  );
}
