import {
  BadgeCheck,
  Bike,
  CarFront,
  Clock,
  Layers,
  MapPin,
  Navigation,
  ShieldAlert,
} from 'lucide-react';
import AvailabilityFreshnessBadge from '../common/AvailabilityFreshnessBadge.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

export default function ParkingSpotCard({
  spot,
  vehicleType,
  isSelected,
  onSelectOnMap,
  onBookSpot,
}) {
  const relevantSpaces =
    vehicleType === 'Car'
      ? spot.availableCarSpaces
      : vehicleType === 'Bike'
        ? spot.availableBikeSpaces
        : spot.availableCarSpaces + spot.availableBikeSpaces;

  const isUnavailable = relevantSpaces === 0;
  const supportsBooking = spot.supportsBooking !== false;

  return (
    <Card
      variant="default"
      padding="md"
      hoverable
      className={`flex flex-col justify-between ${
        isSelected ? 'border-emerald-500 ring-2 ring-emerald-500/20' : ''
      }`}
    >
      <div>
        {/* Header: Verification, Booking & Free/Paid Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge color={spot.verified || spot.isLegallyApproved ? 'emerald' : 'amber'}>
            {spot.verified || spot.isLegallyApproved ? (
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{spot.verificationLabel || (spot.isLegallyApproved ? 'Verified Hub' : 'Pending')}</span>
          </Badge>

          <div className="flex items-center gap-1.5">
            <Badge color={supportsBooking ? 'slate' : 'amber'}>
              {supportsBooking ? 'Bookable' : 'Walk-in Only'}
            </Badge>
            <Badge color={spot.isFree ? 'blue' : 'orange'}>
              {spot.isFree ? 'Free' : 'Paid'}
            </Badge>
          </div>
        </div>

        {/* Parking Name & Address */}
        <h3 className="mt-3 text-lg font-bold text-slate-900">{spot.name}</h3>
        <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-slate-600">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{spot.address}</span>
        </p>

        {/* Distance & Total Capacity */}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-700">
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
            <Navigation className="h-3 w-3 text-emerald-600" aria-hidden="true" />
            {spot.distanceLabel}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
            <Layers className="h-3 w-3 text-slate-600" aria-hidden="true" />
            Total Capacity: {spot.totalCapacity}
          </span>
        </div>

        {/* Available Car & Bike Spaces */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <div
            className={`rounded-xl border p-2.5 ${
              spot.availableCarSpaces > 0
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-rose-200 bg-rose-50/70'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <CarFront className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span>Car Spaces</span>
            </div>
            <p className="mt-0.5 text-base font-bold text-slate-900">
              {spot.availableCarSpaces} open
            </p>
          </div>

          <div
            className={`rounded-xl border p-2.5 ${
              spot.availableBikeSpaces > 0
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-rose-200 bg-rose-50/70'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Bike className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span>Bike Spaces</span>
            </div>
            <p className="mt-0.5 text-base font-bold text-slate-900">
              {spot.availableBikeSpaces} open
            </p>
          </div>
        </div>

        {/* Fee, Operating Hours, Freshness & Source */}
        <div className="mt-3.5 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <p className="font-semibold text-slate-800">{spot.priceLabel}</p>
          <p className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Hours: {spot.operatingHours}</span>
          </p>
          <AvailabilityFreshnessBadge
            lastUpdated={spot.lastUpdated}
            freshness={spot.freshness}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3.5">
        <Button variant="outline" size="sm" onClick={() => onSelectOnMap(spot)}>
          Show on Map
        </Button>
        <Button
          variant={supportsBooking ? 'primary' : 'secondary'}
          size="sm"
          disabled={supportsBooking && isUnavailable}
          onClick={() => onBookSpot(spot)}
        >
          {!supportsBooking ? 'View Details' : isUnavailable ? 'No Space' : 'Book Spot'}
        </Button>
      </div>
    </Card>
  );
}
