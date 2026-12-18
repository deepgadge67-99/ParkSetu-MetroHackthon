import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import BookingModal from '../../components/driver/BookingModal.jsx';
import BookingsAndHistorySection from '../../components/driver/BookingsAndHistorySection.jsx';
import DriverWelcomeBanner from '../../components/driver/DriverWelcomeBanner.jsx';
import ParkingFiltersBar from '../../components/driver/ParkingFiltersBar.jsx';
import ParkingSpotCard from '../../components/driver/ParkingSpotCard.jsx';
import ProfileAndNotificationsSection from '../../components/driver/ProfileAndNotificationsSection.jsx';
import QrScannerModal from '../../components/driver/QrScannerModal.jsx';
import RecentlyViewedBar from '../../components/driver/RecentlyViewedBar.jsx';
import ReportIssueSection from '../../components/driver/ReportIssueSection.jsx';
import SmartParkingDiscovery from '../../components/map/SmartParkingDiscovery.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { NAGPUR_DRIVER_SPOTS } from '../../data/driverDemoData.js';
import { useRealtimeAvailability } from '../../hooks/useRealtimeAvailability.js';
import {
  cancelBooking,
  checkInSession,
  checkOutSession,
  fetchMyBookings,
  fetchMySessions,
} from '../../services/bookingService.js';
import {
  checkSessionReminders,
  fetchMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService.js';
import { fetchNearbyParking } from '../../services/parkingService.js';
import { fetchMyReports, submitReport } from '../../services/reportService.js';

export default function DriverDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [spots, setSpots] = useState(NAGPUR_DRIVER_SPOTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [vehicleType, setVehicleType] = useState('Car');
  const [distanceFilter, setDistanceFilter] = useState('all');
  const [priceFilter, setPriceFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('available');

  const [selectedSpotId, setSelectedSpotId] = useState(NAGPUR_DRIVER_SPOTS[0].id);
  const [bookingSpot, setBookingSpot] = useState(null);
  const [qrScannerOpen, setQrScannerOpen] = useState(false);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState([
    NAGPUR_DRIVER_SPOTS[0].id,
    NAGPUR_DRIVER_SPOTS[1].id,
  ]);
  const [bookings, setBookings] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [reports, setReports] = useState([]);
  const [bookingFeedback, setBookingFeedback] = useState('');
  const [portalError, setPortalError] = useState('');
  const [busyActionId, setBusyActionId] = useState(null);

  const [vehicleProfile, setVehicleProfile] = useState({
    phone: user?.phone || '9823011101',
    defaultVehicle: 'Car',
    plateNumber: 'MH-31-AB-4821',
  });

  const loadBackendDriverData = useCallback(async () => {
    try {
      const [nearbyData, myBookings, mySessions, notifData, myReports] = await Promise.all([
        fetchNearbyParking({ radiusKm: 15 }),
        fetchMyBookings(),
        fetchMySessions(),
        fetchMyNotifications(30),
        fetchMyReports(),
      ]);

      if (nearbyData?.locations?.length) {
        const normalized = nearbyData.locations.map((loc) => ({
          ...loc,
          distanceMeters: loc.distance?.meters ?? 500,
          distanceLabel: loc.distance?.label ?? `${loc.area}, Nagpur`,
          priceLabel: loc.isFree
            ? 'Free Parking'
            : `Paid • ₹${loc.carRatePerHour}/hr (Car) • ₹${loc.bikeRatePerHour}/hr (Bike)`,
          lastUpdated: loc.freshness?.label ?? 'Just now',
          verified: loc.isLegallyApproved,
          verificationLabel: loc.isLegallyApproved ? 'Verified Hub' : 'Pending',
        }));
        setSpots(normalized);
        setSelectedSpotId((prev) =>
          normalized.some((item) => item.id === prev) ? prev : normalized[0].id
        );
        setRecentlyViewedIds(normalized.slice(0, 2).map((item) => item.id));
      }

      setBookings(myBookings);
      setSessions(mySessions);
      setNotifications(notifData.notifications || []);
      setReports(myReports);
      setPortalError('');
    } catch (err) {
      setPortalError(err.message);
    }
  }, []);

  useEffect(() => {
    loadBackendDriverData();
  }, [loadBackendDriverData]);

  const handleRealtimeSpotUpdate = useCallback((update) => {
    setSpots((prev) =>
      prev.map((spot) => {
        if (spot.id !== update.locationId) return spot;
        return {
          ...spot,
          availableCarSpaces: update.availableCarSpaces,
          availableBikeSpaces: update.availableBikeSpaces,
          lastUpdated: update.freshness?.label || 'Just now',
          availabilitySource: update.availabilitySource,
          freshness: {
            ...spot.freshness,
            ...update.freshness,
            source: update.availabilitySource,
          },
        };
      })
    );
  }, []);

  const handleRealtimeNotification = useCallback((incomingNotif) => {
    setNotifications((prev) => [incomingNotif, ...prev]);
    if (incomingNotif.type === 'REPORT_STATUS_UPDATE') {
      fetchMyReports().then(setReports).catch(() => {});
    }
  }, []);

  const { connected: realtimeConnected } = useRealtimeAvailability(
    handleRealtimeSpotUpdate,
    handleRealtimeNotification
  );

  const filteredSpots = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return spots.filter((spot) => {
      const matchesQuery =
        !query ||
        spot.name.toLowerCase().includes(query) ||
        spot.address.toLowerCase().includes(query) ||
        spot.area.toLowerCase().includes(query);

      const matchesDistance =
        distanceFilter === 'all' || (spot.distanceMeters ?? 0) <= Number(distanceFilter);

      const matchesPrice =
        priceFilter === 'all' ||
        (priceFilter === 'free' && spot.isFree) ||
        (priceFilter === 'paid' && !spot.isFree);

      const availableForVehicle =
        vehicleType === 'Car'
          ? spot.availableCarSpaces > 0
          : vehicleType === 'Bike'
            ? spot.availableBikeSpaces > 0
            : spot.availableCarSpaces + spot.availableBikeSpaces > 0;

      const matchesAvailability = availabilityFilter === 'all' || availableForVehicle;

      return matchesQuery && matchesDistance && matchesPrice && matchesAvailability;
    });
  }, [spots, searchQuery, vehicleType, distanceFilter, priceFilter, availabilityFilter]);

  const recentlyViewedSpots = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => spots.find((spot) => spot.id === id))
        .filter(Boolean),
    [recentlyViewedIds, spots]
  );

  const openSpotsCount = useMemo(
    () =>
      spots.filter((s) =>
        vehicleType === 'Car'
          ? s.availableCarSpaces > 0
          : vehicleType === 'Bike'
            ? s.availableBikeSpaces > 0
            : s.availableCarSpaces + s.availableBikeSpaces > 0
      ).length,
    [spots, vehicleType]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => n.isRead === false || n.unread).length,
    [notifications]
  );

  const recordRecentlyViewed = (spotId) => {
    setRecentlyViewedIds((prev) => [spotId, ...prev.filter((id) => id !== spotId)].slice(0, 4));
  };

  const handleSelectSpot = (spot) => {
    setSelectedSpotId(spot.id);
    recordRecentlyViewed(spot.id);
    const mapElement = document.getElementById('parking-map');
    if (mapElement) {
      mapElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleOpenBookingModal = (spot) => {
    recordRecentlyViewed(spot.id);
    setSelectedSpotId(spot.id);
    setBookingSpot(spot);
  };

  const handleBookingCreated = async (booking) => {
    setBookingFeedback(
      `Reservation confirmed (${booking.bookingCode}) at ${booking.parkingLocation?.name}.`
    );
    await loadBackendDriverData();
  };

  const handleCheckInBooking = async (bookingId) => {
    setBusyActionId(bookingId);
    setPortalError('');
    try {
      const session = await checkInSession({ bookingId });
      setBookingFeedback(
        `Checked in! Active session started at ${session.parkingLocation?.name} (Bay ${session.bayCode}).`
      );
      await loadBackendDriverData();
    } catch (err) {
      setPortalError(err.message);
    } finally {
      setBusyActionId(null);
    }
  };

  const handleCheckOutSession = async (sessionId) => {
    setBusyActionId(sessionId);
    setPortalError('');
    try {
      const completed = await checkOutSession(sessionId);
      setBookingFeedback(
        `Checked out! Duration: ${completed.durationMinutes} mins • Fee: ${
          completed.feeAmount === 0 ? 'Free' : `₹${completed.feeAmount}`
        }. Capacity released.`
      );
      await loadBackendDriverData();
    } catch (err) {
      setPortalError(err.message);
    } finally {
      setBusyActionId(null);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    setBusyActionId(bookingId);
    setPortalError('');
    try {
      const cancelled = await cancelBooking(bookingId, 'Cancelled from Driver Dashboard');
      setBookingFeedback(
        `Booking ${cancelled.bookingCode} cancelled and parking space released.`
      );
      await loadBackendDriverData();
    } catch (err) {
      setPortalError(err.message);
    } finally {
      setBusyActionId(null);
    }
  };

  const handleSubmitReport = async (payload) => {
    const created = await submitReport(payload);
    await loadBackendDriverData();
    return created;
  };

  const handleMarkOneRead = async (id) => {
    await markNotificationRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleCheckReminders = async () => {
    const res = await checkSessionReminders();
    if (res?.createdCount > 0) {
      await loadBackendDriverData();
      setBookingFeedback(`Added ${res.createdCount} active parking session reminder(s).`);
    } else {
      setBookingFeedback('All active session reminders are already up to date.');
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setVehicleType('Car');
    setDistanceFilter('all');
    setPriceFilter('all');
    setAvailabilityFilter('available');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const activeBookingsCount = bookings.filter((b) =>
    ['CONFIRMED', 'CHECKED_IN'].includes(b.status)
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {portalError && (
        <Card
          role="alert"
          variant="default"
          padding="sm"
          className="border-amber-200 bg-amber-50 text-xs font-medium text-amber-800"
        >
          {portalError}
        </Card>
      )}

      {/* 1. Welcome Section */}
      <DriverWelcomeBanner
        user={user}
        openSpotsCount={openSpotsCount}
        activeBookingsCount={activeBookingsCount}
        unreadNotificationsCount={unreadNotificationsCount}
        realtimeConnected={realtimeConnected}
        onOpenQrScanner={() => setQrScannerOpen(true)}
        onLogout={handleLogout}
      />

      {/* 2 & 3. Search Input (with Voice), Vehicle Selector & Filters */}
      <ParkingFiltersBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        vehicleType={vehicleType}
        onVehicleTypeChange={setVehicleType}
        distanceFilter={distanceFilter}
        onDistanceChange={setDistanceFilter}
        priceFilter={priceFilter}
        onPriceChange={setPriceFilter}
        availabilityFilter={availabilityFilter}
        onAvailabilityChange={setAvailabilityFilter}
        onReset={handleResetFilters}
      />

      {/* 7. Recently Viewed Locations */}
      <RecentlyViewedBar spots={recentlyViewedSpots} onSelectSpot={handleSelectSpot} />

      {/* Booking & Session Confirmation Banner */}
      {bookingFeedback && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-900"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            {bookingFeedback}
          </span>
          <button
            type="button"
            onClick={() => setBookingFeedback('')}
            className="cursor-pointer text-xs font-semibold text-emerald-800 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 5. Interactive OpenStreetMap + Leaflet Smart Parking Discovery */}
      <section id="parking-map">
        <SmartParkingDiscovery
          vehicleType={vehicleType === 'Car' ? 'CAR' : vehicleType === 'Bike' ? 'BIKE' : 'ALL'}
          onVehicleTypeChange={(next) =>
            setVehicleType(next === 'CAR' ? 'Car' : next === 'BIKE' ? 'Bike' : 'All')
          }
          onSelectSpotExternal={(spot) => recordRecentlyViewed(spot.id)}
          onBookSpot={handleOpenBookingModal}
        />
      </section>

      {/* 4 & 6. Nearby Parking Section + Available Parking Cards */}
      <section id="nearby-parking" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Nearby Parking ({filteredSpots.length})
            </h2>
            <p className="text-xs text-slate-500">
              Verified off-street parking lots across Nagpur. Participating hubs support advance
              reservations.
            </p>
          </div>
        </div>

        {filteredSpots.length === 0 ? (
          <Card variant="default" padding="lg" className="text-center">
            <p className="text-base font-semibold text-slate-900">
              No parking locations match your filters.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try increasing the distance filter or switching Space Availability to &ldquo;Show
              All&rdquo;.
            </p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={handleResetFilters}>
                Show Available Lots
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredSpots.map((spot) => (
              <ParkingSpotCard
                key={spot.id}
                spot={spot}
                vehicleType={vehicleType}
                isSelected={spot.id === selectedSpotId}
                onSelectOnMap={handleSelectSpot}
                onBookSpot={handleOpenBookingModal}
              />
            ))}
          </div>
        )}
      </section>

      {/* 8 & 9. My Bookings, Active Sessions & History */}
      <BookingsAndHistorySection
        bookings={bookings}
        sessions={sessions}
        busyActionId={busyActionId}
        onCheckInBooking={handleCheckInBooking}
        onCheckOutSession={handleCheckOutSession}
        onCancelBooking={handleCancelBooking}
      />

      {/* 10 & 11. User Profile & PostgreSQL Notifications */}
      <ProfileAndNotificationsSection
        user={user}
        vehicleProfile={vehicleProfile}
        onSaveProfile={(updated) => setVehicleProfile(updated)}
        notifications={notifications}
        onMarkOneRead={handleMarkOneRead}
        onMarkAllRead={handleMarkAllRead}
        onCheckSessionReminders={handleCheckReminders}
      />

      {/* 12. Report an Issue + Track Submitted Reports */}
      <ReportIssueSection
        spots={spots}
        reports={reports}
        onSubmitReport={handleSubmitReport}
      />

      {/* Parking Details + Reservation + Confirmation Modal */}
      {bookingSpot && (
        <BookingModal
          spot={bookingSpot}
          defaultVehicleType={
            vehicleType === 'All' ? vehicleProfile.defaultVehicle : vehicleType
          }
          defaultVehicleNumber={vehicleProfile.plateNumber}
          onClose={() => setBookingSpot(null)}
          onBookingCreated={handleBookingCreated}
        />
      )}

      {/* Driver QR Code Gate Scanner Modal */}
      {qrScannerOpen && (
        <QrScannerModal
          defaultVehicleType={
            vehicleType === 'All' ? vehicleProfile.defaultVehicle : vehicleType
          }
          defaultVehicleNumber={vehicleProfile.plateNumber}
          onClose={() => setQrScannerOpen(false)}
          onScanSuccess={async (result) => {
            setBookingFeedback(
              result.action === 'CHECK_IN'
                ? `QR Check-In verified at ${result.location?.name} (Bay ${result.session?.bayCode}).`
                : `QR Check-Out completed at ${result.location?.name} (${result.session?.durationMinutes} mins).`
            );
            await loadBackendDriverData();
          }}
        />
      )}
    </div>
  );
}
