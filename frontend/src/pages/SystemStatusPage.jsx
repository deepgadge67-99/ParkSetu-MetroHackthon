import { RefreshCw } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import { useAppContext } from '../context/AppContext.jsx';
import { useHealthCheck } from '../hooks/useHealthCheck.js';

export default function SystemStatusPage() {
  const { apiBaseUrl } = useAppContext();
  const { health, loading, error, refresh } = useHealthCheck();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            System Health Status
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Live response from the Express{' '}
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs text-slate-800">
              {apiBaseUrl}/health
            </code>{' '}
            endpoint.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          onClick={refresh}
          disabled={loading}
          leftIcon={RefreshCw}
        >
          {loading ? 'Refreshing...' : 'Refresh Status'}
        </Button>
      </div>

      {error ? (
        <Card
          role="alert"
          variant="default"
          padding="md"
          className="mt-6 border-rose-200 bg-rose-50 text-rose-900"
        >
          <p className="font-semibold">Backend Connection Failed</p>
          <p className="mt-1 text-sm text-rose-700">
            {error} — Ensure the Express backend server is running on port 5000.
          </p>
        </Card>
      ) : (
        <Card variant="elevated" padding="md" className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700">Overall System Status</span>
            <StatusBadge
              label={loading ? 'Loading' : health?.status?.toUpperCase() || 'UNKNOWN'}
              variant={
                loading ? 'neutral' : health?.status === 'ok' ? 'success' : 'warning'
              }
            />
          </div>

          <dl className="grid gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Service</dt>
              <dd className="mt-1 font-semibold text-slate-900">{health?.service ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Environment</dt>
              <dd className="mt-1 font-semibold text-slate-900">{health?.environment ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Database</dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {health?.database
                  ? `${health.database.provider} (${health.database.status})`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Uptime</dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {typeof health?.uptimeSeconds === 'number' ? `${health.uptimeSeconds}s` : '—'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Timestamp</dt>
              <dd className="mt-1 font-mono text-xs text-slate-600">{health?.timestamp ?? '—'}</dd>
            </div>
          </dl>
        </Card>
      )}
    </div>
  );
}
