import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Bike,
  CarFront,
  Clock,
  Compass,
  ExternalLink,
  LocateFixed,
  MapPin,
  Mic,
  MicOff,
  Navigation,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useGeolocation } from '../../hooks/useGeolocation.js';
import { useRealtimeAvailability } from '../../hooks/useRealtimeAvailability.js';
import { useVoiceSearch } from '../../hooks/useVoiceSearch.js';
import {
  buildNavigationLinks,
  fetchNearbyParking,
  fetchRecommendedParking,
} from '../../services/parkingService.js';
import AvailabilityFreshnessBadge from '../common/AvailabilityFreshnessBadge.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import SmartParkingMap from './SmartParkingMap.jsx';

const NAGPUR_DESTINATION_PRESETS = [
  { label: 'Sitabuldi', lat: 21.1458, lng: 79.0882, query: 'Sitabuldi' },
  { label: 'Civil Lines', lat: 21.1498, lng: 79.0806, query: 'Civil Lines' },
  { label: 'Dharampeth', lat: 21.1415, lng: 79.0631, query: 'Dharampeth' },
  { label: 'Sadar', lat: 21.1586, lng: 79.0764, query: 'Sadar' },
  { label: 'Ramdaspeth', lat: 21.1362, lng: 79.0738, query: 'Ramdaspeth' },
  { label: 'Wardha Road', lat: 21.1235, lng: 79.0728, query: 'Wardha Road' },
];

const VEHICLE_OPTIONS = [
  { id: 'CAR', label: 'Car', icon: CarFront },
  { id: 'BIKE', label: 'Bike', icon: Bike },
  { id: 'ALL', label: 'All Vehicles', icon: null },
];

