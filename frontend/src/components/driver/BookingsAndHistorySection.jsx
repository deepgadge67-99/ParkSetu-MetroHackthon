import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  History,
  LogIn,
  LogOut,
  Ticket,
  XCircle,
} from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

const BOOKING_STATUS_COLOR = {
  CONFIRMED: 'emerald',
  CHECKED_IN: 'blue',
  COMPLETED: 'slate',
  CANCELLED: 'rose',
  EXPIRED: 'amber',
};

export default function BookingsAndHistorySection({
  bookings,
  sessions = [],
  onCheckInBooking,
  onCheckOutSession,
  onCancelBooking,
  busyActionId,
}) {
  const activeBookings = bookings.filter((b) =>
    ['CONFIRMED', 'CHECKED_IN', 'Active', 'Upcoming'].includes(b.status)
  );
  const pastBookings = bookings.filter(
    (b) => !['CONFIRMED', 'CHECKED_IN', 'Active', 'Upcoming'].includes(b.status)
  );

  const activeSessions = sessions.filter((s) => s.status === 'ACTIVE');
  const completedSessions = sessions.filter((s) => s.status !== 'ACTIVE');

  return (
    <div className="space-y-6">
      {/* Active Parking Sessions */}
      {activeSessions.length > 0 && (
        <Card variant="elevated" padding="md" className="border-emerald-200 bg-emerald-50/30">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Active Parking Session</h2>
                <p className="text-xs text-slate-600">
                  Your vehicle is currently checked in. Check out when exiting to release the bay.
                </p>
              </div>
            </div>
            <Badge color="emerald" dot>
              {activeSessions.length} Checked In
            </Badge>
          </div>

          <div className="mt-4 space-y-3">
            {activeSessions.map((session) => (
              <div
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-white p-4"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge color="emerald" dot>
                      LIVE SESSION
                    </Badge>
                    <Badge color="slate">Bay {session.bayCode}</Badge>
                    <span className="font-bold text-slate-900">{session.vehicleNumber}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {session.parkingLocation?.name}
                  </p>
                  <p className="flex items-center gap-1.5 text-slate-600">
                    <Clock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span>
                      Entry recorded:{' '}
                      {new Date(session.entryTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      &bull; {session.vehicleType}
                    </span>
                  </p>
                </div>

                {onCheckOutSession && (
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={LogOut}
                    disabled={busyActionId === session.id}
                    onClick={() => onCheckOutSession(session.id)}
                  >
                    {busyActionId === session.id ? 'Checking Out...' : 'Check Out'}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* My Bookings */}
        <section id="my-bookings" className="lg:col-span-7">
          <Card variant="default" padding="md" className="h-full">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <CalendarCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">My Bookings</h2>
                  <p className="text-xs text-slate-500">
                    Upcoming reservations — check in on arrival or cancel eligible bookings
                  </p>
                </div>
              </div>
              <Badge color="emerald">{activeBookings.length} Active</Badge>
            </div>

            <div className="mt-4 space-y-3">
              {activeBookings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                  You have no active bookings right now. Click &ldquo;Book Spot&rdquo; on any
                  participating parking location above to reserve a bay.
                </div>
              ) : (
                activeBookings.map((booking) => {
                  const code = booking.bookingCode || booking.id;
                  const spotName = booking.parkingLocation?.name || booking.spotName;
                  const address = booking.parkingLocation?.address || booking.address;
                  const canCheckIn = booking.status === 'CONFIRMED' && Boolean(onCheckInBooking);
                  const canCancel =
                    (booking.status === 'CONFIRMED' ||
                      booking.status === 'Active' ||
                      booking.status === 'Upcoming') &&
                    Boolean(onCancelBooking);

                  return (
                    <div
                      key={booking.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                            <Ticket className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                            {code}
                          </span>
                          <Badge color={BOOKING_STATUS_COLOR[booking.status] || 'emerald'}>
                            {booking.status}
                          </Badge>
                          {booking.vehicleNumber && (
                            <Badge color="slate">{booking.vehicleNumber}</Badge>
                          )}
                        </div>

                        <h3 className="text-sm font-bold text-slate-900">{spotName}</h3>
                        <p className="text-xs text-slate-600">{address}</p>
                        <p className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                          <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          <span>
                            {booking.arrivalTime
                              ? `${new Date(booking.arrivalTime).toLocaleString([], {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })} (${booking.durationMinutes} mins)`
                              : booking.timeSlot}{' '}
                            &bull; {booking.vehicleType} &bull;{' '}
                            {booking.estimatedAmount !== undefined
                              ? booking.estimatedAmount === 0
                                ? 'Free'
                                : `₹${booking.estimatedAmount}`
                              : booking.priceLabel}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {canCheckIn && (
                          <Button
                            variant="primary"
                            size="sm"
                            leftIcon={LogIn}
                            disabled={busyActionId === booking.id}
                            onClick={() => onCheckInBooking(booking.id)}
                          >
                            {busyActionId === booking.id ? 'Checking In...' : 'Check In'}
                          </Button>
                        )}
                        {canCancel && (
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={XCircle}
                            disabled={busyActionId === booking.id}
                            onClick={() => onCancelBooking(booking.id)}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </section>

        {/* Booking & Parking History */}
        <section id="parking-history" className="lg:col-span-5">
          <Card variant="default" padding="md" className="h-full">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <History className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Booking &amp; Session History</h2>
                  <p className="text-xs text-slate-500">
                    Completed sessions, cancellations, and expired passes
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {completedSessions.length === 0 && pastBookings.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
                  No completed sessions or past bookings recorded yet.
                </p>
              ) : (
                <>
                  {completedSessions.map((item) => (
                    <div
                      key={`sess-${item.id}`}
                      className="rounded-xl border border-slate-200/80 bg-white p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">
                          {item.parkingLocation?.name || item.spotName}
                        </h3>
                        <span className="text-xs font-bold text-emerald-700">
                          {item.feeAmount === 0 ? 'Free' : `₹${item.feeAmount}`}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {new Date(item.entryTime).toLocaleString([], {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                      <div className="mt-2 flex items-center gap-2 text-xs font-medium text-slate-600">
                        <span>{item.vehicleType}</span>
                        <span>&bull;</span>
                        <span>{item.durationMinutes ? `${item.durationMinutes} mins` : '—'}</span>
                        <span>&bull;</span>
                        <Badge color="emerald">{item.status}</Badge>
                      </div>
                    </div>
                  ))}

                  {pastBookings.map((item) => (
                    <div
                      key={`bk-${item.id}`}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">
                          {item.parkingLocation?.name || item.spotName}
                        </h3>
                        <Badge color={BOOKING_STATUS_COLOR[item.status] || 'slate'}>
                          {item.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.bookingCode} &bull;{' '}
                        {new Date(item.arrivalTime).toLocaleString([], {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                    </div>
                  ))}
                </>
              )}
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}
