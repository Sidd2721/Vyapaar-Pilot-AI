import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VyaparPilot AI — Explainable Merchant Copilot",
  description: "Explainable agentic AI assistant for Paytm merchants, powered by the VANIK trust engine. Zero LLM math, audited evidence graph, human-in-the-loop approvals."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#050814] text-slate-100 antialiased font-sans selection:bg-[#CCFF00] selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
