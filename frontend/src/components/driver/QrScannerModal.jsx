import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bike,
  Camera,
  CameraOff,
  CarFront,
  CheckCircle2,
  QrCode,
  X,
} from 'lucide-react';
import { scanLocationQr } from '../../services/qrService.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

export default function QrScannerModal({
  defaultVehicleType = 'CAR',
  defaultVehicleNumber = 'MH-31-AB-4821',
  onClose,
  onScanSuccess,
}) {
  const [qrToken, setQrToken] = useState('');
  const [action, setAction] = useState('CHECK_IN');
  const [vehicleType, setVehicleType] = useState(
    defaultVehicleType === 'BIKE' || defaultVehicleType === 'Bike' ? 'BIKE' : 'CAR'
  );
  const [vehicleNumber, setVehicleNumber] = useState(defaultVehicleNumber);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNotice, setCameraNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [scanResult, setScanResult] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const detectorIntervalRef = useRef(null);

  const stopCamera = () => {
    if (detectorIntervalRef.current) {
      clearInterval(detectorIntervalRef.current);
      detectorIntervalRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCameraScanner = async () => {
    setError('');
    setCameraNotice('');

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraNotice(
        'Camera access is unavailable in this browser. Paste the signed QR token below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      if ('BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        detectorIntervalRef.current = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              setQrToken(codes[0].rawValue);
              stopCamera();
              setCameraNotice('QR code detected from camera! Verify details and submit.');
            }
          } catch {
            // Ignore transient frame decode errors
          }
        }, 500);
      } else {
        setCameraNotice(
          'Camera preview is active, but native QR decoding requires Chrome/Edge BarcodeDetector. You can still paste the signed QR token below.'
        );
      }
    } catch {
      setCameraNotice(
        'Camera permission was declined or no camera was found. Paste the signed QR token below.'
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedToken = qrToken.trim();
    const trimmedPlate = vehicleNumber.trim().toUpperCase().replace(/\s+/g, '-');

    if (!trimmedToken) {
      setError('Scan a QR code or paste the signed location QR token.');
      return;
    }
    if (!/^[A-Z0-9-]{4,16}$/.test(trimmedPlate)) {
      setError('Enter a valid vehicle number (e.g., MH-31-AB-4821).');
      return;
    }

    setSubmitting(true);
    try {
      const result = await scanLocationQr({
        qrToken: trimmedToken,
        action,
        vehicleType: action === 'CHECK_IN' ? vehicleType : undefined,
        vehicleNumber: trimmedPlate,
      });
      setScanResult(result);
      if (onScanSuccess) {
        onScanSuccess(result);
      }
    } catch (err) {
      setError(err.message || 'QR verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
    >
      <Card variant="elevated" padding="md" className="max-h-[92vh] w-full max-w-lg overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <QrCode className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="qr-scanner-title" className="text-lg font-bold text-slate-900">
                QR Parking Gate Scanner
              </h2>
              <p className="text-xs text-slate-500">
                Scan a verified location QR code to check in or check out.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close QR scanner"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {scanResult ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
              <div className="flex items-center gap-2 font-bold text-emerald-800">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <span>
                  {scanResult.action === 'CHECK_IN'
                    ? 'QR Check-In Verified'
                    : 'QR Check-Out Completed'}
                </span>
              </div>
              <p className="mt-2 text-xs text-emerald-900">
                Location: <strong>{scanResult.location?.name}</strong> &bull; Bay{' '}
                <strong>{scanResult.session?.bayCode}</strong> &bull; Vehicle{' '}
                <strong>{scanResult.session?.vehicleNumber}</strong>
              </p>
              {scanResult.action === 'CHECK_OUT' && (
                <p className="mt-1 text-xs font-semibold text-emerald-800">
                  Duration: {scanResult.session?.durationMinutes} mins &bull; Fee:{' '}
                  {scanResult.session?.feeAmount === 0
                    ? 'Free'
                    : `₹${scanResult.session?.feeAmount}`}
                </p>
              )}
              <p className="mt-2 text-[11px] text-emerald-700">
                Updated live availability: {scanResult.location?.availableCarSpaces} Cars /{' '}
                {scanResult.location?.availableBikeSpaces} Bikes open.
              </p>
            </div>

            <Button
              variant="primary"
              size="md"
              fullWidth
              onClick={() => {
                stopCamera();
                onClose();
              }}
            >
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {/* Camera Preview Controls */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge color={cameraActive ? 'emerald' : 'slate'} dot>
                  {cameraActive ? 'Camera Active' : 'Camera Standby'}
                </Badge>
                {cameraActive ? (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={CameraOff}
                    onClick={stopCamera}
                  >
                    Stop Camera
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={Camera}
                    onClick={startCameraScanner}
                  >
                    Scan with Camera
                  </Button>
                )}
              </div>

              {cameraActive && (
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  className="mt-3 h-44 w-full rounded-lg bg-slate-900 object-cover"
                />
              )}

              {cameraNotice && (
                <p className="mt-2 text-xs text-slate-600">{cameraNotice}</p>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Scan Action */}
            <div>
              <span className="block text-xs font-semibold text-slate-700">Gate Action</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAction('CHECK_IN')}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    action === 'CHECK_IN'
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  Check In (Entry)
                </button>
                <button
                  type="button"
                  onClick={() => setAction('CHECK_OUT')}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    action === 'CHECK_OUT'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  Check Out (Exit)
                </button>
              </div>
            </div>

            {action === 'CHECK_IN' && (
              <div>
                <span className="block text-xs font-semibold text-slate-700">Vehicle Type</span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVehicleType('CAR')}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                      vehicleType === 'CAR'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    <CarFront className="h-4 w-4" aria-hidden="true" />
                    Car
                  </button>
                  <button
                    type="button"
                    onClick={() => setVehicleType('BIKE')}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                      vehicleType === 'BIKE'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    <Bike className="h-4 w-4" aria-hidden="true" />
                    Bike
                  </button>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="qr-plate" className="block text-xs font-semibold text-slate-700">
                Vehicle Number
              </label>
              <input
                id="qr-plate"
                type="text"
                required
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="MH-31-AB-4821"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm uppercase focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="qr-token-input" className="block text-xs font-semibold text-slate-700">
                Signed QR Token
              </label>
              <textarea
                id="qr-token-input"
                rows={2}
                required
                value={qrToken}
                onChange={(e) => setQrToken(e.target.value)}
                placeholder="Scanned or pasted ParkSmart signed QR token..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              fullWidth
              disabled={submitting}
              leftIcon={QrCode}
            >
              {submitting
                ? 'Validating QR Token...'
                : action === 'CHECK_IN'
                  ? 'Validate QR & Check In'
                  : 'Validate QR & Check Out'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
