import Link from "next/link";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { ProfileCard } from "@/components/landing/ProfileCard";
import { FintechArtifacts } from "@/components/landing/FintechArtifacts";
import { ProfitSimulator } from "@/components/landing/ProfitSimulator";
import { ScrollInvestigation } from "@/components/landing/ScrollInvestigation";
import { EvidenceGraphSection } from "@/components/landing/EvidenceGraphSection";
import { FeatureShowcase } from "@/components/landing/FeatureShowcase";
import { MobileProductShowcase } from "@/components/landing/MobileProductShowcase";
import { TrustStrip, FinalCTA } from "@/components/landing/TrustStrip";

const FOOTER_LINK_CLASS =
  "rounded-md px-2 py-1 transition-all duration-150 hover:text-white hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814]";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#050814] text-slate-100 selection:bg-[#CCFF00] selection:text-slate-950 font-sans">
      <LandingNavbar />

      {/* Section 1: HeroSection (scroll tilt settle, border-beam, spotlight, magnetic CTA, count-up) */}
      <HeroSection />

      {/* Section 2: Profile + FintechArtifacts (60ms staggered whileInView reveal + canonical Ramesh Sharma story) */}
      <section
        id="profile"
        aria-label="Merchant profile and payment artifacts"
        className="py-12 px-4"
      >
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
          <div className="md:col-span-5">
            <ProfileCard />
          </div>
          <div className="md:col-span-7">
            <FintechArtifacts />
          </div>
        </div>
      </section>

      {/* Section 3: ProfitSimulator (SVG pathLength curve draw-in + morphing verdict badge) */}
      <ProfitSimulator />

      {/* Section 4: ScrollInvestigation (pinned 4-stage scroll choreography + view() timeline + res.ok confetti) */}
      <ScrollInvestigation />

      {/* Section 5: EvidenceGraphSection (SVG pathLength edge draw-in + 60ms node stagger + inspector drawer) */}
      <EvidenceGraphSection />

      {/* Section 6: FeatureShowcase (live GET /api/radar with honest demo fallback + staggered entrance reveal) */}
      <FeatureShowcase />

      {/* Section 7: MobileProductShowcase (dual phone mockups with transform-only useScroll/useTransform parallax) */}
      <MobileProductShowcase />

      {/* Section 8: TrustStrip (CSS marquee pause-on-hover + gradient edge masks + whileInView entrance) */}
      <TrustStrip />

      {/* Section 9: FinalCTA (3s slow glow pulse + whileInView entrance) */}
      <FinalCTA />

      {/* Section 10: Footer (A9 typography polish + view() scroll entrance + hover link transitions + focus-visible rings) */}
      <footer className="scroll-view-stage py-12 px-4 border-t border-slate-900/90 text-xs text-slate-500">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-center sm:text-left">
            <div className="text-slate-200 font-semibold tracking-tight text-sm">
              VyaparPilot AI <span className="text-slate-600 mx-1">•</span> Explainable Merchant Intelligence Copilot
            </div>
            <div className="mt-1.5 text-slate-500 font-mono text-[11px] tracking-wide">
              powered by the <span className="text-slate-400">VANIK</span> trust engine
            </div>
          </div>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs text-slate-400"
          >
            <a href="#simulator" className={FOOTER_LINK_CLASS}>
              Profit Simulator
            </a>
            <a href="#investigation" className={FOOTER_LINK_CLASS}>
              Investigation DAG
            </a>
            <a href="#evidence-graph" className={FOOTER_LINK_CLASS}>
              Evidence Graph
            </a>
            <a href="#radar" className={FOOTER_LINK_CLASS}>
              Merchant Radar
            </a>
            <Link href="/login" className={FOOTER_LINK_CLASS}>
              Sign In
            </Link>
            <Link
              href="/demo"
              className="rounded-md px-2.5 py-1 text-[#CCFF00] hover:text-[#d9ff4d] hover:underline hover:-translate-y-0.5 font-semibold transition-all duration-150 motion-reduce:transition-none motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814]"
            >
              Live Demo
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
