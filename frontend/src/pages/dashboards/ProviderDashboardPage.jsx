import { useCallback, useEffect, useState } from 'react';
import { Building2, CheckCircle2, Plus } from 'lucide-react';
import DashboardShell from '../../components/dashboard/DashboardShell.jsx';
import ParkingLocationForm from '../../components/provider/ParkingLocationForm.jsx';
import ProviderLocationCard from '../../components/provider/ProviderLocationCard.jsx';
import ProviderOverviewCards from '../../components/provider/ProviderOverviewCards.jsx';
import ProviderReportsSection from '../../components/provider/ProviderReportsSection.jsx';
import ProviderSessionsSection from '../../components/provider/ProviderSessionsSection.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { useRealtimeAvailability } from '../../hooks/useRealtimeAvailability.js';
import {
  checkInSession,
  checkOutSession,
  fetchProviderUpcomingBookings,
} from '../../services/bookingService.js';
import {
  createProviderLocation,
  fetchProviderOverview,
  fetchProviderReports,
  fetchProviderSessions,
  submitProviderLocationForApproval,
  updateProviderLocation,
  updateProviderLocationAvailability,
  updateProviderLocationHours,
} from '../../services/providerService.js';

export default function ProviderDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [upcomingBookings, setUpcomingBookings] = useState([]);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingLocation, setEditingLocation] = useState(null);
  const [submittingForm, setSubmittingForm] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewRes, sessionsRes, upcomingRes, reportsRes] = await Promise.all([
        fetchProviderOverview(),
        fetchProviderSessions(),
        fetchProviderUpcomingBookings(),
        fetchProviderReports(),
      ]);
      setOverview(overviewRes);
      setSessions(sessionsRes);
      setUpcomingBookings(upcomingRes);
      setReports(reportsRes);
    } catch (err) {
      setError(err.message || 'Unable to load provider dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRealtimeUpdate = useCallback(() => {
    loadDashboard();
  }, [loadDashboard]);

  const { connected: realtimeConnected } = useRealtimeAvailability(handleRealtimeUpdate);

  const handleSaveLocation = async (payload) => {
    setSubmittingForm(true);
    setFeedback('');
    try {
      if (editingLocation) {
        const updated = await updateProviderLocation(editingLocation.id, payload);
        setFeedback(`Updated parking details for "${updated.name}".`);
      } else {
        const created = await createProviderLocation(payload);
        setFeedback(
          `Added "${created.name}". Status is Pending Admin Approval until verified.`
        );
      }
      setShowForm(false);
      setEditingLocation(null);
      await loadDashboard();
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleSubmitApproval = async (id) => {
    setFeedback('');
    setError('');
    try {
      const updated = await submitProviderLocationForApproval(id);
      setFeedback(`Submitted "${updated.name}" for administrator approval.`);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateAvailability = async (id, payload) => {
    setFeedback('');
    const updated = await updateProviderLocationAvailability(id, payload);
    setFeedback(`Updated live availability for "${updated.name}".`);
    await loadDashboard();
  };

  const handleUpdateHours = async (id, payload) => {
    setFeedback('');
    const updated = await updateProviderLocationHours(id, payload);
    setFeedback(`Updated operating hours for "${updated.name}".`);
    await loadDashboard();
  };

  const handleCheckInBooking = async (bookingId) => {
    setFeedback('');
    setError('');
    try {
      const session = await checkInSession({ bookingId });
      setFeedback(`Checked in ${session.vehicleNumber} (Bay ${session.bayCode}).`);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleWalkInCheckIn = async (payload) => {
    setFeedback('');
    setError('');
    try {
      const session = await checkInSession(payload);
      setFeedback(
        `Walk-in vehicle ${session.vehicleNumber} checked in at Bay ${session.bayCode}.`
      );
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCheckout = async (sessionId) => {
    setFeedback('');
    setError('');
    try {
      const completed = await checkOutSession(sessionId);
      setFeedback(
        `Checked out ${completed.vehicleNumber} • Duration: ${completed.durationMinutes} mins • Fee: ${
          completed.feeAmount === 0 ? 'Free' : `₹${completed.feeAmount}`
        }. Capacity released.`
      );
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const locations = overview?.locations || [];

  return (
    <DashboardShell
      title="Parking Provider Dashboard"
      subtitle="Register Nagpur parking lots, update live car/bike availability, manage hours, and view utilization reports."
      badgeColor="blue"
      icon={Building2}
      portalData={overview ? { portal: 'Parking Provider Console' } : null}
      loading={loading}
      error={error}
    >
      {feedback && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-900"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback('')}
            className="cursor-pointer text-xs font-semibold text-emerald-800 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Overview Metrics */}
      {realtimeConnected && (
        <div className="flex justify-end">
          <Badge color="emerald" dot>
            Real-Time Socket.IO Sync Active
          </Badge>
        </div>
      )}
      <ProviderOverviewCards metrics={overview?.metrics} />

      {/* Add / Edit Parking Location Toggle & Form */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            My Parking Locations ({locations.length})
          </h2>
          <p className="text-xs text-slate-500">
            You can only manage locations registered under your provider account.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          leftIcon={Plus}
          onClick={() => {
            setEditingLocation(null);
            setShowForm((prev) => !prev);
          }}
        >
          {showForm && !editingLocation ? 'Hide Form' : 'Add Parking Location'}
        </Button>
      </div>

      {showForm && (
        <ParkingLocationForm
          editingLocation={editingLocation}
          submitting={submittingForm}
          onSubmit={handleSaveLocation}
          onCancel={() => {
            setShowForm(false);
            setEditingLocation(null);
          }}
        />
      )}

      {/* Provider Owned Locations */}
      <div className="space-y-4">
        {locations.length === 0 && !loading ? (
          <Card variant="default" padding="lg" className="text-center">
            <p className="text-base font-semibold text-slate-900">
              No parking locations registered yet.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Click &ldquo;Add Parking Location&rdquo; to submit your first Nagpur lot for admin
              approval.
            </p>
          </Card>
        ) : (
          locations.map((location) => (
            <ProviderLocationCard
              key={location.id}
              location={location}
              onEdit={(loc) => {
                setEditingLocation(loc);
                setShowForm(true);
                window.scrollTo({ top: 180, behavior: 'smooth' });
              }}
              onSubmitForApproval={handleSubmitApproval}
              onUpdateAvailability={handleUpdateAvailability}
              onUpdateHours={handleUpdateHours}
            />
          ))
        )}
      </div>

      {/* Active Parking Sessions, Walk-In Check-In & Confirmed Bookings */}
      <ProviderSessionsSection
        locations={locations}
        upcomingBookings={upcomingBookings}
        sessions={sessions}
        onCheckInBooking={handleCheckInBooking}
        onWalkInCheckIn={handleWalkInCheckIn}
        onCheckout={handleCheckout}
      />

      {/* Parking Reports */}
      <ProviderReportsSection reports={reports} />
    </DashboardShell>
  );
}
