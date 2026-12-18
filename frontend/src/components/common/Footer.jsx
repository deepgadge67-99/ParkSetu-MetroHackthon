import { Link } from 'react-router-dom';
import { Activity, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';

const QUICK_LINKS = [
  { label: 'Search Parking', href: '/#search' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Key Features', href: '/#features' },
  { label: 'Platform Benefits', href: '/#benefits' },
  { label: 'Impact Statistics', href: '/#statistics' },
  { label: 'About ParkSmart', href: '/#about' },
];

const NAGPUR_ZONES = [
  'Sitabuldi Main & Variety Square',
  'Dharampeth & Shankar Nagar',
  'Sadar & Residency Road',
  'Civil Lines & Zero Mile',
  'Wardha Road & MIHAN Corridor',
  'Itwari & Central Avenue',
];

export default function Footer() {
  const { appName } = useAppContext();

  return (
    <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4 lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-bold tracking-tight">{appName}</span>
            </Link>
            <p className="text-sm font-medium text-emerald-400">
              &ldquo;Don&apos;t Park on the Main Road. Discover Parking Around the Corner.&rdquo;
            </p>
            <p className="text-sm leading-relaxed text-slate-400">
              A smart-city parking discovery and bay management platform engineered for Nagpur&apos;s
              busiest commercial districts and transit corridors.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase">Platform</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-slate-400 transition-colors hover:text-emerald-400"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase">
              Nagpur Coverage
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              {NAGPUR_ZONES.map((zone) => (
                <li key={zone} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                  <span>{zone}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase">
              System &amp; Contact
            </h3>
            <div className="space-y-3 text-sm text-slate-400">
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>support@parksmartnagpur.in</span>
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Smart Mobility Initiative • Nagpur</span>
              </p>
              <Link
                to="/status"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-emerald-500/40 hover:text-emerald-300"
              >
                <Activity className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                View API &amp; Database Status
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800/90 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {appName}. All rights reserved.</p>
          <p>Built for Nagpur&apos;s Orange City Smart Mobility Ecosystem.</p>
        </div>
      </div>
    </footer>
  );
}