export default function SmartParkingDiscovery({
  vehicleType: controlledVehicleType,
  onVehicleTypeChange,
  onSelectSpotExternal,
  onBookSpot,
}) {
  const { t, activeLanguageMeta } = useLanguage();
  const { status: geoStatus, position: userPosition, error: geoError, requestLocation } =
    useGeolocation({ autoRequest: true });

  const {
    isSupported: voiceSupported,
    listening: voiceListening,
    startListening: startVoiceSearch,
    stopListening: stopVoiceSearch,
  } = useVoiceSearch({
    lang: activeLanguageMeta.speechLang,
    onTranscript: (spoken) => setSearchQuery(spoken),
  });

  const [internalVehicleType, setInternalVehicleType] = useState('CAR');
  const vehicleType = controlledVehicleType || internalVehicleType;

  const [searchQuery, setSearchQuery] = useState('');
  const [radiusKm, setRadiusKm] = useState(8);
  const [freeOnly, setFreeOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);

  const [mapCenter, setMapCenter] = useState([21.1458, 79.0882]);
  const [locations, setLocations] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [selectedSpotId, setSelectedSpotId] = useState(null);
  const [distanceNote, setDistanceNote] = useState(
    'Straight-line (Haversine) distance shown; actual road-navigation distance depends on street routing.'
  );
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const handleRealtimeUpdate = useCallback((update) => {
    setLocations((prev) =>
      prev.map((loc) => {
        if (loc.id !== update.locationId) return loc;
        const availableForSelected =
          vehicleType === 'CAR'
            ? update.availableCarSpaces
            : vehicleType === 'BIKE'
              ? update.availableBikeSpaces
              : update.availableCarSpaces + update.availableBikeSpaces;

        return {
          ...loc,
          availableCarSpaces: update.availableCarSpaces,
          availableBikeSpaces: update.availableBikeSpaces,
          availableForSelectedVehicle: availableForSelected,
          availabilityStatus: update.availabilityStatus,
          availabilitySource: update.availabilitySource,
          lastAvailabilityAt: update.lastAvailabilityAt,
          freshness: {
            ...loc.freshness,
            ...update.freshness,
            source: update.availabilitySource,
          },
        };
      })
    );
  }, [vehicleType]);

  const { connected: socketConnected } = useRealtimeAvailability(handleRealtimeUpdate);

  const activeOrigin = useMemo(() => {
    if (userPosition) {
      return { lat: userPosition.latitude, lng: userPosition.longitude };
    }
    return { lat: mapCenter[0], lng: mapCenter[1] };
  }, [userPosition, mapCenter]);

  useEffect(() => {
    if (userPosition) {
      setMapCenter([userPosition.latitude, userPosition.longitude]);
    }
  }, [userPosition]);

  const loadParkingData = useCallback(async () => {
    setLoading(true);
    setApiError('');

    try {
      const [nearbyData, recommendedData] = await Promise.all([
        fetchNearbyParking({
          lat: activeOrigin.lat,
          lng: activeOrigin.lng,
          radiusKm,
          vehicleType,
          search: searchQuery.trim() || undefined,
          freeOnly,
          availableOnly,
        }),
        fetchRecommendedParking({
          lat: activeOrigin.lat,
          lng: activeOrigin.lng,
          radiusKm,
          vehicleType,
        }),
      ]);

      const fetchedLocations = nearbyData?.locations || [];
      setLocations(fetchedLocations);
      setRecommended((recommendedData?.locations || []).slice(0, 3));

      if (nearbyData?.distanceNote) {
        setDistanceNote(nearbyData.distanceNote);
      }

      if (fetchedLocations.length > 0) {
        setSelectedSpotId((prev) =>
          fetchedLocations.some((l) => l.id === prev) ? prev : fetchedLocations[0].id
        );
      } else {
        setSelectedSpotId(null);
      }
    } catch (err) {
      setApiError(
        err.message || 'Unable to load approved parking locations from the backend API.'
      );
    } finally {
      setLoading(false);
    }
  }, [activeOrigin.lat, activeOrigin.lng, radiusKm, vehicleType, searchQuery, freeOnly, availableOnly]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadParkingData();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadParkingData]);

  const selectedSpot =
    locations.find((loc) => loc.id === selectedSpotId) ||
    recommended.find((loc) => loc.id === selectedSpotId) ||
    null;

  const handleVehicleSelect = (nextType) => {
    if (onVehicleTypeChange) {
      onVehicleTypeChange(nextType);
    } else {
      setInternalVehicleType(nextType);
    }
  };

  const handleSelectSpot = (spot) => {
    setSelectedSpotId(spot.id);
    setMapCenter([spot.latitude, spot.longitude]);
    if (onSelectSpotExternal) {
      onSelectSpotExternal(spot);
    }
  };

  const handlePresetClick = (preset) => {
    setSearchQuery(preset.query);
    setMapCenter([preset.lat, preset.lng]);
  };

  const selectedNavLinks = selectedSpot
    ? buildNavigationLinks(selectedSpot.latitude, selectedSpot.longitude, userPosition)
    : null;

  return (
    <div className="space-y-6">
      {/* Search, Geolocation & Vehicle Filtering Controls */}
      <Card variant="elevated" padding="md">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              Smart OpenStreetMap Parking Discovery
            </h2>
            <p className="text-xs text-slate-500">
              Showing only legally approved &amp; verified Nagpur parking lots.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {socketConnected && (
              <Badge color="emerald" dot>
                Live Updates On
              </Badge>
            )}
            <Badge color={geoStatus === 'granted' ? 'emerald' : 'slate'} dot>
              {geoStatus === 'granted'
                ? 'Using Your GPS Location'
                : geoStatus === 'requesting'
                  ? 'Requesting Location...'
                  : 'Default Center: Sitabuldi'}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              leftIcon={LocateFixed}
              onClick={requestLocation}
            >
              Use My Location
            </Button>
          </div>
        </div>

        {geoError && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
            {geoError}
          </p>
        )}

        <div className="mt-4 grid gap-4 lg:grid-cols-12 lg:items-end">
          {/* Destination Search Bar + Voice Search */}
          <div className="lg:col-span-5">
            <label htmlFor="smart-map-search" className="block text-xs font-semibold text-slate-700">
              Search Destination in Nagpur
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="smart-map-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('searchPlaceholder')}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-600 focus:outline-none"
                />
              </div>
              {voiceSupported && (
                <button
                  type="button"
                  onClick={voiceListening ? stopVoiceSearch : startVoiceSearch}
                  aria-label={voiceListening ? t('voiceSearchListening') : t('voiceSearchStart')}
                  className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border ${
                    voiceListening
                      ? 'border-rose-500 bg-rose-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {voiceListening ? (
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Mic className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Vehicle-Type Filtering */}
          <div className="lg:col-span-4">
            <span className="block text-xs font-semibold text-slate-700">Vehicle Type</span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {VEHICLE_OPTIONS.map(({ id, label, icon: Icon }) => {
                const active = vehicleType === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleVehicleSelect(id)}
                    aria-pressed={active}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Radius & Quick Toggles */}
          <div className="grid grid-cols-2 gap-2 lg:col-span-3">
            <div>
              <label htmlFor="map-radius" className="block text-xs font-semibold text-slate-700">
                Search Radius
              </label>
              <select
                id="map-radius"
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-xs font-medium text-slate-800"
              >
                <option value={2}>Within 2 km</option>
                <option value={5}>Within 5 km</option>
                <option value={8}>Within 8 km</option>
                <option value={15}>Within 15 km</option>
              </select>
            </div>

            <div className="flex flex-col justify-end gap-1.5">
              <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={freeOnly}
                  onChange={(e) => setFreeOnly(e.target.checked)}
                  className="h-3.5 w-3.5 rounded text-emerald-600"
                />
                Free only
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(e) => setAvailableOnly(e.target.checked)}
                  className="h-3.5 w-3.5 rounded text-emerald-600"
                />
                Open now
              </label>
            </div>
          </div>
        </div>

        {/* Quick Destination Presets */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-xs font-semibold text-slate-500">Jump to Area:</span>
          {NAGPUR_DESTINATION_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handlePresetClick(preset)}
              className="cursor-pointer rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
            >
              {preset.label}
            </button>
          ))}
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="cursor-pointer text-xs font-semibold text-emerald-700 hover:underline"
            >
              Clear Search
            </button>
          )}
        </div>
      </Card>

      {apiError && (
        <Card
          role="alert"
          variant="default"
          padding="md"
          className="border-rose-200 bg-rose-50 text-sm text-rose-800"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              {apiError}
            </span>
            <Button variant="outline" size="sm" leftIcon={RefreshCw} onClick={loadParkingData}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {/* Map + Selected Parking Information Panel */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          {/* Marker Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-4 font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-emerald-500" />
                Available (Green)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-amber-500" />
                Limited (Yellow)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-red-500" />
                Full (Red)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-sky-500" />
                Your Location
              </span>
            </div>
            <span className="text-slate-500">
              {loading ? 'Updating map...' : `${locations.length} approved hubs shown`}
            </span>
          </div>

          <SmartParkingMap
            locations={locations}
            center={mapCenter}
            userPosition={userPosition}
            selectedSpotId={selectedSpotId}
            onSelectSpot={handleSelectSpot}
            onBookSpot={onBookSpot}
          />

          <p className="text-xs text-slate-500">
            <strong>Distance Note:</strong> {distanceNote}
          </p>
        </div>

        {/* Selected Marker Details + Turn-by-Turn Navigation Links */}
        <div className="space-y-4 lg:col-span-4">
          <Card variant="elevated" padding="md">
            {selectedSpot ? (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge color="emerald">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Legally Approved
                  </Badge>
                  <Badge color={selectedSpot.isFree ? 'blue' : 'orange'}>
                    {selectedSpot.isFree
                      ? 'Free Parking'
                      : `₹${selectedSpot.carRatePerHour}/hr Car • ₹${selectedSpot.bikeRatePerHour}/hr Bike`}
                  </Badge>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900">{selectedSpot.name}</h3>
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{selectedSpot.address}</span>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] font-medium text-slate-500">Available Cars</p>
                    <p className="mt-0.5 text-base font-bold text-slate-900">
                      {selectedSpot.availableCarSpaces} / {selectedSpot.carCapacity}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] font-medium text-slate-500">Available Bikes</p>
                    <p className="mt-0.5 text-base font-bold text-slate-900">
                      {selectedSpot.availableBikeSpaces} / {selectedSpot.bikeCapacity}
                    </p>
                  </div>
                </div>

                {selectedSpot.distance && (
                  <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs">
                    <p className="font-semibold text-sky-950">
                      Straight-line Distance (Haversine): {selectedSpot.distance.kilometers} km (
                      {selectedSpot.distance.meters} m)
                    </p>
                    <p className="mt-1 text-sky-800">
                      Actual road-navigation distance may differ along Nagpur streets. Open
                      turn-by-turn directions below.
                    </p>
                  </div>
                )}

                <div className="space-y-2 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    Hours: {selectedSpot.operatingHours} &bull; Total Capacity:{' '}
                    {selectedSpot.totalCapacity}
                  </p>
                  <AvailabilityFreshnessBadge freshness={selectedSpot.freshness} />
                </div>

                {/* Road Navigation Links */}
                {selectedNavLinks && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold text-slate-700">
                      Road Navigation (Actual Street Route)
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={selectedNavLinks.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                      >
                        <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                        Google Maps
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                      <a
                        href={selectedNavLinks.osmUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <Compass className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        OSM Route
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                )}

                {onBookSpot && (
                  <Button
                    variant={selectedSpot.supportsBooking === false ? 'outline' : 'primary'}
                    size="md"
                    fullWidth
                    disabled={
                      selectedSpot.supportsBooking !== false &&
                      selectedSpot.availableForSelectedVehicle <= 0
                    }
                    onClick={() => onBookSpot(selectedSpot)}
                  >
                    {selectedSpot.supportsBooking === false
                      ? 'Walk-In Only (View Details)'
                      : selectedSpot.availableForSelectedVehicle <= 0
                        ? 'Lot Currently Full'
                        : 'Reserve Parking Spot'}
                  </Button>
                )}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-slate-500">
                Click any parking marker on the map to inspect capacity, approval status, and
                navigation links.
              </p>
            )}
          </Card>
        </div>
      </div>

      {/* Top Recommended Approved Parking */}
      {recommended.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-900">
              Recommended Approved Parking
            </h3>
            <span className="text-xs text-slate-500">
              Ranked by legal approval, vehicle fit, straight-line distance, availability, price
              &amp; freshness
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {recommended.map((spot, idx) => (
              <Card
                key={spot.id}
                variant="default"
                padding="sm"
                hoverable
                className="cursor-pointer"
                onClick={() => handleSelectSpot(spot)}
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge color="emerald">#{idx + 1} Recommended</Badge>
                  <span className="text-xs font-bold text-slate-700">
                    Score {spot.recommendationScore}/100
                  </span>
                </div>
                <h4 className="mt-2.5 text-sm font-bold text-slate-900">{spot.name}</h4>
                <p className="mt-0.5 text-xs text-slate-500">
                  {spot.distance?.label} &bull; {spot.availableForSelectedVehicle} open
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {spot.recommendationReasons.slice(0, 3).map((reason) => (
                    <span
                      key={reason}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {reason}
                    </span>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
