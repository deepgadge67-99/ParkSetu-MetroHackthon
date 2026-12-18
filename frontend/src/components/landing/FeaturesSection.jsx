import {
  CornerUpRight,
  IndianRupee,
  QrCode,
  Radio,
  TrainFront,
  Zap,
} from 'lucide-react';
import { KEY_FEATURES } from '../../data/landingData.js';
import Badge from '../ui/Badge.jsx';
import Card from '../ui/Card.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';

const ICON_MAP = {
  Radio,
  CornerUpRight,
  Zap,
  IndianRupee,
  QrCode,
  TrainFront,
};

export default function FeaturesSection() {
  return (
    <section id="features" className="border-b border-slate-200/80 bg-slate-50 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Key Features"
          title="Engineered for Real-World Urban Parking"
          description="Every feature is tailored to remove friction for riders, drivers, and lot operators across Nagpur’s high-footfall markets."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {KEY_FEATURES.map(({ title, description, iconName, badge }) => {
            const Icon = ICON_MAP[iconName] || Radio;

            return (
              <Card key={title} variant="default" padding="md" hoverable>
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-600/15">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <Badge color="slate">{badge}</Badge>
                </div>

                <h3 className="mt-5 text-lg font-bold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
