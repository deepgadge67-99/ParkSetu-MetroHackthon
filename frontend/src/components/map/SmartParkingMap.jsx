import { useEffect } from 'react';
import L from 'leaflet';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import {
  BadgeCheck,
  Bike,
  CarFront,
  Clock,
  ExternalLink,
  Navigation,
  RefreshCw,
} from 'lucide-react';
import { buildNavigationLinks } from '../../services/parkingService.js';

const MARKER_STYLES = {
  available: { bg: '#10b981', border: '#065f46', label: 'Available' },
  limited: { bg: '#f59e0b', border: '#92400e', label: 'Limited' },
  full: { bg: '#ef4444', border: '#991b1b', label: 'Full' },
};

function createParkingMarkerIcon(status, count, isSelected) {
  const style = MARKER_STYLES[status] || MARKER_STYLES.available;
  const text = status === 'full' ? 'Full' : `${count} P`;
  const scale = isSelected ? 'transform: scale(1.16); box-shadow: 0 0 0 4px rgba(15,23,42,0.28);' : '';

  return L.divIcon({
    className: 'parksmart-custom-marker',
    html: `<div style="
      display:inline-flex;
      align-items:center;
      justify-content:center;
      min-width:44px;
      height:28px;
      padding:0 8px;
      border-radius:9999px;
      background:${style.bg};
      border:2px solid #ffffff;
      outline:1.5px solid ${style.border};
      color:#ffffff;
      font-family:Inter,system-ui,sans-serif;
      font-size:11px;
      font-weight:700;
      box-shadow:0 4px 10px rgba(15,23,42,0.25);
      white-space:nowrap;
      ${scale}
    ">${text}</div>`,
    iconSize: [48, 28],
    iconAnchor: [24, 14],
    popupAnchor: [0, -14],
  });
}

const userLocationIcon = L.divIcon({
  className: 'parksmart-user-marker',
  html: `<div style="
    width:18px;
    height:18px;
    border-radius:9999px;
    background:#0ea5e9;
    border:3px solid #ffffff;
    box-shadow:0 0 0 6px rgba(14,165,233,0.28);
  "></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function MapViewportController({ center, zoom = 14 }) {
  const map = useMap();

  useEffect(() => {
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      map.flyTo(center, zoom, { duration: 0.6 });
    }
  }, [center, zoom, map]);

  return null;
}

export default function SmartParkingMap({
  locations,
  center,
  userPosition,
  selectedSpotId,
  onSelectSpot,
  onBookSpot,
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
      <MapContainer
        center={center}
        zoom={14}
        scrollWheelZoom
        className="z-0 h-[360px] w-full sm:h-[430px]"
      >
        <MapViewportController center={center} />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* User's Current Location (only shown when browser geolocation permission is granted) */}
        {userPosition && (
          <>
            <Circle
              center={[userPosition.latitude, userPosition.longitude]}
              radius={Math.min(userPosition.accuracy || 120, 400)}
              pathOptions={{
                color: '#0ea5e9',
                fillColor: '#38bdf8',
                fillOpacity: 0.14,
                weight: 1.5,
              }}
            />
            <Marker
              position={[userPosition.latitude, userPosition.longitude]}
              icon={userLocationIcon}
            >
              <Popup>
                <div className="text-xs">
                  <p className="font-bold text-slate-900">Your Current Location</p>
                  <p className="text-slate-600">
                    Accuracy ~{userPosition.accuracy} m &bull; Straight-line distances are measured
                    from here.
                  </p>
                </div>
              </Popup>
            </Marker>
          </>
        )}

        {/* Legally Approved & Verified Parking Markers */}
        {locations
          .filter((spot) => spot.isLegallyApproved === true)
          .map((spot) => {
            const isSelected = spot.id === selectedSpotId;
            const navLinks = buildNavigationLinks(
              spot.latitude,
              spot.longitude,
              userPosition
            );

            return (
              <Marker
                key={spot.id}
                position={[spot.latitude, spot.longitude]}
                icon={createParkingMarkerIcon(
                  spot.availabilityStatus,
                  spot.availableForSelectedVehicle,
                  isSelected
                )}
                eventHandlers={{
                  click: () => onSelectSpot(spot),
                }}
              >
                <Popup minWidth={250} maxWidth={290}>
                  <div className="space-y-2 text-xs text-slate-700">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                        Legally Approved
                      </span>
                      <span className="font-semibold text-slate-900">
                        {spot.isFree ? 'Free' : `₹${spot.carRatePerHour}/hr`}
                      </span>
                    </div>

                    <div>
                      <p className="text-sm font-bold text-slate-900">{spot.name}</p>
                      <p className="mt-0.5 text-slate-600">{spot.address}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-50 p-2">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                        <CarFront className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        {spot.availableCarSpaces}/{spot.carCapacity} Car
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                        <Bike className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        {spot.availableBikeSpaces}/{spot.bikeCapacity} Bike
                      </span>
                    </div>

                    {spot.distance && (
                      <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                        <p className="font-semibold text-slate-900">
                          {spot.distance.label}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Actual road distance is calculated by turn-by-turn navigation below.
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {spot.operatingHours}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        {spot.freshness?.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <a
                        href={navLinks.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                      >
                        <Navigation className="h-3 w-3" aria-hidden="true" />
                        Road Route
                        <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                      </a>
                      {onBookSpot && spot.availableForSelectedVehicle > 0 && (
                        <button
                          type="button"
                          onClick={() => onBookSpot(spot)}
                          className="inline-flex flex-1 cursor-pointer items-center justify-center rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          Book Spot
                        </button>
                      )}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
      </MapContainer>
    </div>
  );
}
