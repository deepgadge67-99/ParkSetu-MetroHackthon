import { Building2, Check, UserCheck } from 'lucide-react';
import { CITY_BENEFITS, COMMUTER_BENEFITS } from '../../data/landingData.js';
import Badge from '../ui/Badge.jsx';
import Card from '../ui/Card.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';

export default function BenefitsSection() {
  return (
    <section id="benefits" className="border-b border-slate-200/80 bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Platform Benefits"
          title="Value for Commuters and the City of Nagpur"
          description="Moving vehicles off arterial roads creates faster trips for drivers and safer, freer streets for everyone."
        />

        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          <Card variant="elevated" padding="lg" hoverable className="border-emerald-100">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <UserCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    For Daily Commuters &amp; Shoppers
                  </h3>
                  <p className="text-xs font-medium text-slate-500">
                    2-Wheelers, Family Cars &amp; EV Owners
                  </p>
                </div>
              </div>
              <Badge color="emerald">Drivers</Badge>
            </div>

            <ul className="mt-6 space-y-3.5">
              {COMMUTER_BENEFITS.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-slate-700">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card variant="elevated" padding="lg" hoverable className="border-slate-200">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    For Nagpur Hubs &amp; City Corridors
                  </h3>
                  <p className="text-xs font-medium text-slate-500">
                    Lot Operators, Markets &amp; Urban Planners
                  </p>
                </div>
              </div>
              <Badge color="orange">Smart City</Badge>
            </div>

            <ul className="mt-6 space-y-3.5">
              {CITY_BENEFITS.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-slate-700">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-700">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </section>
  );
}
