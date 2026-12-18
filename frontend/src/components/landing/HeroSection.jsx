import {
  ArrowRight,
  Bike,
  CarFront,
  CheckCircle2,
  Compass,
  MapPin,
  Navigation,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-slate-200/80 bg-white bg-grid-pattern">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-emerald-200/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-orange-200/25 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
        <div className="space-y-7 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge color="emerald" dot>
              Nagpur Smart Mobility Platform
            </Badge>
            <Badge color="orange">Orange City Traffic Relief</Badge>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.1]">
              ParkSmart{' '}
              <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                Nagpur
              </span>
            </h1>

            <p className="text-lg font-semibold leading-snug text-slate-800 sm:text-xl">
              &ldquo;Don&apos;t Park on the Main Road. Discover Parking Around the Corner.&rdquo;
            </p>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Find verified off-street parking bays, corner lots, and metro park-and-ride hubs
              across Sitabuldi, Dharampeth, Sadar, and Civil Lines in seconds—keeping Nagpur&apos;s
              main roads clear and your commute effortless.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5">
            <Button to="/map" variant="primary" size="lg" rightIcon={ArrowRight}>
              Open Live Smart Map
            </Button>
            <Button href="#how-it-works" variant="outline" size="lg" leftIcon={Compass}>
              How It Works
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-slate-200/80 pt-6">
            <div>
              <p className="font-display text-2xl font-bold text-slate-900">24+</p>
              <p className="text-xs font-medium text-slate-500 sm:text-sm">Nagpur Zones</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-slate-900">1,850+</p>
              <p className="text-xs font-medium text-slate-500 sm:text-sm">Smart Corner Bays</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-emerald-600">&lt; 2 min</p>
              <p className="text-xs font-medium text-slate-500 sm:text-sm">Walk to Main Rd</p>
            </div>
          </div>
        </div>

        {/* Custom Smart-City Corner Parking Illustration */}
        <div className="lg:col-span-6">
          <div className="relative mx-auto max-w-xl">
            <Card variant="elevated" padding="md" className="relative overflow-hidden border-slate-200">
              {/* Top window chrome */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Navigation className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Live Corner Radar</p>
                    <p className="text-[11px] text-slate-500">Sitabuldi • Variety Square</p>
                  </div>
                </div>
                <Badge color="emerald" dot>
                  89 Bays Open
                </Badge>
              </div>

              {/* Stylized SVG City Corridor & Corner Turn Illustration */}
              <div className="relative mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-900 p-4 text-white">
                <svg
                  viewBox="0 0 420 210"
                  className="h-48 w-full sm:h-52"
                  role="img"
                  aria-label="Diagram showing parking redirected from a busy main road to an organized corner parking bay"
                >
                  {/* City blocks */}
                  <rect x="14" y="14" width="136" height="96" rx="10" fill="#1e293b" />
                  <rect x="184" y="14" width="122" height="96" rx="10" fill="#1e293b" />
                  <rect x="336" y="14" width="70" height="96" rx="10" fill="#1e293b" />

                  {/* Main Road (bottom corridor) */}
                  <rect x="0" y="132" width="420" height="48" fill="#334155" />
                  <line
                    x1="12"
                    y1="156"
                    x2="408"
                    y2="156"
                    stroke="#94a3b8"
                    strokeWidth="2"
                    strokeDasharray="10 10"
                  />

                  {/* Side Street around the corner */}
                  <rect x="154" y="14" width="26" height="122" fill="#334155" />
                  <rect x="310" y="14" width="24" height="122" fill="#334155" />

                  {/* No-Main-Road Parking zone alert */}
                  <rect
                    x="36"
                    y="142"
                    width="96"
                    height="28"
                    rx="6"
                    fill="#ef4444"
                    fillOpacity="0.2"
                    stroke="#f87171"
                    strokeWidth="1.5"
                  />
                  <text x="84" y="160" textAnchor="middle" fill="#fecaca" fontSize="10" fontWeight="600">
                    CLEAR MAIN ROAD
                  </text>

                  {/* Smart Route Path around the corner */}
                  <path
                    d="M 110 156 Q 167 156 167 120 L 167 62 L 210 62"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray="6 4"
                  />
                  <circle cx="110" cy="156" r="5" fill="#f97316" />

                  {/* Corner Parking Hub highlight */}
                  <rect
                    x="194"
                    y="26"
                    width="102"
                    height="72"
                    rx="8"
                    fill="#065f46"
                    stroke="#34d399"
                    strokeWidth="2"
                  />
                  <text x="245" y="49" textAnchor="middle" fill="#a7f3d0" fontSize="10" fontWeight="700">
                    CORNER BAY P1
                  </text>
                  <text x="245" y="66" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="800">
                    28 OPEN
                  </text>
                  <text x="245" y="83" textAnchor="middle" fill="#6ee7b7" fontSize="9.5">
                    90m • 2 min walk
                  </text>

                  {/* Secondary Lot */}
                  <rect
                    x="26"
                    y="28"
                    width="112"
                    height="68"
                    rx="8"
                    fill="#0f172a"
                    stroke="#475569"
                    strokeWidth="1.5"
                  />
                  <text x="82" y="54" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="600">
                    METRO DECK P2
                  </text>
                  <text x="82" y="73" textAnchor="middle" fill="#34d399" fontSize="11" fontWeight="700">
                    42 OPEN • EV
                  </text>

                  {/* Labels */}
                  <text x="280" y="198" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="600">
                    MAIN ARTERIAL CORRIDOR — ZERO KERBSIDE BLOCKAGE
                  </text>
                </svg>
              </div>

              {/* Bottom quick bay strip */}
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <CarFront className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    4-Wheeler
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900">₹20 / hr</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Bike className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    2-Wheeler
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900">₹10 / hr</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <Zap className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    EV Ready
                  </div>
                  <p className="mt-1 text-sm font-bold text-emerald-900">14 Bays</p>
                </div>
              </div>
            </Card>

            {/* Floating trust chip */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:mx-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>Verified Nagpur side-street hubs</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>Instant bay status preview</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-600">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Nagpur City</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
