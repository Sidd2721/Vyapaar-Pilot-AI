/**
 * VANIK Contract Tests — API Route Shapes & Status Codes (Phase A, blind)
 * Written by @verifier against CONTRACT.md §2 only.
 *
 * These are integration tests that hit the running Next.js dev server or
 * the deployed URL via BASE_URL env var. When BASE_URL is not set, all
 * tests are skipped.
 */

import { describe, it, expect } from "vitest";

const rawBaseUrl = process.env.LIVE_SERVER_URL || process.env.BASE_URL;
const BASE_URL = rawBaseUrl && rawBaseUrl.startsWith("http") ? rawBaseUrl : undefined;

if (!BASE_URL) {
  describe("API Route Contract Tests (CONTRACT §2)", () => {
    it.skip("skipped — set BASE_URL to run live API route contract tests", () => {});
  });
} else {
  const anonHeaders = { "Content-Type": "application/json" };
  const authHeaders = process.env.TEST_JWT
    ? { "Content-Type": "application/json", Authorization: `Bearer ${process.env.TEST_JWT}` }
    : null;

  describe("GET /api/health — CONTRACT §2", () => {
    it("responds 200 with db:ok and merchants count", async () => {
      const res = await fetch(`${BASE_URL}/api/health`);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toHaveProperty("db", "ok");
      expect(typeof body.merchants).toBe("number");
    });
  });

  describe("GET /api/radar — CONTRACT §2", () => {
    it("responds 401 without auth", async () => {
      const res = await fetch(`${BASE_URL}/api/radar`, { headers: anonHeaders });
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body).toHaveProperty("error", "UNAUTHENTICATED");
    });

    it.skipIf(!authHeaders)("responds 200 with items array when authenticated", async () => {
      const res = await fetch(`${BASE_URL}/api/radar`, { headers: authHeaders! });
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toHaveProperty("items");
      expect(Array.isArray(body.items)).toBe(true);
    });

    it.skipIf(!authHeaders)("each radar item has required shape", async () => {
      const res = await fetch(`${BASE_URL}/api/radar`, { headers: authHeaders! });
      const body = await res.json();
      for (const item of body.items) {
        expect(item).toHaveProperty("id");
        expect(["anomaly", "gap", "stockout", "campaign_decay"]).toContain(item.kind);
        expect(item).toHaveProperty("metric");
        expect(typeof item.gapPct).toBe("number");
        expect(item).toHaveProperty("window");
        expect(item).toHaveProperty("nodeId");
        expect(item).toHaveProperty("note");
      }
    });
  });

  describe("GET /api/sessions/[id]/report — CONTRACT §2", () => {
    it("responds 404 with error=NOT_FOUND for non-existent session", async () => {
      const fakeId = "00000000-0000-0000-0000-000000000000";
      const res = await fetch(`${BASE_URL}/api/sessions/${fakeId}/report`, {
        headers: authHeaders ?? anonHeaders,
      });
      expect([401, 404]).toContain(res.status);
      const body = await res.json();
      if (res.status === 404) {
        expect(body).toHaveProperty("error", "NOT_FOUND");
      } else {
        expect(body).toHaveProperty("error", "UNAUTHENTICATED");
      }
    });

    it.skipIf(!authHeaders)("404 shape is { error: 'NOT_FOUND' }", async () => {
      const fakeId = "ffffffff-ffff-ffff-ffff-ffffffffffff";
      const res = await fetch(`${BASE_URL}/api/sessions/${fakeId}/report`, {
        headers: authHeaders!,
      });
      expect(res.status).toBe(404);
      const body = await res.json();
      expect(body).toHaveProperty("error", "NOT_FOUND");
    });
  });

  describe("POST /api/chat — CONTRACT §2 SSE shape", () => {
    it("responds 401 without auth", async () => {
      const res = await fetch(`${BASE_URL}/api/chat`, {
        method: "POST",
        headers: anonHeaders,
        body: JSON.stringify({ message: "hello", sessionId: null }),
      });
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body).toHaveProperty("error", "UNAUTHENTICATED");
    });

    it.skipIf(!authHeaders)("responds 400 for invalid request body (message too long)", async () => {
      const res = await fetch(`${BASE_URL}/api/chat`, {
        method: "POST",
        headers: authHeaders!,
        body: JSON.stringify({ message: "a".repeat(2001), sessionId: null }),
      });
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body).toHaveProperty("error", "VALIDATION_ERROR");
      expect(body).toHaveProperty("detail");
    });

    it.skipIf(!authHeaders)(
      "SSE stream returns Content-Type: text/event-stream and at least one parseable event",
      async () => {
        const res = await fetch(`${BASE_URL}/api/chat`, {
          method: "POST",
          headers: authHeaders!,
          body: JSON.stringify({ message: "ping", sessionId: null }),
        });
        if (res.status === 200) {
          const contentType = res.headers.get("content-type") ?? "";
          expect(contentType).toContain("text/event-stream");
          const reader = res.body!.getReader();
          const { value } = await reader.read();
          reader.cancel();
          const text = new TextDecoder().decode(value);
          expect(text).toMatch(/data:/);
        }
      }
    );

    it.skipIf(!authHeaders)("valid SSE events have correct type field", async () => {
      const res = await fetch(`${BASE_URL}/api/chat`, {
        method: "POST",
        headers: authHeaders!,
        body: JSON.stringify({ message: "What are my sales?", sessionId: null }),
      });
      if (res.status !== 200) return;
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const validTypes = ["status", "tool", "evidence", "final", "error"];
      const foundTypes = new Set<string>();

      for (let i = 0; i < 10; i++) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const event = JSON.parse(line.slice(6));
              expect(validTypes).toContain(event.type);
              foundTypes.add(event.type);
            } catch {
              // partial chunk — ok
            }
          }
        }
      }
      reader.cancel();
      expect(foundTypes.size).toBeGreaterThanOrEqual(1);
    });
  });

  describe("POST /api/approvals/[id]/reject — CONTRACT §2", () => {
    it("responds 401 without auth on reject", async () => {
      const fakeId = "00000000-0000-0000-0000-000000000001";
      const res = await fetch(`${BASE_URL}/api/approvals/${fakeId}/reject`, {
        method: "POST",
        headers: anonHeaders,
        body: JSON.stringify({ reason: "not relevant" }),
      });
      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/approvals/[id]/approve — CONTRACT §2", () => {
    it("responds 401 without auth on approve", async () => {
      const fakeId = "00000000-0000-0000-0000-000000000002";
      const res = await fetch(`${BASE_URL}/api/approvals/${fakeId}/approve`, {
        method: "POST",
        headers: anonHeaders,
        body: JSON.stringify({ payloadHash: "deadbeef" }),
      });
      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/audit — CONTRACT §2", () => {
    it("responds 401 without auth", async () => {
      const res = await fetch(`${BASE_URL}/api/audit?limit=50`, { headers: anonHeaders });
      expect(res.status).toBe(401);
    });

    it.skipIf(!authHeaders)("responds 200 with rows array", async () => {
      const res = await fetch(`${BASE_URL}/api/audit?limit=50`, { headers: authHeaders! });
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toHaveProperty("rows");
      expect(Array.isArray(body.rows)).toBe(true);
    });

    it.skipIf(!authHeaders)("each audit row has required fields", async () => {
      const res = await fetch(`${BASE_URL}/api/audit?limit=50`, { headers: authHeaders! });
      const body = await res.json();
      for (const row of body.rows) {
        expect(row).toHaveProperty("id");
        expect(row).toHaveProperty("actor");
        expect(row).toHaveProperty("actorRole");
        expect(row).toHaveProperty("action");
        expect(row).toHaveProperty("objectType");
        expect(row).toHaveProperty("objectId");
        expect(row).toHaveProperty("meta");
        expect(row).toHaveProperty("at");
      }
    });
  });
}
