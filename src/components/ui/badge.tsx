import * as React from "react";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "fact" | "hypothesis" | "likely" | "replay";
}

export function Badge({ className = "", variant = "default", ...props }: BadgeProps) {
  const baseClasses = "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold tracking-wide transition-colors";
  
  const variantClasses = {
    default: "bg-blue-600/10 text-blue-400 border border-blue-500/30",
    secondary: "bg-zinc-800 text-zinc-300 border border-zinc-700",
    destructive: "bg-rose-500/10 text-rose-400 border border-rose-500/30",
    outline: "border border-zinc-700 text-zinc-300",
    success: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30",
    warning: "bg-amber-500/10 text-amber-400 border border-amber-500/30",
    fact: "bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 uppercase font-mono text-[10px]",
    hypothesis: "bg-purple-500/15 text-purple-300 border border-purple-500/40 uppercase font-mono text-[10px]",
    likely: "bg-amber-400/10 text-amber-300 border border-amber-400/30 text-[10px] font-medium",
    replay: "bg-amber-400/20 text-amber-300 border border-amber-400/60 uppercase font-mono text-[10px] tracking-wider font-bold"
  };

  const selectedVariant = variantClasses[variant] || variantClasses.default;

  return (
    <div className={`${baseClasses} ${selectedVariant} ${className}`} {...props} />
  );
}
