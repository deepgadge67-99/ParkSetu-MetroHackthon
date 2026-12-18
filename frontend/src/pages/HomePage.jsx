import HeroSection from '../components/landing/HeroSection.jsx';
import SearchParkingSection from '../components/landing/SearchParkingSection.jsx';
import HowItWorksSection from '../components/landing/HowItWorksSection.jsx';
import FeaturesSection from '../components/landing/FeaturesSection.jsx';
import BenefitsSection from '../components/landing/BenefitsSection.jsx';
import StatsSection from '../components/landing/StatsSection.jsx';
import AboutSection from '../components/landing/AboutSection.jsx';

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <SearchParkingSection />
      <HowItWorksSection />
      <FeaturesSection />
      <BenefitsSection />
      <StatsSection />
      <AboutSection />
    </>
  );
}
