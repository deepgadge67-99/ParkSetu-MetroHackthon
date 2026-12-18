import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Bike,
  CalendarClock,
  CarFront,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  ShieldCheck,
  Ticket,
  X,
} from 'lucide-react';
import { createBooking } from '../../services/bookingService.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

const DURATION_OPTIONS = [
  { minutes: 30, label: '30 mins' },
  { minutes: 60, label: '1 hour' },
  { minutes: 120, label: '2 hours' },
  { minutes: 180, label: '3 hours' },
  { minutes: 240, label: '4 hours' },
  { minutes: 360, label: '6 hours' },
  { minutes: 480, label: '8 hours' },
];

function toLocalDateTimeInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export default function BookingModal({
  spot,
  defaultVehicleType = 'CAR',
  defaultVehicleNumber = 'MH-31-AB-4821',
  onClose,
  onBookingCreated,
}) {
  const supportsBooking = spot?.supportsBooking !== false;

  const [vehicleType, setVehicleType] = useState(
    defaultVehicleType === 'BIKE' || defaultVehicleType === 'Bike' ? 'BIKE' : 'CAR'
  );
  const [vehicleNumber, setVehicleNumber] = useState(defaultVehicleNumber);
  const [arrivalLocal, setArrivalLocal] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 15 * 60 * 1000))
  );
  const [durationMinutes, setDurationMinutes] = useState(120);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    setError('');
    setConfirmedBooking(null);
  }, [spot?.id]);

  if (!spot) return null;

  const hourlyRate =
    vehicleType === 'CAR'
      ? (spot.carRatePerHour ?? spot.carRate ?? 0)
      : (spot.bikeRatePerHour ?? spot.bikeRate ?? 0);

  const estimatedFee = spot.isFree
    ? 0
    : Math.max(1, Math.ceil(durationMinutes / 60)) * hourlyRate;

  const availableForSelected =
    vehicleType === 'CAR' ? spot.availableCarSpaces : spot.availableBikeSpaces;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supportsBooking) return;

    const trimmedPlate = vehicleNumber.trim().toUpperCase().replace(/\s+/g, '-');
    if (!/^[A-Z0-9-]{4,16}$/.test(trimmedPlate)) {
      setError('Enter a valid vehicle registration number (e.g., MH-31-AB-4821).');
      return;
    }

    const arrivalDate = new Date(arrivalLocal);
    if (Number.isNaN(arrivalDate.getTime())) {
      setError('Please select a valid arrival date and time.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const booking = await createBooking({
        parkingLocationId: spot.id,
        vehicleType,
        vehicleNumber: trimmedPlate,
        arrivalTime: arrivalDate.toISOString(),
        durationMinutes,
      });
      setConfirmedBooking(booking);
      if (onBookingCreated) {
        onBookingCreated(booking);
      }
    } catch (err) {
      setError(err.message || 'Unable to create booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <Card variant="elevated" padding="md" className="max-h-[92vh] w-full max-w-xl overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge color="emerald">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verified Parking
              </Badge>
              <Badge color={supportsBooking ? 'blue' : 'amber'}>
                {supportsBooking ? 'Advance Booking Supported' : 'Walk-In Only'}
              </Badge>
            </div>
            <h2 id="booking-modal-title" className="mt-2 text-xl font-bold text-slate-900">
              {confirmedBooking ? 'Booking Confirmed' : spot.name}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
              <MapPin className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              <span>{spot.address}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Parking Details Summary */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
          <div>
            <p className="text-slate-500">Car Spaces / Rate</p>
            <p className="mt-0.5 font-bold text-slate-900">
              {spot.availableCarSpaces} open &bull;{' '}
              {spot.isFree ? 'Free' : `₹${spot.carRatePerHour ?? spot.carRate ?? 0}/hr`}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Bike Spaces / Rate</p>
            <p className="mt-0.5 font-bold text-slate-900">
              {spot.availableBikeSpaces} open &bull;{' '}
              {spot.isFree ? 'Free' : `₹${spot.bikeRatePerHour ?? spot.bikeRate ?? 0}/hr`}
            </p>
          </div>
          <div className="col-span-2 flex items-center gap-1.5 border-t border-slate-200 pt-2 text-slate-600">
            <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Operating Hours: {spot.operatingHours}</span>
          </div>
          {spot.parkingRules && (
            <div className="col-span-2 flex items-start gap-1.5 text-slate-600">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>Rules: {spot.parkingRules}</span>
            </div>
          )}
        </div>

        {confirmedBooking ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-950">
              <div className="flex items-center gap-2.5 font-bold text-emerald-800">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <span>Reservation Locked in PostgreSQL</span>
              </div>
              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-emerald-700">Booking Code</span>
                  <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-sm font-bold text-slate-900">
                    <Ticket className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    {confirmedBooking.bookingCode}
                  </p>
                </div>
                <div>
                  <span className="text-emerald-700">Vehicle</span>
                  <p className="mt-0.5 font-bold text-slate-900">
                    {confirmedBooking.vehicleType} &bull; {confirmedBooking.vehicleNumber}
                  </p>
                </div>
                <div>
                  <span className="text-emerald-700">Arrival Window</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {new Date(confirmedBooking.arrivalTime).toLocaleString([], {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>
                <div>
                  <span className="text-emerald-700">Duration &amp; Estimate</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {confirmedBooking.durationMinutes} mins &bull;{' '}
                    {confirmedBooking.estimatedAmount === 0
                      ? 'Free'
                      : `₹${confirmedBooking.estimatedAmount}`}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-emerald-800">
                Please check in before{' '}
                <strong>
                  {new Date(confirmedBooking.expiresAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </strong>{' '}
                (30-minute grace window) or the reservation will expire automatically.
              </p>
            </div>

            <Button variant="primary" size="md" fullWidth onClick={onClose}>
              Done — View in My Bookings
            </Button>
          </div>
        ) : !supportsBooking ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-bold">Walk-In Roadside Parking Only</p>
              <p className="mt-1 text-xs leading-relaxed text-amber-800">
                Not every Nagpur roadside bay accepts advance bookings. This location operates on
                a first-come, first-served walk-in basis. Use road navigation to reach the bay
                directly.
              </p>
            </div>
            <Button variant="secondary" size="md" fullWidth onClick={onClose}>
              Close
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <span className="block text-xs font-semibold text-slate-700">Vehicle Type</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setVehicleType('CAR')}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                    vehicleType === 'CAR'
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <CarFront className="h-4 w-4" aria-hidden="true" />
                  <span>Car ({spot.availableCarSpaces} open)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVehicleType('BIKE')}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                    vehicleType === 'BIKE'
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Bike className="h-4 w-4" aria-hidden="true" />
                  <span>Bike ({spot.availableBikeSpaces} open)</span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="booking-plate" className="block text-xs font-semibold text-slate-700">
                Vehicle Number
              </label>
              <input
                id="booking-plate"
                type="text"
                required
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="MH-31-AB-4821"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="booking-arrival"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Arrival Date &amp; Time
                </label>
                <input
                  id="booking-arrival"
                  type="datetime-local"
                  required
                  value={arrivalLocal}
                  onChange={(e) => setArrivalLocal(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="booking-duration"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Parking Duration
                </label>
                <select
                  id="booking-duration"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                >
                  {DURATION_OPTIONS.map((opt) => (
                    <option key={opt.minutes} value={opt.minutes}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm">
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <CalendarClock className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Estimated Parking Fee
              </span>
              <span className="text-lg font-bold text-emerald-800">
                {estimatedFee === 0 ? 'Free' : `₹${estimatedFee}`}
              </span>
            </div>

            <div className="flex gap-2.5">
              <Button variant="outline" size="md" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                fullWidth
                disabled={submitting || availableForSelected <= 0}
                leftIcon={ShieldCheck}
              >
                {submitting
                  ? 'Confirming Reservation...'
                  : availableForSelected <= 0
                    ? `No ${vehicleType.toLowerCase()} spaces open`
                    : 'Confirm Reservation'}
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
