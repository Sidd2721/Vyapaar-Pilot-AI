import Link from "next/link";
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

      {/* Unified Merchant Profile + Retail Artifacts Grid */}
      <section className="py-12 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
          <div className="md:col-span-5">
            <ProfileCard />
          </div>
          <div className="md:col-span-7">
            <FintechArtifacts />
          </div>
        </div>
      </section>

      <ProfitSimulator />
      <ScrollInvestigation />
      <TrustStrip />
      <FinalCTA />

      <footer className="py-10 px-4 border-t border-slate-900/90 text-center text-xs text-slate-500">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-left sm:text-left text-center">
            <div className="text-slate-300 font-medium">
              VyaparPilot AI • Explainable Merchant Intelligence Copilot
            </div>
            <div className="mt-1 text-slate-600 font-mono text-[11px]">
              powered by the VANIK trust engine
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
            <a href="#simulator" className="hover:text-white transition-colors">
              Profit Simulator
            </a>
            <a href="#investigation" className="hover:text-white transition-colors">
              Investigation DAG
            </a>
            <Link href="/login" className="hover:text-white transition-colors">
              Sign In
            </Link>
            <Link href="/demo" className="text-[#CCFF00] hover:underline font-medium">
              Live Demo
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
