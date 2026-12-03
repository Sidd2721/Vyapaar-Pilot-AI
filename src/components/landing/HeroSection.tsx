"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import Link from "next/link";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, CheckCircle2, ShieldCheck, Terminal, TrendingDown } from "lucide-react";
import {
  CANONICAL_STORY,
  SHOWCASE_METRICS,
  type ShowcaseMetric,
} from "@/fixtures/showcaseFixtures";

const SNAPPY_SPRING = { damping: 26, stiffness: 320 } as const;
const TILT_SPRING = { stiffness: 60, damping: 20 } as const;
const EASE_OUT_QUART = (t: number) => 1 - Math.pow(1 - t, 4);

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050814]";

function formatMetricValue(metric: ShowcaseMetric, current: number): string {
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: metric.decimals,
    maximumFractionDigits: metric.decimals,
  }).format(metric.decimals === 0 ? Math.round(current) : current);
  return `${metric.prefix ?? ""}${formatted}${metric.suffix ?? ""}`;
}

function updateSpotlightVars(event: PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
}

function CountUpMetric({ metric }: { metric: ShowcaseMetric }) {
  const prefersReducedMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const motionValue = useMotionValue(0);
  const [displayValue, setDisplayValue] = useState(() => formatMetricValue(metric, 0));

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayValue(metric.value);
      return;
    }
    if (!inView) return;

    const controls = animate(motionValue, metric.numericValue, {
      duration: 1.2,
      ease: EASE_OUT_QUART,
      onUpdate: (latest) => {
        setDisplayValue(formatMetricValue(metric, latest));
      },
      onComplete: () => {
        setDisplayValue(metric.value);
      },
    });

    return () => controls.stop();
  }, [inView, metric, motionValue, prefersReducedMotion]);

  const visibleValue = prefersReducedMotion ? metric.value : displayValue;

  return (
    <span ref={ref} className="inline-grid tabular-nums">
      <span className="col-start-1 row-start-1 invisible select-none" aria-hidden="true">
        {metric.value}
      </span>
      <span className="col-start-1 row-start-1" aria-label={metric.value}>
        {visibleValue}
      </span>
    </span>
  );
}

function MagneticButton({ children }: { children: ReactNode }) {
  const prefersReducedMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, SNAPPY_SPRING);
  const springY = useSpring(y, SNAPPY_SPRING);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const offsetX = ((event.clientX - rect.left) / rect.width - 0.5) * 12;
    const offsetY = ((event.clientY - rect.top) / rect.height - 0.5) * 12;
    x.set(Math.max(-6, Math.min(6, offsetX)));
    y.set(Math.max(-6, Math.min(6, offsetY)));
  };

  const resetPosition = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPosition}
      onBlur={resetPosition}
      style={prefersReducedMotion ? undefined : { x: springX, y: springY }}
      className="inline-block"
    >
      {children}
    </motion.div>
  );
}

