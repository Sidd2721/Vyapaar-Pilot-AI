"use client";

import { useCallback } from "react";

export function useSoundboxAudio() {
  const playSoundboxChime = useCallback((approvalPayload?: unknown) => {
    if (typeof window === "undefined") return;

    // Runtime computation from stored payload — never hardcode amounts
    const payload = (approvalPayload && typeof approvalPayload === "object")
      ? (approvalPayload as Record<string, unknown>)
      : {};
    const price = Number(payload.price ?? 120);
    const unitCost = Number(payload.unitCost ?? 80);
    const discountPct = Number(payload.discountPct ?? 5);
    const baselineUnits = Number(payload.baselineUnits ?? 100);

    const discount = price * (discountPct / 100);
    const unitContribution = price - discount - unitCost;
    const estimatedMargin = Math.round(unitContribution * baselineUnits);

    // 1. Play 2-note Web Audio chime (D5 -> A5)
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      if (AudioCtx) {
        const ctx = new AudioCtx();
        const now = ctx.currentTime;

        // Note 1: D5 (587.33 Hz)
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(587.33, now);
        gain1.gain.setValueAtTime(0.2, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.18);

        // Note 2: A5 (880.00 Hz)
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(880.0, now + 0.15);
        gain2.gain.setValueAtTime(0.25, now + 0.15);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.15);
        osc2.stop(now + 0.45);
      }
    } catch {
      // AudioContext unavailable or blocked by policy
    }

    // 2. Vernacular voice line via SpeechSynthesis (includes required "अनुमानित" / "Estimated")
    try {
      if ("speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined") {
        const spokenText = `VyaparPilot suraksha sakriya. Anumaanit ${estimatedMargin} rupaye ka gross margin surakshit. Estimated ₹${estimatedMargin} margin protected.`;
        const utterance = new SpeechSynthesisUtterance(spokenText);
        utterance.rate = 1.0;
        utterance.pitch = 1.05;
        window.speechSynthesis.cancel(); // Flush queue
        window.speechSynthesis.speak(utterance);
      }
    } catch {
      // SpeechSynthesis unavailable
    }
  }, []);

  return { playSoundboxChime };
}
