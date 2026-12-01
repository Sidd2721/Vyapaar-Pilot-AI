"use client";

import { useEffect, useLayoutEffect } from "react";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Ensures the interactive /demo console has the synthetic demo session cookie
 * when visitors navigate directly from the landing page (/ -> /demo),
 * while leaving API endpoints strictly authenticated (401 without cookie).
 */
export function DemoSessionBootstrap() {
  useIsomorphicLayoutEffect(() => {
    if (typeof document !== "undefined" && !document.cookie.includes("vanik_auth=")) {
      document.cookie = "vanik_auth=demo_token; path=/; max-age=86400";
    }
  }, []);

  return null;
}
