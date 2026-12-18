import { ShieldAlert } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import { getDashboardPathByRole, ROLE_LABELS } from '../constants/roles.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function UnauthorizedPage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <Card variant="elevated" padding="lg" className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-4 text-xs font-bold tracking-widest text-rose-600 uppercase">
          403 Forbidden
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Access Restricted</h1>
        <p className="mt-2 text-sm text-slate-600">
          {isAuthenticated
            ? `Your account role (${ROLE_LABELS[user.role] || user.role}) does not have permission to view this dashboard.`
            : 'You do not have permission to view this resource.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {isAuthenticated ? (
            <Button to={getDashboardPathByRole(user.role)} variant="primary" size="md">
              Go to My Dashboard
            </Button>
          ) : (
            <Button to="/login" variant="primary" size="md">
              Sign In
            </Button>
          )}
          <Button to="/" variant="outline" size="md">
            Return Home
          </Button>
        </div>
      </Card>
    </div>
  );
}
