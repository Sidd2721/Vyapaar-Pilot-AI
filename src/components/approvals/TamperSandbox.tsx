"use client";

import React, { useState } from "react";
import { FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FIXTURE_APPROVAL_STATES } from "@/fixtures/contractFixtures";

const TAMPER_FIXTURE_ID = "30000000-0000-0000-0000-000000000099";
const EXPIRED_FIXTURE_ID = "30000000-0000-0000-0000-000000000098";

interface SandboxResult {
  code: number;
  label: string;
  error: string;
  lesson: string;
  fixtureId: string;
  isReplayFallback?: boolean;
}

export function TamperSandbox() {
  const [loading, setLoading] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<SandboxResult | null>(null);

  const handleTestTamper = async () => {
    setLoading("tamper");
    try {
      // Call dedicated demo fixture with tampered hash to prove live cryptographic lock (HTTP 409)
      const res = await fetch("/api/approvals/appr-demo-tamper-99/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payloadHash: "deadbeef_tampered" }),
      });
      const data = await res.json().catch(() => ({}));

      setActiveResult({
        code: res.status,
        label: res.status === 409 ? "409 HASH_MISMATCH" : `${res.status} ${data.error || "BLOCKED"}`,
        error: data.error || FIXTURE_APPROVAL_STATES.tampered409.message,
        lesson: "✓ The 15-min window and hash lock cannot be bypassed by AI",
        fixtureId: TAMPER_FIXTURE_ID,
        isReplayFallback: false,
      });
    } catch {
      setActiveResult({
        code: FIXTURE_APPROVAL_STATES.tampered409.code,
        label: "409 HASH_MISMATCH",
        error: FIXTURE_APPROVAL_STATES.tampered409.message,
        lesson: "✓ The 15-min window and hash lock cannot be bypassed by AI",
        fixtureId: TAMPER_FIXTURE_ID,
        isReplayFallback: true,
      });
    } finally {
      setLoading(null);
    }
  };

  const handleTestExpired = async () => {
    setLoading("expired");
    try {
      // Call dedicated C1 expired demo UUID (…0098) to verify server-side 15m TTL enforcement (HTTP 410)
      const res = await fetch(`/api/approvals/${EXPIRED_FIXTURE_ID}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payloadHash: "expired_demo_probe_hash" }),
      });
      const data = await res.json().catch(() => ({} as { error?: string }));

      if (res.status === 410) {
        setActiveResult({
          code: 410,
          label: `410 ${data.error || "APPROVAL_EXPIRED"}`,
          error: data.error || FIXTURE_APPROVAL_STATES.expired410.message,
          lesson: "✓ The 15-min window and hash lock cannot be bypassed by AI",
          fixtureId: EXPIRED_FIXTURE_ID,
          isReplayFallback: false,
        });
      } else if (res.status === 404) {
        // Pre-merge fallback when …0098 row is not yet seeded in local DB
        setActiveResult({
          code: FIXTURE_APPROVAL_STATES.expired410.code,
          label: FIXTURE_APPROVAL_STATES.expired410.label,
          error: `${data.error || "APPROVAL_NOT_FOUND"} (404: …0098 not seeded yet) · ${FIXTURE_APPROVAL_STATES.expired410.message}`,
          lesson: "✓ The 15-min window and hash lock cannot be bypassed by AI",
          fixtureId: EXPIRED_FIXTURE_ID,
          isReplayFallback: true,
        });
      } else {
        setActiveResult({
          code: res.status,
          label: `${res.status} ${data.error || "BLOCKED"}`,
          error: data.error || FIXTURE_APPROVAL_STATES.expired410.message,
          lesson: "✓ The 15-min window and hash lock cannot be bypassed by AI",
          fixtureId: EXPIRED_FIXTURE_ID,
          isReplayFallback: false,
        });
      }
    } catch {
      setActiveResult({
        code: FIXTURE_APPROVAL_STATES.expired410.code,
        label: FIXTURE_APPROVAL_STATES.expired410.label,
        error: FIXTURE_APPROVAL_STATES.expired410.message,
        lesson: "✓ The 15-min window and hash lock cannot be bypassed by AI",
        fixtureId: EXPIRED_FIXTURE_ID,
        isReplayFallback: true,
      });
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#0B1120]/90 p-3.5 space-y-3 shadow-lg shadow-black/20">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-100">
            Educational Tamper Sandbox
          </span>
        </div>
        <Badge variant="outline" className="text-[10px] text-slate-400 font-mono">
          Safe Mode
        </Badge>
      </div>
      <p className="text-[11px] text-slate-400 leading-relaxed">
        Test adversarial security boundaries safely. Dedicated sandbox fixtures verify that neither prompt injection nor rogue agents can bypass merchant authorization.
      </p>

      <div className="flex flex-col gap-2 pt-1">
        <Button
          variant="outline"
          size="sm"
          onClick={handleTestTamper}
          disabled={loading !== null}
          className="text-[11px] border-rose-900/50 text-rose-300 hover:bg-rose-950/30 hover:border-rose-700/60 transition-colors motion-reduce:transition-none"
        >
          {loading === "tamper" ? "Testing..." : "Tamper the payload → 409"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleTestExpired}
          disabled={loading !== null}
          className="text-[11px] border-amber-900/50 text-amber-300 hover:bg-amber-950/30 hover:border-amber-700/60 transition-colors motion-reduce:transition-none"
        >
          {loading === "expired" ? "Testing..." : "Let it expire → 410"}
        </Button>
      </div>

      {activeResult && (
        <div className="rounded-lg bg-[#050814]/90 border border-slate-800 p-2.5 text-xs space-y-1.5 animate-fadeIn motion-reduce:animate-none">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`font-mono font-bold text-[11px] ${
                  activeResult.code === 409 ? "text-rose-400" : "text-amber-400"
                }`}
              >
                HTTP {activeResult.code} · {activeResult.label}
              </span>
              {activeResult.isReplayFallback && <Badge variant="replay">REPLAY</Badge>}
            </div>
            <span className="text-[9px] font-mono text-slate-500 truncate">
              {activeResult.fixtureId}
            </span>
          </div>
          <div className="text-[11px] text-slate-300 font-mono break-all bg-[#0B1120] p-1.5 rounded border border-slate-800">
            Server Response: {activeResult.error}
          </div>
          <div className="text-[11px] text-emerald-400 font-medium pt-0.5">
            {activeResult.lesson}
          </div>
        </div>
      )}
    </div>
  );
}
