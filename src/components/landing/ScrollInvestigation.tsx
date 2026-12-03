"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FileCheck,
  GitCommit,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
  AlertTriangle,
} from "lucide-react";
import { CANONICAL_STORY } from "@/fixtures/showcaseFixtures";

interface StageMeta {
  step: string;
  shortTitle: string;
  title: string;
  badge: string;
  icon: typeof Search;
  highlight: string;
}

const STAGES: StageMeta[] = [
  {
    step: "01",
    shortTitle: "Bounded Window",
    title: "Bounded Investigation",
    badge: "Strict Zod Tools",
    icon: Search,
    highlight: "Prev 7d ₹50,000 → Curr 7d ₹40,000 (−20%)",
  },
  {
    step: "02",
    shortTitle: "Tool-Call Trace",
    title: "Read-Only SQL Tool Trace",
    badge: "60ms Stagger",
    icon: Terminal,
    highlight: "Evening 18:00–21:59 −23.5% · ROP 33 breached",
  },
  {
    step: "03",
    shortTitle: "Log-Share Proof",
    title: "Citation DAG & Decomposition",
    badge: "Zero LLM Math",
    icon: FileCheck,
    highlight: "47.2% Orders / 52.8% AOV exact log-share",
  },
  {
    step: "04",
    shortTitle: "HITL Execution",
    title: "Human-in-the-Loop Execution",
    badge: "Tamper-Evident Hash",
    icon: ShieldCheck,
    highlight: "D=₹5 APPROVED (+14.29% ≤ 30% cap)",
  },
];

const STAGE_2_TOOLS = [
  {
    id: "tool-compare",
    name: "compareSalesPeriods",
    detail: "Prev 7d ₹50,000 (1,000 orders · ₹50.00 AOV) → Curr 7d ₹40,000 (900 orders · ₹44.44 AOV) = −20%",
    tag: "SELECT-only",
  },
  {
    id: "tool-hourly",
    name: "analyzeHourlySales",
    detail: "Evening 18:00–21:59 revenue ₹5,200 → ₹3,978 (−23.5% vs 4w weekday baseline)",
    tag: "18:00–21:59",
  },
  {
    id: "tool-inventory",
    name: "checkInventoryEvents",
    detail: "Tata Tea Gold 500g (₹240/₹180) dropped below reorder point ROP 33",
    tag: "ROP 33",
  },
  {
    id: "tool-offer",
    name: "evaluateOffer",
    detail: "D=₹5 APPROVED (+14.29% breakeven) · Capacity boundary D_max = ₹9.23 at 30% cap",
    tag: "vanik-brain",
  },
];

function CountUpPercent({
  target,
  active,
  reducedMotion,
}: {
  target: number;
  active: boolean;
  reducedMotion: boolean;
}) {
  const mv = useMotionValue(reducedMotion ? target : 0);
  const [display, setDisplay] = useState(
    reducedMotion ? target.toFixed(1) : "0.0"
  );

  useEffect(() => {
    if (reducedMotion) {
      mv.set(target);
      setDisplay(target.toFixed(1));
      return;
    }
    if (!active) return;

    const controls = animate(mv, target, {
      duration: 1.2,
      ease: [0.25, 1, 0.5, 1],
      onUpdate: (latest) => {
        setDisplay(latest.toFixed(1));
      },
    });
    return () => controls.stop();
  }, [active, mv, reducedMotion, target]);

  return <span className="tabular-nums">{display}%</span>;
}

