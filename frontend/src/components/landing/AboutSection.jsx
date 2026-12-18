import { ArrowRight, Compass, MapPinned, Shield } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';

const MISSION_PILLARS = [
  {
    title: 'Local Nagpur Context',
    description:
      'Designed specifically around Nagpur’s radial arterial corridors, market squares, and Metro Orange & Aqua line stations.',
    icon: MapPinned,
  },
  {
    title: 'Off-Main-Road First',
    description:
      'Every recommended bay prioritizes side lanes, dedicated lots, and multi-level decks over congested main carriageways.',
    icon: Compass,
  },
  {
    title: 'Reliable Infrastructure',
    description:
      'Backed by a modular Express + PostgreSQL + Prisma architecture ready for live bookings, passes, and operator dashboards.',
    icon: Shield,
  },
];

export default function AboutSection() {
  return (
    <section id="about" className="bg-slate-50 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <SectionHeading
              eyebrow="About ParkSmart"
              title="Reimagining Curbside Mobility for the Orange City"
              description="Nagpur’s commercial hubs aren’t short on parking—drivers simply lack visibility into organized bays tucked just around the corner."
              align="left"
            />

            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              When commuters park along main roads in Sitabuldi, Dharampeth, or Central Avenue, a
              single row of vehicles narrows active traffic lanes and triggers city-wide slowdowns.{' '}
              <strong className="font-semibold text-slate-900">ParkSmart Nagpur</strong> bridges
              that gap by indexing off-street parking supply, displaying clear walking distances, and
              guiding drivers seamlessly around the corner.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button href="#search" variant="primary" size="md" rightIcon={ArrowRight}>
                Explore Nagpur Zones
              </Button>
              <Button to="/status" variant="outline" size="md">
                Check System Health
              </Button>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-6">
            {MISSION_PILLARS.map(({ title, description, icon: Icon }) => (
              <Card key={title} variant="default" padding="md" hoverable>
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-600/15">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
