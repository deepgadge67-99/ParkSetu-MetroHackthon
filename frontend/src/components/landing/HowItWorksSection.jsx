import { CheckCircle2, Compass, Search, SlidersHorizontal } from 'lucide-react';
import { HOW_IT_WORKS_STEPS } from '../../data/landingData.js';
import Card from '../ui/Card.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';

const ICON_MAP = {
  Search,
  Compass,
  SlidersHorizontal,
  CheckCircle2,
};

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="border-b border-slate-200/80 bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="How It Works"
          title="From Main-Road Chaos to Corner Calm in 4 Steps"
          description="Built so Nagpur commuters can locate, verify, and pull into off-street bays in under a minute."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS_STEPS.map(({ step, title, description, iconName }) => {
            const Icon = ICON_MAP[iconName] || Search;

            return (
              <Card
                key={step}
                variant="muted"
                padding="md"
                hoverable
                className="relative flex flex-col justify-between bg-slate-50/70"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-display text-2xl font-extrabold text-slate-300">
                      {step}
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
                </div>

                <div className="mt-6 h-1 w-12 rounded-full bg-emerald-500/40" aria-hidden="true" />
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
