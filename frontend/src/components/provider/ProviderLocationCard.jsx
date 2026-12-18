import { useState } from 'react';
import { Clock, Copy, Download, Edit3, MapPin, QrCode, RefreshCw, Send } from 'lucide-react';
import { fetchLocationQr, rotateLocationQr } from '../../services/qrService.js';
import AvailabilityFreshnessBadge from '../common/AvailabilityFreshnessBadge.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

const STATUS_BADGE = {
  APPROVED: { color: 'emerald', label: 'Approved' },
  PENDING: { color: 'amber', label: 'Pending Admin Approval' },
  REJECTED: { color: 'rose', label: 'Needs Revision' },
};

export default function ProviderLocationCard({
  location,
  onEdit,
  onSubmitForApproval,
  onUpdateAvailability,
  onUpdateHours,
}) {
  const [availCar, setAvailCar] = useState(String(location.availableCarSpaces));
  const [availBike, setAvailBike] = useState(String(location.availableBikeSpaces));
  const [openTime, setOpenTime] = useState(location.openingTime || '07:00');
  const [closeTime, setCloseTime] = useState(location.closingTime || '23:00');
  const [localError, setLocalError] = useState('');
  const [busy, setBusy] = useState(false);

  const [qrData, setQrData] = useState(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrLoading, setQrLoading] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  const badge = STATUS_BADGE[location.approvalStatus] || STATUS_BADGE.PENDING;

  const handleToggleQr = async () => {
    if (qrOpen) {
      setQrOpen(false);
      return;
    }
    setLocalError('');
    setQrLoading(true);
    try {
      const data = await fetchLocationQr(location.id);
      setQrData(data);
      setQrOpen(true);
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setQrLoading(false);
    }
  };

  const handleRotateQr = async () => {
    setLocalError('');
    setQrLoading(true);
    try {
      const data = await rotateLocationQr(location.id);
      setQrData(data);
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setQrLoading(false);
    }
  };

  const handleCopyToken = async () => {
    if (!qrData?.qrToken) return;
    await navigator.clipboard?.writeText(qrData.qrToken);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const handleSaveAvailability = async (e) => {
    e.preventDefault();
    const car = Number(availCar);
    const bike = Number(availBike);

    if (!Number.isInteger(car) || car < 0 || car > location.carCapacity) {
      setLocalError(`Car spaces must be between 0 and ${location.carCapacity}.`);
      return;
    }
    if (!Number.isInteger(bike) || bike < 0 || bike > location.bikeCapacity) {
      setLocalError(`Bike spaces must be between 0 and ${location.bikeCapacity}.`);
      return;
    }

    setLocalError('');
    setBusy(true);
    try {
      await onUpdateAvailability(location.id, {
        availableCarSpaces: car,
        availableBikeSpaces: bike,
      });
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveHours = async (e) => {
    e.preventDefault();
    if (openTime >= closeTime) {
      setLocalError('Closing time must be later than opening time.');
      return;
    }
    setLocalError('');
    setBusy(true);
    try {
      await onUpdateHours(location.id, { openingTime: openTime, closingTime: closeTime });
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card variant="default" padding="md" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge color={badge.color} dot>
              {badge.label}
            </Badge>
            <Badge color={location.isFree ? 'blue' : 'slate'}>
              {location.isFree ? 'Free' : `₹${location.carRatePerHour}/hr Car`}
            </Badge>
            <Badge color="slate">{location.parkingType.replace(/_/g, ' ')}</Badge>
          </div>
          <h3 className="mt-2 text-lg font-bold text-slate-900">{location.name}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
            <MapPin className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            <span>{location.address}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {location.approvalStatus === 'APPROVED' && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={QrCode}
              disabled={qrLoading}
              onClick={handleToggleQr}
            >
              {qrOpen ? 'Hide QR Code' : qrLoading ? 'Loading QR...' : 'Location QR'}
            </Button>
          )}
          <Button variant="outline" size="sm" leftIcon={Edit3} onClick={() => onEdit(location)}>
            Edit Details
          </Button>
          {location.approvalStatus !== 'APPROVED' && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={Send}
              onClick={() => onSubmitForApproval(location.id)}
            >
              Submit for Approval
            </Button>
          )}
        </div>
      </div>

      {localError && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {localError}
        </p>
      )}

      <AvailabilityFreshnessBadge
        lastUpdated={
          location.lastAvailabilityAt
            ? new Date(location.lastAvailabilityAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Recently'
        }
        freshness={{
          tier: 'fresh',
          label: location.lastAvailabilityAt
            ? new Date(location.lastAvailabilityAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Recently',
          source: location.availabilitySource || 'PROVIDER_MANUAL',
        }}
      />

      {qrOpen && qrData && (
        <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <img
            src={qrData.qrDataUrl}
            alt={`Gate QR code for ${location.name}`}
            className="h-36 w-36 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs"
          />
          <div className="flex-1 space-y-2 text-xs">
            <p className="font-bold text-slate-900">
              Signed Gate QR Code — {location.name}
            </p>
            <p className="text-slate-600">
              Display this QR at your entry/exit gate. Drivers scan it to check in or check out,
              automatically updating PostgreSQL occupancy and connected maps.
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={qrData.qrDataUrl}
                download={`${location.slug || 'parksmart'}-gate-qr.png`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download PNG
              </a>
              <Button variant="outline" size="sm" leftIcon={Copy} onClick={handleCopyToken}>
                {copiedToken ? 'Token Copied!' : 'Copy Signed Token'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={RefreshCw}
                disabled={qrLoading}
                onClick={handleRotateQr}
              >
                Rotate QR Token
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-4 border-t border-slate-100 pt-4 md:grid-cols-2">
        {/* Live Availability Update */}
        <form onSubmit={handleSaveAvailability} className="space-y-2.5 rounded-xl bg-slate-50 p-3.5">
          <p className="text-xs font-bold text-slate-800 uppercase">
            Manual Availability Update (Max {location.totalCapacity})
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600">
                Cars (Max {location.carCapacity})
              </label>
              <input
                type="number"
                min="0"
                max={location.carCapacity}
                value={availCar}
                onChange={(e) => setAvailCar(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600">
                Bikes (Max {location.bikeCapacity})
              </label>
              <input
                type="number"
                min="0"
                max={location.bikeCapacity}
                value={availBike}
                onChange={(e) => setAvailBike(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>
          <Button type="submit" variant="secondary" size="sm" disabled={busy}>
            Save Availability
          </Button>
        </form>

        {/* Operating Hours Manager */}
        <form onSubmit={handleSaveHours} className="space-y-2.5 rounded-xl bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase">
            <Clock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            Operating Hours ({location.operatingHours})
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600">Opening Time</label>
              <input
                type="time"
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600">Closing Time</label>
              <input
                type="time"
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>
          <Button type="submit" variant="outline" size="sm" disabled={busy}>
            Update Hours
          </Button>
        </form>
      </div>

      {location.parkingRules && (
        <p className="text-xs text-slate-600">
          <strong>Rules:</strong> {location.parkingRules}
        </p>
      )}
    </Card>
  );
}
