import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { ProfileCard } from "@/components/landing/ProfileCard";
import { FintechArtifacts } from "@/components/landing/FintechArtifacts";
import { ProfitSimulator } from "@/components/landing/ProfitSimulator";
import { ScrollInvestigation } from "@/components/landing/ScrollInvestigation";
import { TrustStrip, FinalCTA } from "@/components/landing/TrustStrip";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#050814] text-slate-100 selection:bg-[#CCFF00] selection:text-slate-950 font-sans">
      <LandingNavbar />
      <HeroSection />
      
      <section className="py-12 px-4">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-center gap-8">
          <ProfileCard />
        </div>
      </section>

      <FintechArtifacts />
      <ProfitSimulator />
      <ScrollInvestigation />
      <TrustStrip />
      <FinalCTA />

      <footer className="py-8 border-t border-slate-900 text-center text-xs text-slate-500">
        <div>VyaparPilot AI • Merchant Intelligence Copilot</div>
        <div className="mt-1 text-slate-600">powered by the VANIK trust engine</div>
      </footer>
    </main>
  );
}
