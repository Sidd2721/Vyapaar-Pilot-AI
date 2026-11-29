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
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
