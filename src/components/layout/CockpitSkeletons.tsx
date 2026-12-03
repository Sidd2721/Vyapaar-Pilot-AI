import React from "react";

/**
 * Aspect-locked cockpit loading skeletons for async panes so CLS < 0.1.
 */
export function CockpitPaneSkeletons() {
  return (
    <div
      aria-label="Loading VyaparPilot Cockpit"
      className="flex flex-col h-full w-full bg-[#050814] min-w-0"
    >
      {/* KPI Strip Skeleton */}
      <div className="border-b border-slate-800/90 bg-[#0B1120]/70 px-3 sm:px-4 py-2 shrink-0">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="min-h-[60px] rounded-xl border border-slate-800/90 bg-[#050814]/85 px-3 py-2 animate-pulse motion-reduce:animate-none flex flex-col justify-between"
            >
              <div className="h-2.5 w-20 rounded bg-slate-800/80" />
              <div className="h-4 w-24 rounded bg-slate-800/60" />
            </div>
          ))}
        </div>
      </div>

      {/* 3-Column Cockpit Skeleton Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        <div className="h-full min-h-0 lg:col-span-4 border-r border-slate-800/90 p-4 space-y-3">
          <div className="w-full aspect-[16/5] rounded-xl bg-[#0B1120]/80 border border-slate-800/80 animate-pulse motion-reduce:animate-none" />
          <div className="w-full aspect-[16/9] rounded-xl bg-[#0B1120]/60 border border-slate-800/80 animate-pulse motion-reduce:animate-none" />
        </div>
        <div className="hidden lg:block h-full min-h-0 lg:col-span-5 border-r border-slate-800/90 p-4 space-y-3">
          <div className="w-full aspect-[16/9] rounded-xl bg-[#0B1120]/80 border border-slate-800/80 animate-pulse motion-reduce:animate-none" />
          <div className="w-full aspect-[4/3] rounded-xl bg-[#0B1120]/60 border border-slate-800/80 animate-pulse motion-reduce:animate-none" />
        </div>
        <div className="hidden lg:block h-full min-h-0 lg:col-span-3 p-4 space-y-3">
          <div className="w-full aspect-[16/7] rounded-xl bg-[#0B1120]/80 border border-slate-800/80 animate-pulse motion-reduce:animate-none" />
          <div className="w-full aspect-[4/3] rounded-xl bg-[#0B1120]/60 border border-slate-800/80 animate-pulse motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}
