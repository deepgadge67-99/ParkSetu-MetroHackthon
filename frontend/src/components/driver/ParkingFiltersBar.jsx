import { Bike, CarFront, Mic, MicOff, RotateCcw, Search } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useVoiceSearch } from '../../hooks/useVoiceSearch.js';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

export default function ParkingFiltersBar({
  searchQuery,
  onSearchChange,
  vehicleType,
  onVehicleTypeChange,
  distanceFilter,
  onDistanceChange,
  priceFilter,
  onPriceChange,
  availabilityFilter,
  onAvailabilityChange,
  onReset,
}) {
  const { t, activeLanguageMeta } = useLanguage();
  const { isSupported, listening, error: voiceError, startListening, stopListening } =
    useVoiceSearch({
      lang: activeLanguageMeta.speechLang,
      onTranscript: (spokenText) => onSearchChange(spokenText),
    });

  const vehicleOptions = [
    { id: 'Car', label: t('car'), icon: CarFront },
    { id: 'Bike', label: t('bike'), icon: Bike },
    { id: 'All', label: t('both'), icon: null },
  ];

  return (
    <Card variant="elevated" padding="md">
      <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
        {/* Search Parking Input + Voice Search Enhancement */}
        <div className="lg:col-span-5">
          <label
            htmlFor="driver-parking-search"
            className="block text-sm font-semibold text-slate-800"
          >
            {t('searchPrompt')}
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="driver-parking-search"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white py-3 pr-4 pl-11 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {isSupported && (
              <button
                type="button"
                onClick={listening ? stopListening : startListening}
                aria-label={listening ? t('voiceSearchListening') : t('voiceSearchStart')}
                title={listening ? t('voiceSearchListening') : t('voiceSearchStart')}
                className={`inline-flex min-h-[46px] min-w-[46px] shrink-0 cursor-pointer items-center justify-center rounded-xl border px-3 text-xs font-semibold transition ${
                  listening
                    ? 'border-rose-500 bg-rose-600 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {listening ? (
                  <MicOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Mic className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
          {listening && (
            <p role="status" className="mt-1 text-xs font-medium text-emerald-700">
              {t('voiceSearchListening')}
            </p>
          )}
          {voiceError && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {voiceError}
            </p>
          )}
        </div>

        {/* Vehicle Type Selector (Car / Bike) — Touch-friendly >= 46px height */}
        <div className="lg:col-span-7">
          <span className="block text-sm font-semibold text-slate-800">{t('selectVehicle')}</span>
          <div
            role="group"
            aria-label={t('selectVehicle')}
            className="mt-1.5 grid grid-cols-3 gap-2.5"
          >
            {vehicleOptions.map(({ id, label, icon: Icon }) => {
              const isSelected = vehicleType === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onVehicleTypeChange(id)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-600 text-white shadow-sm'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Simple Everyday Filters */}
      <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
        <div>
          <label htmlFor="filter-distance" className="block text-xs font-semibold text-slate-700">
            Distance from You
          </label>
          <select
            id="filter-distance"
            value={distanceFilter}
            onChange={(e) => onDistanceChange(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
          >
            <option value="all">Any Distance</option>
            <option value="500">Within 500 m (Walking)</option>
            <option value="1000">Within 1 km</option>
            <option value="2000">Within 2 km</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-price" className="block text-xs font-semibold text-slate-700">
            Parking Fee
          </label>
          <select
            id="filter-price"
            value={priceFilter}
            onChange={(e) => onPriceChange(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
          >
            <option value="all">Free &amp; Paid</option>
            <option value="free">Free Parking Only</option>
            <option value="paid">Paid Parking Only</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-availability"
            className="block text-xs font-semibold text-slate-700"
          >
            Space Availability
          </label>
          <select
            id="filter-availability"
            value={availabilityFilter}
            onChange={(e) => onAvailabilityChange(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
          >
            <option value="available">Available Spaces Only</option>
            <option value="all">Show All (Including Full)</option>
          </select>
        </div>

        <div>
          <Button variant="outline" size="md" fullWidth leftIcon={RotateCcw} onClick={onReset}>
            Clear Filters
          </Button>
        </div>
      </div>
    </Card>
  );
}