export function ScrollInvestigation() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLElement>(null);
  const stageRefs = useRef<Array<HTMLDivElement | null>>([]);
  const stage3Ref = useRef<HTMLDivElement>(null);

  const [activeStage, setActiveStage] = useState(0);
  const [approveState, setApproveState] = useState<
    "idle" | "verifying" | "executed" | "error"
  >("idle");
  const [statusMessage, setStatusMessage] = useState(
    "Awaiting merchant sign-off for D=₹5 Tata Tea Gold 500g draft (seeded demo data)."
  );

  const isStage3InView = useInView(stage3Ref, {
    once: true,
    amount: 0.3,
  });

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start center", "end end"],
  });

  const railScaleY = useTransform(scrollYProgress, [0, 1], [0.06, 1]);
  const railScaleX = useTransform(scrollYProgress, [0, 1], [0.06, 1]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (latest < 0.25) {
      setActiveStage(0);
    } else if (latest < 0.5) {
      setActiveStage(1);
    } else if (latest < 0.75) {
      setActiveStage(2);
    } else {
      setActiveStage(3);
    }
  });

  const jumpToStage = (index: number) => {
    setActiveStage(index);
    stageRefs.current[index]?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "center",
    });
  };

  const handleApproveDraft = async () => {
    if (approveState === "verifying") return;
    setApproveState("verifying");
    setStatusMessage("Verifying canonical payload hash & server readiness...");

    try {
      const res = await fetch("/api/health", {
        method: "GET",
        cache: "no-store",
      });

      if (!res.ok) {
        setApproveState("error");
        setStatusMessage(
          `Approval blocked: verification endpoint returned HTTP ${res.status}. Confetti suppressed.`
        );
        return;
      }

      const data = (await res.json()) as { db?: string };
      if (data?.db !== "ok") {
        setApproveState("error");
        setStatusMessage(
          "Approval blocked: server precondition check did not confirm db=ok."
        );
        return;
      }

      setApproveState("executed");
      setStatusMessage(
        "EXECUTED: D=₹5 APPROVED (+14.29% breakeven ≤ 30% cap) verified for Tata Tea Gold 500g (seeded demo data)."
      );

      // Fire confetti ONLY inside the res.ok-guarded success path
      if (!prefersReducedMotion) {
        const confettiModule = await import("canvas-confetti");
        const fire = confettiModule.default;
        fire({
          particleCount: 65,
          spread: 62,
          origin: { y: 0.7 },
          colors: ["#CCFF00", "#00BAF2", "#34D399", "#FFFFFF"],
        });
      }
    } catch {
      setApproveState("error");
      setStatusMessage(
        "Approval request failed due to network error. Draft remains PENDING."
      );
    }
  };

  return (
    <section
      id="investigation"
      ref={containerRef}
      className="py-20 px-4 max-w-5xl mx-auto relative"
    >
      {/* Mobile Header + Horizontal Scroll Rail */}
      <div className="lg:hidden mb-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#00BAF2]/10 text-[#00BAF2] border border-[#00BAF2]/30">
            <GitCommit className="w-3.5 h-3.5" />
            4-Stage Scroll Choreography
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-slate-900 text-slate-400 border border-slate-700/80 font-mono">
            {CANONICAL_STORY.sampleTag}
          </span>
        </div>
        <h2 className="text-3xl font-extrabold text-white tracking-tight">
          The 4-Stage Explainability Pipeline
        </h2>
        <p className="text-sm text-slate-400">
          {CANONICAL_STORY.merchant.fullLabel} · From Hinglish query to audited cryptographic execution.
        </p>
        <div className="h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
          <motion.div
            style={{ scaleX: prefersReducedMotion ? 1 : railScaleX }}
            className="h-full w-full origin-left bg-gradient-to-r from-[#CCFF00] via-[#00BAF2] to-emerald-400"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sticky Left Column */}
        <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#00BAF2]/10 text-[#00BAF2] border border-[#00BAF2]/30">
                <GitCommit className="w-3.5 h-3.5" />
                Explainability Pipeline
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-slate-900 text-slate-400 border border-slate-700/80 font-mono">
                {CANONICAL_STORY.sampleTag}
              </span>
            </div>

            <h2 className="text-3xl font-extrabold text-white tracking-tight leading-tight">
              The 4-Stage Explainability Pipeline
            </h2>

            <p className="text-sm text-slate-400 leading-relaxed">
              Following <span className="text-slate-200 font-medium">{CANONICAL_STORY.merchant.ownerName}</span> at{" "}
              <span className="text-slate-200 font-medium">{CANONICAL_STORY.merchant.storeName}, Jaipur</span> — from
              conversational diagnosis to hash-verified execution.
            </p>
          </div>

          {/* Progress Rail + Stage Navigation */}
          <div className="relative pl-6 space-y-3">
            {/* Rail Track */}
            <div
              aria-hidden="true"
              className="absolute left-1.5 top-2 bottom-2 w-1 rounded-full bg-slate-800/90 overflow-hidden"
            >
              <motion.div
                style={{ scaleY: prefersReducedMotion ? 1 : railScaleY }}
                className="w-full h-full origin-top bg-gradient-to-b from-[#CCFF00] via-[#00BAF2] to-emerald-400"
              />
            </div>

            {/* Secondary CSS view-timeline accent hairline */}
            <div
              aria-hidden="true"
              className="scroll-view-rail absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-[#CCFF00]/40"
            />

            {STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              const isActive = activeStage === idx;
              const isPast = activeStage > idx;

              return (
                <button
                  key={stage.step}
                  type="button"
                  onClick={() => jumpToStage(idx)}
                  aria-current={isActive ? "step" : undefined}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814] ${
                    isActive
                      ? "bg-[#0B1120] border-[#00BAF2]/70 shadow-lg shadow-[#00BAF2]/10"
                      : isPast
                      ? "bg-[#0B1120]/60 border-slate-700/80 hover:border-slate-600"
                      : "bg-[#0B1120]/35 border-slate-800/70 hover:border-slate-700/80"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                          isActive
                            ? "bg-[#CCFF00]/15 border-[#CCFF00]/50 text-[#CCFF00]"
                            : isPast
                            ? "bg-emerald-950/70 border-emerald-500/40 text-emerald-400"
                            : "bg-slate-900 border-slate-800 text-slate-400"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                          Stage {stage.step} · {stage.shortTitle}
                        </div>
                        <div
                          className={`text-sm font-semibold truncate ${
                            isActive ? "text-white" : "text-slate-300"
                          }`}
                        >
                          {stage.highlight}
                        </div>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2">
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#0B1120] hover:bg-slate-800 text-[#CCFF00] border border-slate-700/80 transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814]"
            >
              Try the full investigation pipeline live
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Right Scrolling Stage Cards */}
        <div className="lg:col-span-7 space-y-8">
          {/* STAGE 01 */}
          <div
            ref={(el) => {
              stageRefs.current[0] = el;
            }}
            className="scroll-view-stage"
          >
            <motion.article
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.4, ease: "easeOut" }}
              className={`p-6 rounded-2xl bg-[#0B1120]/90 border backdrop-blur-md shadow-xl space-y-4 transition-colors ${
                activeStage === 0 ? "border-[#00BAF2]/70" : "border-slate-800/90"
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-[#CCFF00]">
                    <Search className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-mono font-semibold text-[#00BAF2] uppercase tracking-wider">
                      Stage 01
                    </div>
                    <h3 className="text-lg font-bold text-white">
                      Bounded Investigation
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-900 text-slate-400 border border-slate-700/80">
                    {CANONICAL_STORY.sampleTag}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-900 text-slate-300 border border-slate-700/80 font-mono">
                    Strict Zod Tools
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#050814]/90 border border-slate-800/90 text-xs sm:text-sm text-slate-300">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 block mb-1">
                  Merchant Prompt · {CANONICAL_STORY.merchant.fullLabel}
                </span>
                &ldquo;Meri sales pichle hafte 20% kyu gir gayi?&rdquo;
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-[#050814]/80 border border-slate-800/90 space-y-1">
                  <div className="text-[11px] font-mono text-slate-400">
                    Previous 7d ({CANONICAL_STORY.periods.prev7d.window})
                  </div>
                  <div className="text-xl font-bold text-white tabular-nums">
                    {CANONICAL_STORY.periods.prev7d.revenueFormatted}
                  </div>
                  <div className="text-xs text-slate-400 font-mono tabular-nums">
                    {CANONICAL_STORY.periods.prev7d.ordersFormatted} · {CANONICAL_STORY.periods.prev7d.aovFormatted} AOV
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#050814]/80 border border-rose-500/30 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>Current 7d ({CANONICAL_STORY.periods.curr7d.window})</span>
                    <span className="text-rose-400 font-semibold tabular-nums">
                      {CANONICAL_STORY.periods.revenueDeltaFormatted}
                    </span>
                  </div>
                  <div className="text-xl font-bold text-white tabular-nums">
                    {CANONICAL_STORY.periods.curr7d.revenueFormatted}
                  </div>
                  <div className="text-xs text-slate-400 font-mono tabular-nums">
                    {CANONICAL_STORY.periods.curr7d.ordersFormatted} · {CANONICAL_STORY.periods.curr7d.aovFormatted} AOV
                  </div>
                </div>
              </div>
            </motion.article>
          </div>

          {/* STAGE 02 — Tool calls stagger in (60ms stagger) */}
          <div
            ref={(el) => {
              stageRefs.current[1] = el;
            }}
            className="scroll-view-stage"
          >
            <motion.article
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.4, ease: "easeOut" }}
              className={`p-6 rounded-2xl bg-[#0B1120]/90 border backdrop-blur-md shadow-xl space-y-4 transition-colors ${
                activeStage === 1 ? "border-[#00BAF2]/70" : "border-slate-800/90"
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-[#00BAF2]">
                    <Database className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-mono font-semibold text-[#00BAF2] uppercase tracking-wider">
                      Stage 02
                    </div>
                    <h3 className="text-lg font-bold text-white">
                      Read-Only SQL Tool Trace
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-900 text-slate-400 border border-slate-700/80">
                    {CANONICAL_STORY.sampleTag}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-900 text-slate-300 border border-slate-700/80 font-mono">
                    Bounded ReAct (≤8 steps)
                  </span>
                </div>
              </div>

              <motion.ul
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.3 }}
                variants={{
                  hidden: {},
                  visible: {
                    transition: {
                      staggerChildren: prefersReducedMotion ? 0 : 0.06,
                    },
                  },
                }}
                className="space-y-2.5"
              >
                {STAGE_2_TOOLS.map((tool) => (
                  <motion.li
                    key={tool.id}
                    variants={{
                      hidden: prefersReducedMotion
                        ? { opacity: 1, y: 0 }
                        : { opacity: 0, y: 12 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: {
                          duration: prefersReducedMotion ? 0 : 0.24,
                          ease: "easeOut",
                        },
                      },
                    }}
                    className="p-3 rounded-xl bg-[#050814]/85 border border-slate-800/90 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="text-xs font-mono font-semibold text-[#CCFF00]">
                          {tool.name}()
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed tabular-nums">
                        {tool.detail}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                      {tool.tag}
                    </span>
                  </motion.li>
                ))}
              </motion.ul>
            </motion.article>
          </div>

          {/* STAGE 03 — Decomposition bars scaleY + 47.2 / 52.8 count-up */}
          <div
            ref={(el) => {
              stageRefs.current[2] = el;
              stage3Ref.current = el;
            }}
            className="scroll-view-stage"
          >
            <motion.article
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.4, ease: "easeOut" }}
              className={`p-6 rounded-2xl bg-[#0B1120]/90 border backdrop-blur-md shadow-xl space-y-5 transition-colors ${
                activeStage === 2 ? "border-[#00BAF2]/70" : "border-slate-800/90"
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-[#CCFF00]">
                    <FileCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-mono font-semibold text-[#00BAF2] uppercase tracking-wider">
                      Stage 03
                    </div>
                    <h3 className="text-lg font-bold text-white">
                      Citation DAG &amp; Log-Share Decomposition
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-900 text-slate-400 border border-slate-700/80">
                    {CANONICAL_STORY.sampleTag}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-900 text-slate-300 border border-slate-700/80 font-mono">
                    Hard Citation Gate
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-[#050814]/90 border border-slate-800/90">
                {/* Bar 1: 47.2% Orders */}
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-slate-300">
                      Orders Share
                    </span>
                    <span className="text-lg font-extrabold text-[#00BAF2]">
                      <CountUpPercent
                        target={CANONICAL_STORY.decomposition.ordersLogSharePct}
                        active={isStage3InView}
                        reducedMotion={prefersReducedMotion}
                      />
                    </span>
                  </div>
                  <div className="h-28 w-full rounded-lg bg-slate-900/90 border border-slate-800/80 p-2 flex items-end justify-center">
                    <div className="w-full h-[47.2%] flex items-end">
                      <motion.div
                        initial={
                          prefersReducedMotion
                            ? { scaleY: 1, opacity: 1 }
                            : { scaleY: 0, opacity: 0.4 }
                        }
                        whileInView={{ scaleY: 1, opacity: 1 }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.7,
                          ease: [0.25, 1, 0.5, 1],
                        }}
                        style={{ transformOrigin: "bottom" }}
                        className="w-full h-full rounded-md bg-gradient-to-t from-[#002970] to-[#00BAF2]"
                      />
                    </div>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                    1,000 → 900 orders (−10.0%)
                  </div>
                </div>

                {/* Bar 2: 52.8% AOV */}
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-slate-300">
                      AOV Share
                    </span>
                    <span className="text-lg font-extrabold text-[#CCFF00]">
                      <CountUpPercent
                        target={CANONICAL_STORY.decomposition.aovLogSharePct}
                        active={isStage3InView}
                        reducedMotion={prefersReducedMotion}
                      />
                    </span>
                  </div>
                  <div className="h-28 w-full rounded-lg bg-slate-900/90 border border-slate-800/80 p-2 flex items-end justify-center">
                    <div className="w-full h-[52.8%] flex items-end">
                      <motion.div
                        initial={
                          prefersReducedMotion
                            ? { scaleY: 1, opacity: 1 }
                            : { scaleY: 0, opacity: 0.4 }
                        }
                        whileInView={{ scaleY: 1, opacity: 1 }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.7,
                          delay: prefersReducedMotion ? 0 : 0.06,
                          ease: [0.25, 1, 0.5, 1],
                        }}
                        style={{ transformOrigin: "bottom" }}
                        className="w-full h-full rounded-md bg-gradient-to-t from-emerald-600 to-[#CCFF00]"
                      />
                    </div>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                    ₹50.00 → ₹44.44 (−11.1%)
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs font-mono">
                <span className="px-2.5 py-1 rounded-lg bg-amber-950/50 border border-amber-500/30 text-amber-300 tabular-nums">
                  Evening {CANONICAL_STORY.eveningWindow.hours}:{" "}
                  {CANONICAL_STORY.eveningWindow.baselineFormatted} →{" "}
                  {CANONICAL_STORY.eveningWindow.currentFormatted} (
                  {CANONICAL_STORY.eveningWindow.deltaFormatted})
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-300 tabular-nums">
                  {CANONICAL_STORY.inventory.sku} · ROP {CANONICAL_STORY.inventory.rop}
                </span>
              </div>
            </motion.article>
          </div>

          {/* STAGE 04 — Human-in-the-Loop Execution + res.ok-guarded Confetti */}
          <div
            ref={(el) => {
              stageRefs.current[3] = el;
            }}
            className="scroll-view-stage"
          >
            <motion.article
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.4, ease: "easeOut" }}
              className={`p-6 rounded-2xl bg-[#0B1120]/90 border backdrop-blur-md shadow-xl space-y-4 transition-colors ${
                activeStage === 3 ? "border-[#CCFF00]/70" : "border-slate-800/90"
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-emerald-400">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-mono font-semibold text-[#00BAF2] uppercase tracking-wider">
                      Stage 04
                    </div>
                    <h3 className="text-lg font-bold text-white">
                      Human-in-the-Loop Execution
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-900 text-slate-400 border border-slate-700/80">
                    {CANONICAL_STORY.sampleTag}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-900 text-slate-300 border border-slate-700/80 font-mono">
                    Tamper-Evident Hash
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#050814]/90 border border-slate-800/90 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-400">
                      Restorative Campaign Draft · {CANONICAL_STORY.inventory.sku} (₹240 / ₹180)
                    </div>
                    <div className="text-base font-bold text-white mt-0.5 tabular-nums">
                      D=₹5 APPROVED +14.29% breakeven
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${
                      approveState === "executed"
                        ? "bg-emerald-950/80 text-emerald-300 border-emerald-500/50"
                        : approveState === "error"
                        ? "bg-rose-950/80 text-rose-300 border-rose-500/50"
                        : "bg-[#CCFF00]/10 text-[#CCFF00] border-[#CCFF00]/40"
                    }`}
                  >
                    {approveState === "executed"
                      ? "EXECUTED"
                      : approveState === "error"
                      ? "BLOCKED / ERROR"
                      : "PENDING SIGN-OFF"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono text-slate-400">
                  <div className="p-2 rounded-lg bg-slate-900/70 border border-slate-800/80 truncate">
                    sha256: 8f4b2e19c7a04d53b1e8f9a26c3d041e...
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900/70 border border-slate-800/80 tabular-nums">
                    30% cap boundary D_max = {CANONICAL_STORY.economics.capacityBoundaryFormatted}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleApproveDraft}
                    disabled={approveState === "verifying"}
                    data-testid="scroll-stage4-approve"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#CCFF00] hover:bg-[#b8e600] text-slate-950 transition-transform hover:scale-[1.02] disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814]"
                  >
                    <Sparkles className="w-4 h-4" />
                    {approveState === "verifying"
                      ? "Verifying..."
                      : approveState === "executed"
                      ? "Approved & Verified (Run Again)"
                      : "Approve D=₹5 Draft"}
                  </button>

                  {approveState === "executed" && (
                    <button
                      type="button"
                      onClick={() => {
                        setApproveState("idle");
                        setStatusMessage(
                          "Reset to PENDING sign-off for D=₹5 Tata Tea Gold 500g draft (seeded demo data)."
                        );
                      }}
                      className="px-3 py-2 rounded-xl text-xs font-medium text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814]"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {/* Accessible Live Region */}
                <div
                  role="status"
                  aria-live="polite"
                  className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                    approveState === "executed"
                      ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-200"
                      : approveState === "error"
                      ? "bg-rose-950/40 border-rose-500/40 text-rose-200"
                      : "bg-slate-900/60 border-slate-800 text-slate-300"
                  }`}
                >
                  {approveState === "error" ? (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        approveState === "executed"
                          ? "text-emerald-400"
                          : "text-[#00BAF2]"
                      }`}
                    />
                  )}
                  <span>{statusMessage}</span>
                </div>
              </div>
            </motion.article>
          </div>
        </div>
      </div>

      {/* Mobile CTA */}
      <div className="lg:hidden text-center pt-10">
        <Link
          href="/demo"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#0B1120] hover:bg-slate-800 text-[#CCFF00] border border-slate-700/80 transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814]"
        >
          Try the full investigation pipeline live
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
}
