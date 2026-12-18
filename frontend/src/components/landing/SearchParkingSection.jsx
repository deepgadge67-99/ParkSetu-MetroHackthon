import { useMemo, useState } from 'react';
import {
  Bike,
  CarFront,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Search,
  Zap,
} from 'lucide-react';
import { NAGPUR_PARKING_ZONES } from '../../data/landingData.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';

const VEHICLE_FILTERS = ['All', '2-Wheeler', '4-Wheeler', 'EV'];
const POPULAR_AREAS = ['All Areas', 'Sitabuldi', 'Dharampeth', 'Sadar', 'Civil Lines', 'Wardha Road'];

export default function SearchParkingSection() {
  const [query, setQuery] = useState('');
  const [selectedArea, setSelectedArea] = useState('All Areas');
  const [vehicleType, setVehicleType] = useState('All');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [selectedZone, setSelectedZone] = useState(null);

  const filteredZones = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return NAGPUR_PARKING_ZONES.filter((zone) => {
      const matchesQuery =
        !normalizedQuery ||
        zone.name.toLowerCase().includes(normalizedQuery) ||
        zone.area.toLowerCase().includes(normalizedQuery) ||
        zone.corridor.toLowerCase().includes(normalizedQuery);

      const matchesArea =
        selectedArea === 'All Areas' || zone.area.toLowerCase() === selectedArea.toLowerCase();

      const matchesVehicle =
        vehicleType === 'All' || zone.vehicleTypes.includes(vehicleType);

      const matchesAvailability = !onlyAvailable || zone.availableSlots > 0;

      return matchesQuery && matchesArea && matchesVehicle && matchesAvailability;
    });
  }, [query, selectedArea, vehicleType, onlyAvailable]);

  const handleReset = () => {
    setQuery('');
    setSelectedArea('All Areas');
    setVehicleType('All');
    setOnlyAvailable(false);
    setSelectedZone(null);
  };

  return (
    <section id="search" className="border-b border-slate-200/80 bg-slate-50 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Search Parking"
          title="Discover Open Bays Around the Corner in Nagpur"
          description="Filter verified off-street parking lots by Nagpur locality, vehicle category, and live availability before you hit traffic."
        />

        {/* Search & Filter Panel */}
        <Card variant="elevated" padding="md" className="mt-10 border-slate-200">
          <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-5">
              <label
                htmlFor="parking-search-input"
                className="block text-xs font-semibold tracking-wide text-slate-600 uppercase"
              >
                Destination or Landmark
              </label>
              <div className="relative mt-1.5">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="parking-search-input"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Try Sitabuldi, Variety Square, Dharampeth, Zero Mile..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                />
              </div>
            </div>

            <div className="sm:grid sm:grid-cols-2 sm:gap-4 lg:col-span-5 lg:grid-cols-2">
              <div>
                <label
                  htmlFor="vehicle-type-select"
                  className="block text-xs font-semibold tracking-wide text-slate-600 uppercase"
                >
                  Vehicle Type
                </label>
                <select
                  id="vehicle-type-select"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                >
                  {VEHICLE_FILTERS.map((type) => (
                    <option key={type} value={type}>
                      {type === 'All' ? 'All Vehicles' : type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-3 flex items-end sm:mt-0">
                <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100">
                  <span>Available Now</span>
                  <input
                    type="checkbox"
                    checked={onlyAvailable}
                    onChange={(e) => setOnlyAvailable(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                </label>
              </div>
            </div>

            <div className="lg:col-span-2">
              <Button variant="secondary" size="md" fullWidth onClick={handleReset}>
                Reset Filters
              </Button>
            </div>
          </div>

          {/* Popular Nagpur Area Pills */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            <span className="text-xs font-semibold text-slate-500">Quick Zones:</span>
            {POPULAR_AREAS.map((area) => {
              const active = selectedArea === area;
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => setSelectedArea(area)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {area}
                </button>
              );
            })}
          </div>
        </Card>

        {/* Selection Feedback Banner */}
        {selectedZone && (
          <div
            role="status"
            className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-950"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Selected Corner Hub: {selectedZone.name} ({selectedZone.area})
                </p>
                <p className="text-emerald-800">
                  {selectedZone.availableSlots} bays open &bull; {selectedZone.corridor} &bull; ₹
                  {selectedZone.pricePerHour}/hr. Live slot reservation flow will connect to the
                  database in the next module.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedZone(null)}
              className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Matching Zone Cards */}
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredZones.length === 0 ? (
            <Card variant="default" padding="lg" className="text-center md:col-span-2 lg:col-span-3">
              <p className="text-base font-semibold text-slate-900">
                No parking hubs matched your current filters.
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing your search query or switching to &ldquo;All Areas&rdquo;.
              </p>
              <div className="mt-4">
                <Button variant="outline" size="sm" onClick={handleReset}>
                  Show All Nagpur Hubs
                </Button>
              </div>
            </Card>
          ) : (
            filteredZones.map((zone) => {
              const isFull = zone.availableSlots === 0;
              const occupancyPct = Math.round(
                ((zone.totalSlots - zone.availableSlots) / zone.totalSlots) * 100
              );

              return (
                <Card
                  key={zone.id}
                  variant="default"
                  padding="md"
                  hoverable
                  className="flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Badge color={isFull ? 'rose' : zone.evReady ? 'emerald' : 'slate'} dot>
                        {isFull ? 'Full' : `${zone.availableSlots} Bays Open`}
                      </Badge>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {zone.tag}
                      </span>
                    </div>

                    <h3 className="mt-3.5 text-lg font-bold text-slate-900">{zone.name}</h3>

                    <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                      <span>{zone.corridor}</span>
                    </p>

                    {/* Capacity progress bar */}
                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>Occupancy</span>
                        <span className="font-semibold text-slate-700">
                          {zone.totalSlots - zone.availableSlots}/{zone.totalSlots} occupied
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isFull
                              ? 'bg-rose-500'
                              : occupancyPct > 75
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                          }`}
                          style={{ width: `${occupancyPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {zone.vehicleTypes.map((type) => (
                        <span
                          key={type}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                        >
                          {type === '2-Wheeler' && <Bike className="h-3 w-3" aria-hidden="true" />}
                          {type === '4-Wheeler' && (
                            <CarFront className="h-3 w-3" aria-hidden="true" />
                          )}
                          {type === 'EV' && (
                            <Zap className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                          )}
                          {type}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <p className="text-lg font-bold text-slate-900">
                        ₹{zone.pricePerHour}
                        <span className="text-xs font-normal text-slate-500"> / hr</span>
                      </p>
                      <p className="flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {zone.walkingTime}
                      </p>
                    </div>

                    <Button
                      variant={isFull ? 'outline' : 'primary'}
                      size="sm"
                      disabled={isFull}
                      leftIcon={Navigation}
                      onClick={() => setSelectedZone(zone)}
                    >
                      {isFull ? 'Unavailable' : 'Select Bay'}
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
