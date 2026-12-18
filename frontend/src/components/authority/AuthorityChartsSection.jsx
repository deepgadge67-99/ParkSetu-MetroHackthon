import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Badge from '../ui/Badge.jsx';
import Card from '../ui/Card.jsx';

function EmptyChartNotice({ message }) {
  return (
    <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-xs text-slate-500">
      {message}
    </div>
  );
}

export default function AuthorityChartsSection({
  occupancyByLocation = [],
  availabilityTrends = [],
  areaStatistics = [],
  demandTrends = [],
}) {
  const occupancyData = occupancyByLocation.map((loc) => ({
    name: loc.name.length > 18 ? `${loc.name.slice(0, 16)}…` : loc.name,
    Occupied: loc.occupiedSpaces,
    Available: loc.availableSpaces,
    occupancyPct: loc.occupancyPct,
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* 1. Occupancy Bar Chart */}
      <Card variant="elevated" padding="md">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Occupancy Bar Chart</h2>
            <p className="text-xs text-slate-500">
              Occupied vs. available spaces across approved Nagpur locations
            </p>
          </div>
          <Badge color="emerald">PostgreSQL Live</Badge>
        </div>

        {occupancyData.length === 0 ? (
          <EmptyChartNotice message="No approved locations matched the selected area filter." />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={occupancyData} margin={{ top: 10, right: 10, left: -15, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  angle={-15}
                  textAnchor="end"
                  height={50}
                />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Occupied" stackId="cap" fill="#059669" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Available" stackId="cap" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 2. Parking Utilization Line Chart */}
      <Card variant="elevated" padding="md">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Parking Utilization &amp; Availability Trend
            </h2>
            <p className="text-xs text-slate-500">
              Date-wise utilization % from recorded availability history snapshots
            </p>
          </div>
          <Badge color="blue">Measured Snapshots</Badge>
        </div>

        {availabilityTrends.length === 0 ? (
          <EmptyChartNotice message="No availability history snapshots recorded inside this date range." />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={availabilityTrends} margin={{ top: 10, right: 15, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="utilizationPct"
                  name="Utilization %"
                  stroke="#0284c7"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="avgOccupiedSpaces"
                  name="Avg Occupied Bays"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 3. Area-wise Comparison Chart */}
      <Card variant="elevated" padding="md">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Area-Wise Comparison Chart</h2>
            <p className="text-xs text-slate-500">
              Lot occupancy % vs. side-lane utilization % and observed road pressure
            </p>
          </div>
          <Badge color="orange">Corridor View</Badge>
        </div>

        {areaStatistics.length === 0 ? (
          <EmptyChartNotice message="No area statistics available for the selected filters." />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={areaStatistics} margin={{ top: 10, right: 10, left: -15, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="area" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="occupancyPct" name="Area Occupancy %" fill="#0f172a" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="sideLaneUtilizationPct"
                  name="Side-Lane Utilization %"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="avgMainRoadParked"
                  name="Avg Road-Parked Count"
                  fill="#f97316"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 4. Parking Demand Charts (Date-wise Car vs Bike Demand) */}
      <Card variant="elevated" padding="md">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Date-Wise Parking Demand Chart
            </h2>
            <p className="text-xs text-slate-500">
              Combined Car &amp; Bike demand from recorded sessions and confirmed bookings
            </p>
          </div>
          <Badge color="slate">Sessions + Bookings</Badge>
        </div>

        {demandTrends.length === 0 ? (
          <EmptyChartNotice message="No sessions or bookings recorded within the selected date range." />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={demandTrends} margin={{ top: 10, right: 10, left: -15, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="carDemand" name="Car Demand" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="bikeDemand" name="Bike Demand" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}
