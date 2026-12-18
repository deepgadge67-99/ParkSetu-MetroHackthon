import { ArrowLeft } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <Card variant="elevated" padding="lg" className="text-center">
        <p className="text-sm font-bold tracking-wide text-emerald-600 uppercase">404 Error</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The page you are looking for doesn&apos;t exist yet or has been moved.
        </p>
        <div className="mt-6">
          <Button to="/" variant="primary" size="md" leftIcon={ArrowLeft}>
            Back to ParkSmart Nagpur
          </Button>
        </div>
      </Card>
    </div>
  );
}
