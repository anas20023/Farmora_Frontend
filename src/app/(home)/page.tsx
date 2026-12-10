import HeroSection from "@/components/home/HeroSection";
import HowItWorksSection from "@/components/home/HowItWorksSection";
import AgriAiSection from "@/components/home/AgriAiSection";
import FeaturedCropsSection from "@/components/home/FeaturedCropsSection";
import FeaturedFarmsSection from "@/components/home/FeaturedFarmsSection";
import LandingReviewsSection from "@/components/home/reviews/LandingReviewsSection";
import CtaSection from "@/components/home/CtaSection";

// Public landing content changes occasionally and is safe to share between visitors.
export const revalidate = 300;

export default function Home() {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">

      <main className="flex-1">
        <HeroSection />
        <HowItWorksSection />
        <AgriAiSection />
        <FeaturedCropsSection />
        <FeaturedFarmsSection />
        <LandingReviewsSection />
        <CtaSection />
      </main>
    </div>
  );
}
