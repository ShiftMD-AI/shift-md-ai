import NavBar from "@/components/marketing/NavBar";
import HeroSection from "@/components/marketing/HeroSection";
import TrustStrip from "@/components/marketing/TrustStrip";
import ProblemSection from "@/components/marketing/ProblemSection";
import HowItWorks from "@/components/marketing/HowItWorks";
import FeaturesSection from "@/components/marketing/FeaturesSection";
import TestimonialSection from "@/components/marketing/TestimonialSection";
import ComparisonSection from "@/components/marketing/ComparisonSection";
import PricingSection from "@/components/marketing/PricingSection";
import CtaBand from "@/components/marketing/CtaBand";
import FaqSection from "@/components/marketing/FaqSection";
import FooterSection from "@/components/marketing/FooterSection";

export default function MarketingSite() {
  return (
    <div className="min-h-screen" style={{ scrollBehavior: "smooth" }}>
      <NavBar />
      <HeroSection />
      <TrustStrip />
      <ProblemSection />
      <HowItWorks />
      <FeaturesSection />
      <TestimonialSection />
      <ComparisonSection />
      <PricingSection />
      <CtaBand />
      <FaqSection />
      <FooterSection />
    </div>
  );
}
