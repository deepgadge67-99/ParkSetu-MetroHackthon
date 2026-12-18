import { LogOut, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import { ROLE_LABELS } from '../../constants/roles.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function DashboardShell({
  title,
  subtitle,
  badgeColor = 'emerald',
  icon: Icon,
  portalData,
  loading,
  error,
  children,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <Card variant="elevated" padding="md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            {Icon && (
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge color={badgeColor} dot>
                  {ROLE_LABELS[user?.role] || user?.role}
                </Badge>
                <span className="text-xs text-slate-500">{user?.email}</span>
              </div>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
            </div>
          </div>

          <Button variant="outline" size="sm" leftIcon={LogOut} onClick={handleLogout}>
            Sign Out
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>
            Signed in as <strong className="text-slate-900">{user?.fullName}</strong>
          </span>
          {loading && <span className="text-slate-400">• Verifying backend portal...</span>}
          {!loading && portalData && (
            <span className="text-emerald-700">
              • Verified by backend ({portalData.portal})
            </span>
          )}
        </div>
      </Card>

      {error && (
        <Card
          role="alert"
          variant="default"
          padding="md"
          className="border-rose-200 bg-rose-50 text-sm text-rose-800"
        >
          {error}
        </Card>
      )}

      {children}
    </div>
  );
}
