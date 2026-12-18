import { useState } from 'react';
import { Bell, Check, Clock, Edit3, Mail, Phone, User } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

const TYPE_META = {
  BOOKING_CONFIRMED: { label: 'Booking Confirmed', color: 'emerald' },
  BOOKING_CANCELLED: { label: 'Booking Cancelled', color: 'rose' },
  AVAILABILITY_CHANGE: { label: 'Availability Change', color: 'blue' },
  SESSION_REMINDER: { label: 'Session Reminder', color: 'orange' },
  PARKING_APPROVAL: { label: 'Parking Approval', color: 'emerald' },
  REPORT_STATUS_UPDATE: { label: 'Report Update', color: 'amber' },
  SYSTEM: { label: 'System', color: 'slate' },
};

export default function ProfileAndNotificationsSection({
  user,
  vehicleProfile,
  onSaveProfile,
  notifications = [],
  onMarkOneRead,
  onMarkAllRead,
  onCheckSessionReminders,
}) {
  const { t } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(vehicleProfile);

  const unreadCount = notifications.filter((n) => n.isRead === false || n.unread).length;

  const handleSave = (e) => {
    e.preventDefault();
    onSaveProfile(draft);
    setEditing(false);
  };

  return (
    <div id="profile-notifications" className="grid gap-6 lg:grid-cols-12">
      {/* User Profile */}
      <Card variant="default" padding="md" className="lg:col-span-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <User className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">User Profile</h2>
              <p className="text-xs text-slate-500">Your personal &amp; vehicle details</p>
            </div>
          </div>

          {!editing && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={Edit3}
              onClick={() => {
                setDraft(vehicleProfile);
                setEditing(true);
              }}
            >
              Edit
            </Button>
          )}
        </div>

        <div className="mt-4 space-y-3 text-sm">
          <div>
            <p className="text-xs text-slate-500">Full Name</p>
            <p className="font-semibold text-slate-900">{user?.fullName || 'Driver'}</p>
          </div>
          <div className="flex items-center gap-2 text-slate-700">
            <Mail className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <span>{user?.email}</span>
          </div>

          {editing ? (
            <form onSubmit={handleSave} className="space-y-3 border-t border-slate-100 pt-3">
              <div>
                <label htmlFor="profile-phone" className="block text-xs font-semibold text-slate-600">
                  Mobile Number
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  value={draft.phone}
                  onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="profile-vehicle" className="block text-xs font-semibold text-slate-600">
                  Default Vehicle
                </label>
                <select
                  id="profile-vehicle"
                  value={draft.defaultVehicle}
                  onChange={(e) => setDraft((p) => ({ ...p, defaultVehicle: e.target.value }))}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  <option value="Car">Car</option>
                  <option value="Bike">Bike</option>
                </select>
              </div>

              <div>
                <label htmlFor="profile-plate" className="block text-xs font-semibold text-slate-600">
                  Vehicle Number
                </label>
                <input
                  id="profile-plate"
                  type="text"
                  value={draft.plateNumber}
                  onChange={(e) => setDraft((p) => ({ ...p, plateNumber: e.target.value }))}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex gap-2">
                <Button type="submit" variant="primary" size="md" leftIcon={Check}>
                  Save Changes
                </Button>
                <Button variant="outline" size="md" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-2.5 border-t border-slate-100 pt-3">
              <div className="flex items-center gap-2 text-slate-700">
                <Phone className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>{vehicleProfile.phone || 'Not provided'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Badge color="emerald">Default: {vehicleProfile.defaultVehicle}</Badge>
                <Badge color="slate">{vehicleProfile.plateNumber}</Badge>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* PostgreSQL Notifications */}
      <Card variant="default" padding="md" className="lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <Bell className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{t('notificationsTitle')}</h2>
              <p className="text-xs text-slate-500">{t('notificationsSubtitle')}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {onCheckSessionReminders && (
              <Button variant="outline" size="sm" leftIcon={Clock} onClick={onCheckSessionReminders}>
                {t('checkSessionReminders')}
              </Button>
            )}
            {unreadCount > 0 && (
              <Button variant="primary" size="sm" onClick={onMarkAllRead}>
                {t('markAllRead')} ({unreadCount})
              </Button>
            )}
          </div>
        </div>

        <div className="mt-4 max-h-96 space-y-3 overflow-y-auto">
          {notifications.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
              {t('noNotifications')}
            </p>
          ) : (
            notifications.map((notif) => {
              const isUnread = notif.isRead === false || Boolean(notif.unread);
              const meta = TYPE_META[notif.type] || TYPE_META.SYSTEM;
              const timeLabel = notif.createdAt
                ? new Date(notif.createdAt).toLocaleString([], {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })
                : notif.time;

              return (
                <div
                  key={notif.id}
                  className={`rounded-xl border p-3.5 transition ${
                    isUnread
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-slate-200/80 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge color={meta.color}>{meta.label}</Badge>
                    <span className="text-[11px] font-medium text-slate-500">{timeLabel}</span>
                  </div>
                  <div className="mt-2 flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{notif.title}</h3>
                    {isUnread && onMarkOneRead && (
                      <button
                        type="button"
                        onClick={() => onMarkOneRead(notif.id)}
                        className="shrink-0 cursor-pointer text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">{notif.message}</p>
                </div>
              );
            })
          )}
        </div>
      </Card>
    </div>
  );
}
