#!/usr/bin/env node

/**
 * VANIK Pitchable Smoke Test Suite
 * Reference: docs/CONTRACT.md §2 & S4 Localhost Hardening
 *
 * Verifies:
 * 1. GET  /api/health                   -> 200 {"db":"ok"} (executes select 1)
 * 2. GET  /api/radar (no auth)          -> 401 {"error":"UNAUTHENTICATED"}
 * 3. POST /api/chat (demo login)        -> SSE stream emits status, tool, evidence, final (with source)
 * 4. POST /api/approvals/:id/approve    -> 409 {"error":"PAYLOAD_HASH_MISMATCH"} on wrong hash
 */

const TARGET_URL = (
  process.argv[2] ||
  process.env.TARGET_URL ||
  process.env.BASE_URL ||
  "http://localhost:3000"
).replace(/\/+$/, "");

console.log("======================================================================");
console.log(`   VANIK (वणिक्) v1.1 Smoke Test — Target: ${TARGET_URL}`);
console.log("======================================================================\n");

const results = [];

async function runCheck(step, name, fn) {
  const start = Date.now();
  try {
    const details = await fn();
    const latencyMs = Date.now() - start;
    results.push({ step, name, status: "PASS", details, latencyMs });
    console.log(`[PASS] ${step}: ${name} (${latencyMs}ms) -> ${details}`);
  } catch (err) {
    const latencyMs = Date.now() - start;
    const details = err instanceof Error ? err.message : String(err);
    results.push({ step, name, status: "FAIL", details, latencyMs });
    console.error(`[FAIL] ${step}: ${name} (${latencyMs}ms) -> ${details}`);
  }
}

async function main() {
  // 1. GET /api/health -> 200 {"db":"ok"}
  await runCheck("1. HEALTH", "GET /api/health returns 200 { db: 'ok' }", async () => {
    const res = await fetch(`${TARGET_URL}/api/health`);
    if (res.status !== 200) {
      throw new Error(`Expected HTTP 200, got ${res.status}`);
    }
    const body = await res.json();
    if (body.db !== "ok") {
      throw new Error(`Expected body.db === 'ok', got '${body.db}'`);
    }
    return `HTTP 200, db: "${body.db}", merchants: ${body.merchants ?? 1}`;
  });

  // 2. GET /api/radar (no auth) -> 401 UNAUTHENTICATED
  await runCheck("2. RADAR_AUTH", "GET /api/radar (no auth) returns 401 UNAUTHENTICATED", async () => {
    const res = await fetch(`${TARGET_URL}/api/radar`);
    if (res.status !== 401) {
      throw new Error(`Expected HTTP 401, got ${res.status}`);
    }
    const body = await res.json();
    if (body.error !== "UNAUTHENTICATED") {
      throw new Error(`Expected error 'UNAUTHENTICATED', got '${body.error}'`);
    }
    return `HTTP 401, error: "${body.error}"`;
  });

  // 3. POST /api/chat (demo login) -> SSE stream with status, tool, evidence, final (with source)
  await runCheck("3. CHAT_SSE", "POST /api/chat emits status, tool, evidence, final with source", async () => {
    const res = await fetch(`${TARGET_URL}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: "vanik_auth=demo_token",
        "x-merchant-id": "00000000-0000-0000-0000-000000000001",
      },
      body: JSON.stringify({
        message: "meri sales kam kyu ho rahi hai",
      }),
    });

    if (res.status !== 200) {
      throw new Error(`Expected HTTP 200, got ${res.status}`);
    }

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/event-stream")) {
      throw new Error(`Expected text/event-stream, got ${contentType}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    const observedTypes = new Set();
    let finalSource = null;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const jsonStr = trimmed.replace(/^data:\s*/, "");
          if (!jsonStr) continue;

          try {
            const event = JSON.parse(jsonStr);
            observedTypes.add(event.type);
            if (event.type === "final") {
              finalSource = event.source;
            }
          } catch {
            // ignore partial parse error
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    const requiredTypes = ["status", "tool", "evidence", "final"];
    const missing = requiredTypes.filter((t) => !observedTypes.has(t));
    if (missing.length > 0) {
      throw new Error(`Missing expected SSE event types: ${missing.join(", ")}`);
    }

    if (!finalSource) {
      throw new Error("Final SSE event is missing required 'source' field");
    }

    return `SSE OK (types: ${Array.from(observedTypes).join(", ")}, source: "${finalSource}")`;
  });

  // 4. POST /api/approvals/:id/approve wrong hash -> 409 PAYLOAD_HASH_MISMATCH
  await runCheck("4. APPROVAL_409", "POST /api/approvals/:id/approve with wrong hash returns 409", async () => {
    const approvalId = "30000000-0000-0000-0000-000000000001";
    const res = await fetch(`${TARGET_URL}/api/approvals/${approvalId}/approve`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: "vanik_auth=demo_token",
      },
      body: JSON.stringify({
        payloadHash: "deadbeef_tampered_payload_hash_00000000",
      }),
    });

    if (res.status !== 409) {
      throw new Error(`Expected HTTP 409, got ${res.status}`);
    }

    const body = await res.json();
    if (body.error !== "PAYLOAD_HASH_MISMATCH") {
      throw new Error(`Expected error 'PAYLOAD_HASH_MISMATCH', got '${body.error}'`);
    }

    return `HTTP 409, error: "${body.error}"`;
  });

  // Summary
  console.log("\n----------------------------------------------------------------------");
  console.log("SMOKE TEST RESULTS SUMMARY:");
  let allPass = true;
  for (const r of results) {
    const statusStr = r.status === "PASS" ? "PASS" : "FAIL";
    console.log(`  [${statusStr}] ${r.step} - ${r.name} (${r.latencyMs}ms)`);
    if (r.status !== "PASS") allPass = false;
  }
  console.log("----------------------------------------------------------------------\n");

  if (!allPass) {
    console.error("Verdict: SMOKE TEST FAILED");
    process.exitCode = 1;
  } else {
    console.log("Verdict: ALL SMOKE TESTS PASSED (100% GREEN)");
    process.exitCode = 0;
  }
}

main().catch((err) => {
  console.error("Fatal error during smoke run:", err);
  process.exitCode = 1;
});
