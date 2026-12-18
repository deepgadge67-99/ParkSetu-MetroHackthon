import { useEffect, useState } from 'react';
import { AlertCircle, Save, X } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

const PARKING_TYPE_OPTIONS = [
  { value: 'OPEN_LOT', label: 'Open Lot' },
  { value: 'COVERED_LOT', label: 'Covered Lot' },
  { value: 'MULTI_LEVEL', label: 'Multi-Level Deck' },
  { value: 'BASEMENT', label: 'Basement Parking' },
  { value: 'SIDE_STREET_BAY', label: 'Side-Street Corner Bay' },
  { value: 'METRO_PARK_AND_RIDE', label: 'Metro Park & Ride' },
];

const DEFAULT_FORM = {
  name: '',
  address: '',
  latitude: '21.1458',
  longitude: '79.0882',
  parkingType: 'COVERED_LOT',
  carCapacity: '20',
  bikeCapacity: '30',
  openingTime: '07:00',
  closingTime: '23:00',
  supportsBooking: true,
  isFree: false,
  pricePerHour: '20',
  parkingRules: '',
};

export default function ParkingLocationForm({
  editingLocation,
  onSubmit,
  onCancel,
  submitting,
}) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (editingLocation) {
      setForm({
        name: editingLocation.name || '',
        address: editingLocation.address || '',
        latitude: String(editingLocation.latitude ?? '21.1458'),
        longitude: String(editingLocation.longitude ?? '79.0882'),
        parkingType: editingLocation.parkingType || 'OPEN_LOT',
        carCapacity: String(editingLocation.carCapacity ?? 0),
        bikeCapacity: String(editingLocation.bikeCapacity ?? 0),
        openingTime: editingLocation.openingTime || '07:00',
        closingTime: editingLocation.closingTime || '23:00',
        supportsBooking: editingLocation.supportsBooking ?? true,
        isFree: Boolean(editingLocation.isFree),
        pricePerHour: String(editingLocation.carRatePerHour ?? 0),
        parkingRules: editingLocation.parkingRules || '',
      });
    } else {
      setForm(DEFAULT_FORM);
    }
    setFieldErrors({});
    setFormError('');
  }, [editingLocation]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    setFormError('');
  };

  const validate = () => {
    const errors = {};
    if (form.name.trim().length < 3) errors.name = 'Parking name must be at least 3 characters.';
    if (form.address.trim().length < 6) errors.address = 'Enter the full parking address.';

    const lat = Number(form.latitude);
    const lng = Number(form.longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) errors.latitude = 'Invalid latitude.';
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) errors.longitude = 'Invalid longitude.';

    const carCap = Number(form.carCapacity);
    const bikeCap = Number(form.bikeCapacity);
    if (!Number.isInteger(carCap) || carCap < 0) errors.carCapacity = 'Enter a whole number.';
    if (!Number.isInteger(bikeCap) || bikeCap < 0) errors.bikeCapacity = 'Enter a whole number.';
    if (carCap + bikeCap < 1) errors.carCapacity = 'Combined capacity must be at least 1.';

    if (!form.openingTime) errors.openingTime = 'Opening time is required.';
    if (!form.closingTime) errors.closingTime = 'Closing time is required.';
    if (form.openingTime && form.closingTime && form.openingTime >= form.closingTime) {
      errors.closingTime = 'Closing time must be later than opening time.';
    }

    if (!form.isFree) {
      const price = Number(form.pricePerHour);
      if (!Number.isFinite(price) || price < 1) {
        errors.pricePerHour = 'Enter hourly rate (₹1 or higher) for paid parking.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      await onSubmit({
        name: form.name.trim(),
        address: form.address.trim(),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        parkingType: form.parkingType,
        carCapacity: Number(form.carCapacity),
        bikeCapacity: Number(form.bikeCapacity),
        openingTime: form.openingTime,
        closingTime: form.closingTime,
        supportsBooking: form.supportsBooking,
        isFree: form.isFree,
        pricePerHour: form.isFree ? 0 : Number(form.pricePerHour),
        parkingRules: form.parkingRules.trim(),
      });
    } catch (err) {
      if (err.details) {
        setFieldErrors((prev) => ({ ...prev, ...err.details }));
      }
      setFormError(err.message || 'Unable to save parking location.');
    }
  };

  return (
    <Card variant="elevated" padding="md">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {editingLocation ? `Edit: ${editingLocation.name}` : 'Register New Parking Location'}
          </h2>
          <p className="text-xs text-slate-500">
            New locations stay Pending until verified and approved by an administrator.
          </p>
        </div>

        {onCancel && (
          <Button variant="ghost" size="sm" leftIcon={X} onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>

      {formError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="loc-name" className="block text-xs font-semibold text-slate-700">
            Parking Name
          </label>
          <input
            id="loc-name"
            name="name"
            type="text"
            value={form.name}
            onChange={handleChange}
            placeholder="e.g., Sitabuldi Modi Lane Annex"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          {fieldErrors.name && <p className="mt-1 text-xs text-rose-600">{fieldErrors.name}</p>}
        </div>

        <div>
          <label htmlFor="loc-type" className="block text-xs font-semibold text-slate-700">
            Parking Type
          </label>
          <select
            id="loc-type"
            name="parkingType"
            value={form.parkingType}
            onChange={handleChange}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          >
            {PARKING_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="loc-address" className="block text-xs font-semibold text-slate-700">
            Address
          </label>
          <input
            id="loc-address"
            name="address"
            type="text"
            value={form.address}
            onChange={handleChange}
            placeholder="Street, Area, Nagpur PIN"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          {fieldErrors.address && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.address}</p>
          )}
        </div>

        <div>
          <label htmlFor="loc-lat" className="block text-xs font-semibold text-slate-700">
            Latitude
          </label>
          <input
            id="loc-lat"
            name="latitude"
            type="number"
            step="any"
            value={form.latitude}
            onChange={handleChange}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          {fieldErrors.latitude && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.latitude}</p>
          )}
        </div>

        <div>
          <label htmlFor="loc-lng" className="block text-xs font-semibold text-slate-700">
            Longitude
          </label>
          <input
            id="loc-lng"
            name="longitude"
            type="number"
            step="any"
            value={form.longitude}
            onChange={handleChange}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          {fieldErrors.longitude && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.longitude}</p>
          )}
        </div>

        <div>
          <label htmlFor="loc-car-cap" className="block text-xs font-semibold text-slate-700">
            Car Capacity
          </label>
          <input
            id="loc-car-cap"
            name="carCapacity"
            type="number"
            min="0"
            value={form.carCapacity}
            onChange={handleChange}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          {fieldErrors.carCapacity && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.carCapacity}</p>
          )}
        </div>

        <div>
          <label htmlFor="loc-bike-cap" className="block text-xs font-semibold text-slate-700">
            Bike Capacity
          </label>
          <input
            id="loc-bike-cap"
            name="bikeCapacity"
            type="number"
            min="0"
            value={form.bikeCapacity}
            onChange={handleChange}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          {fieldErrors.bikeCapacity && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.bikeCapacity}</p>
          )}
        </div>

        <div>
          <label htmlFor="loc-open" className="block text-xs font-semibold text-slate-700">
            Opening Time
          </label>
          <input
            id="loc-open"
            name="openingTime"
            type="time"
            value={form.openingTime}
            onChange={handleChange}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          {fieldErrors.openingTime && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.openingTime}</p>
          )}
        </div>

        <div>
          <label htmlFor="loc-close" className="block text-xs font-semibold text-slate-700">
            Closing Time
          </label>
          <input
            id="loc-close"
            name="closingTime"
            type="time"
            value={form.closingTime}
            onChange={handleChange}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          {fieldErrors.closingTime && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.closingTime}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-4">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              name="isFree"
              checked={form.isFree}
              onChange={handleChange}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>Free Parking</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              name="supportsBooking"
              checked={form.supportsBooking}
              onChange={handleChange}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>Accept Advance Reservations</span>
          </label>
        </div>

        <div>
          <label htmlFor="loc-price" className="block text-xs font-semibold text-slate-700">
            Price per Hour (₹)
          </label>
          <input
            id="loc-price"
            name="pricePerHour"
            type="number"
            min="0"
            disabled={form.isFree}
            value={form.isFree ? '0' : form.pricePerHour}
            onChange={handleChange}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400 focus:border-emerald-500 focus:outline-none"
          />
          {fieldErrors.pricePerHour && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.pricePerHour}</p>
          )}
        </div>

        <div className="md:col-span-2">
          <label htmlFor="loc-rules" className="block text-xs font-semibold text-slate-700">
            Parking Rules
          </label>
          <textarea
            id="loc-rules"
            name="parkingRules"
            rows={2}
            value={form.parkingRules}
            onChange={handleChange}
            placeholder="e.g., No overnight heavy vehicles. Helmet lock available."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-3 md:col-span-2">
          <Button type="submit" variant="primary" size="md" leftIcon={Save} disabled={submitting}>
            {submitting
              ? 'Saving...'
              : editingLocation
                ? 'Save Parking Details'
                : 'Add Parking Location'}
          </Button>
          {onCancel && (
            <Button variant="outline" size="md" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}
