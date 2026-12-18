import { Bell, CalendarCheck, LogOut, MapPin, Navigation, QrCode } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

const QUICK_JUMP_LINKS = [
  { label: 'Nearby Parking', href: '#nearby-parking' },
  { label: 'Map', href: '#parking-map' },
  { label: 'My Bookings', href: '#my-bookings' },
  { label: 'History', href: '#parking-history' },
  { label: 'Profile & Alerts', href: '#profile-notifications' },
  { label: 'Report Issue', href: '#report-issue' },
];

export default function DriverWelcomeBanner({
  user,
  openSpotsCount,
  activeBookingsCount,
  unreadNotificationsCount,
  realtimeConnected = false,
  onOpenQrScanner,
  onLogout,
}) {
  const { t } = useLanguage();
  const firstName = user?.fullName?.split(' ')[0] || 'Driver';

  return (
    <Card
      variant="elevated"
      padding="md"
      className="border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50/60"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge color="emerald" dot>
              Driver Mode
            </Badge>
            {realtimeConnected && (
              <Badge color="blue" dot>
                Real-Time Sync Active
              </Badge>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Sitabuldi • Nagpur
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {t('welcomeBack')}, {firstName}
          </h1>
          <p className="max-w-2xl text-sm text-slate-700 sm:text-base">
            {t('driverSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenQrScanner && (
            <Button variant="primary" size="md" leftIcon={QrCode} onClick={onOpenQrScanner}>
              {t('scanQrGate')}
            </Button>
          )}
          <Button variant="outline" size="md" leftIcon={LogOut} onClick={onLogout}>
            {t('navLogout')}
          </Button>
        </div>
      </div>

      {/* Quick Summary Pills */}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Navigation className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-slate-500">Available Lots Nearby</p>
            <p className="text-lg font-bold text-slate-900">{openSpotsCount} locations</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <CalendarCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-slate-500">My Active Bookings</p>
            <p className="text-lg font-bold text-slate-900">{activeBookingsCount} passes</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-slate-500">Unread Alerts</p>
            <p className="text-lg font-bold text-slate-900">{unreadNotificationsCount} new</p>
          </div>
        </div>
      </div>

      {/* Simple Section Navigation */}
      <nav
        aria-label="Driver dashboard sections"
        className="mt-4 flex flex-wrap gap-2 border-t border-slate-200/70 pt-4"
      >
        {QUICK_JUMP_LINKS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-emerald-50 hover:text-emerald-700 hover:ring-emerald-300"
          >
            {item.label}
          </a>
        ))}
      </nav>
    </Card>
  );
}
