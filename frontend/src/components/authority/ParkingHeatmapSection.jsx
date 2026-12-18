import { Circle, CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet';
import Badge from '../ui/Badge.jsx';
import Card from '../ui/Card.jsx';

function getPressureStyle(score) {
  if (score >= 75) return { color: '#ef4444', label: 'High Pressure' };
  if (score >= 45) return { color: '#f59e0b', label: 'Moderate Pressure' };
  return { color: '#10b981', label: 'Low Pressure' };
}

export default function ParkingHeatmapSection({ heatmap }) {
  const locationPoints = heatmap?.locationPoints || [];
  const roadHotspots = heatmap?.roadHotspots || [];
  const nagpurCenter = [21.1458, 79.0805];

  return (
    <Card variant="elevated" padding="md" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Nagpur Parking Pressure Heatmap (Leaflet + OpenStreetMap)
          </h2>
          <p className="text-xs text-slate-500">
            Visualizes approved bay occupancy pressure alongside measured main-road parking hotspots.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-emerald-500" />
            Low (&lt; 45%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-amber-500" />
            Moderate (45–74%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-rose-500" />
            High (75%+)
          </span>
          <Badge color="orange">Dashed Ring = Road Observation</Badge>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200">
        <MapContainer center={nagpurCenter} zoom={13} scrollWheelZoom className="z-0 h-[380px] w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Approved Parking Pressure Intensity Circles */}
          {locationPoints.map((pt) => {
            const style = getPressureStyle(pt.pressureScore);
            return (
              <div key={`hub-${pt.id}`}>
                <Circle
                  center={[pt.latitude, pt.longitude]}
                  radius={260 + pt.pressureScore * 3.5}
                  pathOptions={{
                    color: style.color,
                    fillColor: style.color,
                    fillOpacity: 0.28,
                    weight: 1,
                  }}
                />
                <CircleMarker
                  center={[pt.latitude, pt.longitude]}
                  radius={9}
                  pathOptions={{
                    color: '#ffffff',
                    fillColor: style.color,
                    fillOpacity: 0.95,
                    weight: 2,
                  }}
                >
                  <Popup>
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-slate-900">{pt.name}</p>
                      <p className="text-slate-600">
                        {pt.area} &bull; {pt.parkingType.replace(/_/g, ' ')}
                      </p>
                      <p className="font-semibold text-slate-800">
                        Occupancy: {pt.occupiedSpaces}/{pt.totalCapacity} ({pt.occupancyPct}%)
                      </p>
                      <p className="text-slate-500">Pressure Index: {pt.pressureScore}/100 ({style.label})</p>
                    </div>
                  </Popup>
                </CircleMarker>
              </div>
            );
          })}

          {/* Measured Main-Road Observations */}
          {roadHotspots.map((obs) => (
            <Circle
              key={`road-${obs.id}`}
              center={[obs.latitude, obs.longitude]}
              radius={180 + obs.observedParkedCount * 5}
              pathOptions={{
                color: '#ea580c',
                fillColor: '#f97316',
                fillOpacity: 0.22,
                dashArray: '6 4',
                weight: 2,
              }}
            >
              <Popup>
                <div className="space-y-1 text-xs">
                  <p className="font-bold text-orange-800">Main-Road Field Observation</p>
                  <p className="font-semibold text-slate-900">{obs.name}</p>
                  <p className="text-slate-700">
                    Observed Parked Vehicles: <strong>{obs.observedParkedCount}</strong>
                  </p>
                  <p className="text-slate-600">
                    Congestion: {obs.congestionLevel} &bull; Phase: {obs.pilotPhase}
                  </p>
                </div>
              </Popup>
            </Circle>
          ))}
        </MapContainer>
      </div>
    </Card>
  );
}