export function HeroSection() {
  const prefersReducedMotion = useReducedMotion();
  const terminalRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: terminalRef,
    offset: ["start end", "center center"],
  });

  const rawRotateX = useTransform(scrollYProgress, [0, 1], [8, 0]);
  const rawScale = useTransform(scrollYProgress, [0, 1], [0.97, 1]);
  const rawTranslateY = useTransform(scrollYProgress, [0, 1], [16, 0]);

  const smoothRotateX = useSpring(rawRotateX, TILT_SPRING);
  const smoothScale = useSpring(rawScale, TILT_SPRING);
  const smoothTranslateY = useSpring(rawTranslateY, TILT_SPRING);

  return (
    <section className="relative pt-32 pb-16 px-4 overflow-hidden text-center bg-grid-subtle">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[28rem] h-[28rem] bg-gradient-to-tr from-[#002970]/45 via-[#00BAF2]/25 to-[#CCFF00]/10 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-5xl mx-auto space-y-6">
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion ? { duration: 0 } : { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
          }
          className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-3.5 py-1.5 rounded-2xl sm:rounded-full border border-slate-700/80 bg-[#0B1120]/80 backdrop-blur-md text-xs font-medium text-slate-300 shadow-inner"
        >
          <span className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-[#CCFF00] animate-pulse shrink-0" />
            <span>Explainable Merchant Copilot for Indian Retail</span>
          </span>
          <span className="hidden sm:inline text-slate-600">•</span>
          <span className="text-[#00BAF2] font-mono text-[11px]">vanik-brain kernel</span>
        </motion.div>

        <motion.h1
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.4, delay: 0.06, ease: [0.22, 1, 0.36, 1] }
          }
          className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.12]"
        >
          Stop Guessing Margins. <br />
          <span className="bg-gradient-to-r from-[#CCFF00] via-[#00BAF2] to-white bg-clip-text text-transparent">
            Agentic Decisions with Mathematical Proof.
          </span>
        </motion.h1>

        <motion.p
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.4, delay: 0.12, ease: [0.22, 1, 0.36, 1] }
          }
          className="max-w-2xl mx-auto text-base sm:text-lg text-slate-300/90 font-normal leading-relaxed"
        >
          Merchants ask questions in English, Hindi, or Hinglish. Our deterministic trust engine
          validates economic viability, enforces citation DAGs, and guarantees zero LLM arithmetic
          hallucinations.
        </motion.p>

        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.4, delay: 0.18, ease: [0.22, 1, 0.36, 1] }
          }
          className="flex flex-wrap items-center justify-center gap-3.5 pt-2"
        >
          <MagneticButton>
            <Link
              href="/demo"
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm bg-[#CCFF00] text-slate-950 hover:bg-[#b8e600] shadow-lg shadow-[#CCFF00]/20 transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] ${FOCUS_RING}`}
            >
              Launch Interactive Demo
              <ArrowRight className="w-4 h-4" />
            </Link>
          </MagneticButton>
          <a
            href="#simulator"
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm bg-[#0B1120]/90 hover:bg-slate-800/90 text-slate-200 border border-slate-700/80 transition-colors duration-150 ${FOCUS_RING}`}
          >
            Explore Profit Simulator
          </a>
        </motion.div>

        {/* Floating KPI Cards (Canonical story counters with 'seeded demo data' chip) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-10 max-w-4xl mx-auto">
          {SHOWCASE_METRICS.map((metric, idx) => (
            <motion.div
              key={metric.id}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : {
                      duration: 0.4,
                      delay: 0.24 + idx * 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    }
              }
              onPointerMove={prefersReducedMotion ? undefined : updateSpotlightVars}
              className="spotlight-hover relative p-5 rounded-2xl bg-[#0B1120]/85 backdrop-blur-md border border-slate-800/90 hover:border-slate-700 text-left transition-colors duration-[240ms] shadow-lg shadow-black/25 overflow-hidden"
            >
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#00BAF2]/40 to-transparent" />
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-2">
                <span className="truncate">{metric.label}</span>
                <span
                  title="seeded demo data"
                  className="shrink-0 px-2 py-0.5 rounded-full text-[10px] bg-slate-800/90 text-slate-300 border border-slate-700/80 font-mono"
                >
                  {metric.sampleTag}
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight tabular-nums">
                <CountUpMetric metric={metric} />
              </div>
              <div className="flex items-center gap-1.5 text-xs text-amber-300/90 mt-2 font-medium">
                {metric.positive ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                )}
                <span>{metric.change}</span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Terminal Proof Card: scroll-linked tilt settle (60/20 spring) + border-beam + spotlight */}
        <div ref={terminalRef} className="pt-8 max-w-4xl mx-auto [perspective:1200px]">
          <motion.div
            onPointerMove={prefersReducedMotion ? undefined : updateSpotlightVars}
            style={
              prefersReducedMotion
                ? undefined
                : {
                    rotateX: smoothRotateX,
                    scale: smoothScale,
                    y: smoothTranslateY,
                  }
            }
            className="border-beam spotlight-hover relative rounded-2xl bg-[#0B1120]/90 border border-slate-800/90 backdrop-blur-xl text-left p-5 sm:p-6 shadow-2xl shadow-black/50 overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700/80 flex items-center justify-center shrink-0">
                  <Terminal className="w-4 h-4 text-[#CCFF00]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-mono text-white font-semibold truncate">
                    {CANONICAL_STORY.merchant.fullLabel}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono truncate">
                    Primary SKU: {CANONICAL_STORY.inventory.sku} (₹
                    {CANONICAL_STORY.inventory.sellPrice}/₹{CANONICAL_STORY.inventory.unitCost}) ·
                    ROP {CANONICAL_STORY.inventory.rop}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-800/90 text-slate-300 border border-slate-700/80">
                  {CANONICAL_STORY.sampleTag}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <ShieldCheck className="w-3 h-3" />
                  vanik-brain verified
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-4 font-mono text-xs">
              <div className="rounded-xl bg-[#050814]/80 border border-slate-800/80 p-3.5 space-y-1">
                <div className="text-[11px] text-slate-400 uppercase tracking-wider">
                  7d Revenue Delta
                </div>
                <div className="text-white font-semibold tabular-nums">
                  {CANONICAL_STORY.periods.prev7d.revenueFormatted} →{" "}
                  {CANONICAL_STORY.periods.curr7d.revenueFormatted} (
                  {CANONICAL_STORY.periods.revenueDeltaFormatted})
                </div>
                <div className="text-[11px] text-[#00BAF2] tabular-nums">
                  {CANONICAL_STORY.decomposition.ordersLogSharePct}% orders ·{" "}
                  {CANONICAL_STORY.decomposition.aovLogSharePct}% AOV log-share
                </div>
              </div>

              <div className="rounded-xl bg-[#050814]/80 border border-slate-800/80 p-3.5 space-y-1">
                <div className="text-[11px] text-slate-400 uppercase tracking-wider">
                  Evening Window ({CANONICAL_STORY.eveningWindow.hours})
                </div>
                <div className="text-white font-semibold tabular-nums">
                  {CANONICAL_STORY.eveningWindow.baselineFormatted} →{" "}
                  {CANONICAL_STORY.eveningWindow.currentFormatted} (
                  {CANONICAL_STORY.eveningWindow.deltaFormatted})
                </div>
                <div className="text-[11px] text-amber-300">
                  Stockout breach below ROP {CANONICAL_STORY.inventory.rop}
                </div>
              </div>

              <div className="rounded-xl bg-[#050814]/80 border border-slate-800/80 p-3.5 space-y-1">
                <div className="text-[11px] text-slate-400 uppercase tracking-wider">
                  Guardrail Boundary (30% cap)
                </div>
                <div className="text-[#CCFF00] font-semibold tabular-nums">
                  {CANONICAL_STORY.economics.presets[0].badgeText}
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  Capacity D_max = {CANONICAL_STORY.economics.capacityBoundaryFormatted} · D=₹10/₹20
                  BLOCKED
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
