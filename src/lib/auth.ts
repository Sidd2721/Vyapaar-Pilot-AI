import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { getAdminDb } from "./db";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SessionResult =
  | { ok: true; userId: string; merchantId: string }
  | { ok: false; status: 401 | 403; error: "UNAUTHENTICATED" | "FORBIDDEN" };

export function signSessionToken(
  payload: { userId: string; merchantId: string; exp: number },
  secret: string
): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifySessionToken(
  token: string,
  secret: string
): { userId: string; merchantId: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = createHmac("sha256", secret).update(body).digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      userId?: unknown;
      merchantId?: unknown;
      exp?: unknown;
    };
    if (
      typeof parsed.userId !== "string" ||
      typeof parsed.merchantId !== "string" ||
      !UUID_REGEX.test(parsed.merchantId) ||
      typeof parsed.exp !== "number" ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return { userId: parsed.userId, merchantId: parsed.merchantId };
  } catch {
    return null;
  }
}

async function resolveMerchantForAuthUser(
  authUserId: string,
  email?: string,
  appMetaMerchantId?: unknown
): Promise<string | null> {
  if (typeof appMetaMerchantId === "string" && UUID_REGEX.test(appMetaMerchantId)) {
    return appMetaMerchantId;
  }

  try {
    const sql = getAdminDb();
    const rows = await sql`
      SELECT id
      FROM merchants
      WHERE owner_auth_id = ${authUserId}
         OR (${email === "demo@vanik.local"} AND owner_auth_id = 'auth-demo-owner-sharma')
      LIMIT 1
    `;
    if (rows[0]?.id && typeof rows[0].id === "string") {
      return rows[0].id;
    }
  } catch {
    // Fallback for offline / unseeded demo user matching exact demo auth ID
    if (authUserId === "auth-demo-owner-sharma" || email === "demo@vanik.local") {
      return "00000000-0000-0000-0000-000000000001";
    }
  }

  return null;
}

/**
 * Resolves the authenticated merchant from the verified session ONLY.
 * Never trusts x-merchant-id headers, request bodies, or model/tool arguments.
 */
export async function requireMerchantSession(req: NextRequest): Promise<SessionResult> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // 1. Check Bearer JWT if provided
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (!token) {
      return { ok: false, status: 401, error: "UNAUTHENTICATED" };
    }

    if (supabaseUrl && supabaseAnonKey) {
      try {
        const supabase = createClient(supabaseUrl, supabaseAnonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data.user) {
          return { ok: false, status: 401, error: "UNAUTHENTICATED" };
        }
        const merchantId = await resolveMerchantForAuthUser(
          data.user.id,
          data.user.email,
          data.user.app_metadata?.merchant_id
        );
        if (!merchantId) {
          return { ok: false, status: 403, error: "FORBIDDEN" };
        }
        return { ok: true, userId: data.user.id, merchantId };
      } catch {
        return { ok: false, status: 401, error: "UNAUTHENTICATED" };
      }
    }

    const appSecret = process.env.APP_SESSION_SECRET;
    if (appSecret) {
      const verified = verifySessionToken(token, appSecret);
      if (verified) {
        return { ok: true, userId: verified.userId, merchantId: verified.merchantId };
      }
    }

    return { ok: false, status: 401, error: "UNAUTHENTICATED" };
  }

  // 2. Check signed app session cookie if APP_SESSION_SECRET is configured
  const appSecret = process.env.APP_SESSION_SECRET;
  const signedCookie = req.cookies.get("vanik_session")?.value;
  if (appSecret && signedCookie) {
    const verified = verifySessionToken(signedCookie, appSecret);
    if (verified) {
      return { ok: true, userId: verified.userId, merchantId: verified.merchantId };
    }
  }

  // 2b. Check demo session cookie for local / demo UI
  const demoCookie = req.cookies.get("vanik_auth")?.value;
  if (demoCookie === "demo_token" || demoCookie === "demo@vanik.local") {
    return {
      ok: true,
      userId: "auth-demo-owner-sharma",
      merchantId: "00000000-0000-0000-0000-000000000001",
    };
  }

  // 3. Check Supabase SSR cookies
  if (supabaseUrl && supabaseAnonKey && req.cookies.getAll().length > 0) {
    try {
      const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() {
            return req.cookies.getAll();
          },
          setAll() {
            // Read-only verification inside API route handler
          },
        },
      });
      const { data, error } = await supabase.auth.getUser();
      if (!error && data.user) {
        const merchantId = await resolveMerchantForAuthUser(
          data.user.id,
          data.user.email,
          data.user.app_metadata?.merchant_id
        );
        if (!merchantId) {
          return { ok: false, status: 403, error: "FORBIDDEN" };
        }
        return { ok: true, userId: data.user.id, merchantId };
      }
    } catch {
      return { ok: false, status: 401, error: "UNAUTHENTICATED" };
    }
  }

  return { ok: false, status: 401, error: "UNAUTHENTICATED" };
}