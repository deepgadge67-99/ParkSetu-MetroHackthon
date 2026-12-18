import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BookingModal from '../components/driver/BookingModal.jsx';
import SmartParkingDiscovery from '../components/map/SmartParkingDiscovery.jsx';
import Badge from '../components/ui/Badge.jsx';
import { ROLES } from '../constants/roles.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function SmartMapPage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [bookingSpot, setBookingSpot] = useState(null);

  const handleBookSpot = (spot) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/map' } } });
      return;
    }
    if (user?.role !== ROLES.DRIVER) {
      setBookingSpot(spot);
      return;
    }
    setBookingSpot(spot);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-2">
        <Badge color="emerald" dot>
          Live OpenStreetMap + Haversine Discovery
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Smart Parking Map — Nagpur
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          Discover legally approved off-street parking near your current location or search any
          Nagpur corridor. Green markers indicate open spaces, yellow indicates limited bays, and
          red indicates full lots.
        </p>
      </div>

      <SmartParkingDiscovery onBookSpot={handleBookSpot} />

      {bookingSpot && (
        <BookingModal spot={bookingSpot} onClose={() => setBookingSpot(null)} />
      )}
    </div>
  );
}
