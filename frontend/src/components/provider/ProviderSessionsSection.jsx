import { useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, History, LogIn } from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

export default function ProviderSessionsSection({
  locations = [],
  upcomingBookings = [],
  sessions = [],
  onCheckInBooking,
  onWalkInCheckIn,
  onCheckout,
}) {
  const approvedLocations = locations.filter(
    (l) => l.approvalStatus === 'APPROVED' && l.isVerified
  );
  const [walkInLocationId, setWalkInLocationId] = useState(approvedLocations[0]?.id || '');
  const [walkInVehicleType, setWalkInVehicleType] = useState('CAR');
  const [walkInVehicleNumber, setWalkInVehicleNumber] = useState('');
  const [walkInDriverName, setWalkInDriverName] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);

  const activeSessions = sessions.filter((s) => s.status === 'ACTIVE');
  const historySessions = sessions.filter((s) => s.status !== 'ACTIVE');

  const selectedLocId =
    approvedLocations.some((l) => l.id === walkInLocationId)
      ? walkInLocationId
      : approvedLocations[0]?.id || '';

  const handleWalkInSubmit = async (e) => {
    e.preventDefault();
    if (!selectedLocId || !walkInVehicleNumber.trim() || !onWalkInCheckIn) return;
    setCheckingIn(true);
    try {
      await onWalkInCheckIn({
        parkingLocationId: selectedLocId,
        vehicleType: walkInVehicleType,
        vehicleNumber: walkInVehicleNumber.trim(),
        driverName: walkInDriverName.trim() || undefined,
      });
      setWalkInVehicleNumber('');
      setWalkInDriverName('');
    } finally {
      setCheckingIn(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Walk-In Check-In + Upcoming Confirmed Bookings */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card variant="elevated" padding="md" className="lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <LogIn className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">Walk-In Vehicle Check-In</h2>
              <p className="text-xs text-slate-500">
                Record arrival entry time and automatically update bay occupancy.
              </p>
            </div>
          </div>

          {approvedLocations.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              Approve at least one parking location to record walk-in check-ins.
            </p>
          ) : (
            <form onSubmit={handleWalkInSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Location</label>
                <select
                  value={selectedLocId}
                  onChange={(e) => setWalkInLocationId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {approvedLocations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.availableCarSpaces}C / {loc.availableBikeSpaces}B open)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Vehicle Type</label>
                  <select
                    value={walkInVehicleType}
                    onChange={(e) => setWalkInVehicleType(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="CAR">Car</option>
                    <option value="BIKE">Bike</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Vehicle Number
                  </label>
                  <input
                    type="text"
                    required
                    value={walkInVehicleNumber}
                    onChange={(e) => setWalkInVehicleNumber(e.target.value)}
                    placeholder="MH-31-AB-4821"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Driver Name (Optional)
                </label>
                <input
                  type="text"
                  value={walkInDriverName}
                  onChange={(e) => setWalkInDriverName(e.target.value)}
                  placeholder="e.g., Rohan Kulkarni"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                fullWidth
                disabled={checkingIn}
                leftIcon={LogIn}
              >
                {checkingIn ? 'Checking In...' : 'Record Entry & Start Session'}
              </Button>
            </form>
          )}
        </Card>

        <Card variant="default" padding="md" className="lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <CalendarCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              <h2 className="text-lg font-bold text-slate-900">Confirmed Reservations</h2>
            </div>
            <Badge color="blue">{upcomingBookings.length} Waiting Check-In</Badge>
          </div>

          <div className="mt-4 space-y-3">
            {upcomingBookings.length === 0 ? (
              <p className="text-sm text-slate-500">
                No confirmed reservations awaiting gate check-in.
              </p>
            ) : (
              upcomingBookings.map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-slate-900">
                        {booking.bookingCode}
                      </span>
                      <Badge color="slate">{booking.vehicleNumber}</Badge>
                      <Badge color="blue">{booking.vehicleType}</Badge>
                    </div>
                    <p className="font-semibold text-slate-800">
                      {booking.driver?.fullName || 'Driver'} &bull; {booking.parkingLocation?.name}
                    </p>
                    <p className="text-slate-500">
                      Arrival:{' '}
                      {new Date(booking.arrivalTime).toLocaleString([], {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}{' '}
                      &bull; {booking.durationMinutes} mins
                    </p>
                  </div>

                  {onCheckInBooking && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={LogIn}
                      onClick={() => onCheckInBooking(booking.id)}
                    >
                      Check In
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Active Parking Sessions & Session History */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card variant="default" padding="md" className="lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              <h2 className="text-lg font-bold text-slate-900">Active Parking Sessions</h2>
            </div>
            <Badge color="emerald">{activeSessions.length} Active</Badge>
          </div>

          <div className="mt-4 space-y-3">
            {activeSessions.length === 0 ? (
              <p className="text-sm text-slate-500">No active parking sessions right now.</p>
            ) : (
              activeSessions.map((session) => (
                <div
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                >
                  <div className="space-y-0.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{session.vehicleNumber}</span>
                      <Badge color="slate">{session.vehicleType}</Badge>
                      <Badge color="blue">Bay {session.bayCode}</Badge>
                    </div>
                    <p className="font-medium text-slate-700">{session.driverName}</p>
                    <p className="text-slate-500">
                      {session.parkingLocation?.name} &bull; Entry:{' '}
                      {new Date(session.entryTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={CheckCircle2}
                    onClick={() => onCheckout(session.id)}
                  >
                    Check Out
                  </Button>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card variant="default" padding="md" className="lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-slate-600" aria-hidden="true" />
              <h2 className="text-lg font-bold text-slate-900">Session History</h2>
            </div>
            <Badge color="slate">{historySessions.length} Records</Badge>
          </div>

          <div className="mt-4 space-y-3">
            {historySessions.length === 0 ? (
              <p className="text-sm text-slate-500">No completed sessions recorded yet.</p>
            ) : (
              historySessions.map((session) => (
                <div
                  key={session.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      {session.vehicleNumber} ({session.vehicleType})
                    </p>
                    <p className="text-slate-600">
                      {session.driverName} &bull; {session.parkingLocation?.name}
                    </p>
                    <p className="text-slate-400">
                      {session.durationMinutes ? `${session.durationMinutes} mins` : 'Completed'}
                      {session.exitTime
                        ? ` • Out ${new Date(session.exitTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}`
                        : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-700">
                      {session.feeAmount ? `₹${session.feeAmount}` : 'Free'}
                    </p>
                    <p className="text-slate-400">{session.status}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
