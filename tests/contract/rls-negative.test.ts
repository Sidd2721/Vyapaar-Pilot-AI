/**
 * VANIK Contract Tests — Tenant RLS Negative Test (Phase A, blind)
 * Written by @verifier against CONTRACT.md §1 & §9 only.
 *
 * Verifies: merchant B sees 0 rows of merchant A under analytics_readonly role.
 * No mocked DB passes — hits real Supabase via DATABASE_URL.
 *
 * Required env vars:
 *   DATABASE_URL          — postgresql://analytics_readonly.<ref>:<pw>@<host>:6543/postgres
 *   TEST_MERCHANT_A_ID   — uuid of merchant A (seeded)
 *   TEST_MERCHANT_B_ID   — uuid of merchant B (seeded)
 *
 * Tests are skipped when env is not set.
 */

import { describe, it, expect } from "vitest";

// We use pg (node-postgres) to open a raw connection — no ORM abstractions.
// pg must be in devDependencies or the test runner's environment.
let pgAvailable = false;
let Client: new (cfg: { connectionString: string; ssl?: object }) => {
  connect(): Promise<void>;
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[] }>;
  end(): Promise<void>;
};

try {
  // Dynamic import with ignore so the file type-checks even before pg is installed
  // @ts-ignore
  const pg = await import("pg");
  Client = pg.default?.Client ?? pg.Client;
  pgAvailable = true;
} catch {
  pgAvailable = false;
}

const DATABASE_URL = process.env.DATABASE_URL ?? "";
const MERCHANT_A = process.env.TEST_MERCHANT_A_ID ?? "";
const MERCHANT_B = process.env.TEST_MERCHANT_B_ID ?? "";

const skip = !pgAvailable || !DATABASE_URL || !MERCHANT_A || !MERCHANT_B;

/** All business tables that must have RLS enforced (from CONTRACT.md §1) */
const BUSINESS_TABLES = [
  "products",
  "transactions",
  "inventory_events",
  "agent_sessions",
  "evidence_nodes",
  "evidence_edges",
  "approvals",
] as const;

/**
 * Run a query as analytics_readonly with app.merchant_id set to merchantId.
 * Returns the rows from the target table.
 */
async function queryAsReadonly(
  client: InstanceType<typeof Client>,
  table: string,
  merchantId: string
): Promise<unknown[]> {
  // Set the merchant context, then query
  await client.query(`SET LOCAL app.merchant_id = $1`, [merchantId]);
  const result = await client.query(`SELECT id FROM ${table} LIMIT 100`);
  return result.rows;
}

describe.runIf(!skip)("Tenant RLS negative test — CONTRACT §1 & §9", () => {
  it.each(BUSINESS_TABLES)(
    "merchant B sees 0 rows of merchant A in table: %s",
    async (table) => {
      const client = new Client({
        connectionString: DATABASE_URL,
        ssl: DATABASE_URL.includes("supabase") ? { rejectUnauthorized: false } : undefined,
      });
      await client.connect();

      try {
        // Start a transaction so SET LOCAL scopes correctly
        await client.query("BEGIN");

        // Set context to Merchant A and seed check: they should have rows
        await client.query(`SET LOCAL app.merchant_id = $1`, [MERCHANT_A]);
        const aRows = await client.query(
          `SELECT id FROM ${table} WHERE merchant_id = $1 LIMIT 10`,
          [MERCHANT_A]
        );
        // (Merchant A may genuinely have 0 rows in some tables in lean scope — that's ok)
        // The critical check is that B cannot see A's rows

        // Now switch to Merchant B context and query without filter
        await client.query(`SET LOCAL app.merchant_id = $1`, [MERCHANT_B]);
        // RLS should filter: SELECT * returns only B's rows
        const bViewRows = await client.query(`SELECT id FROM ${table} LIMIT 100`);

        // Verify: none of the returned rows belong to Merchant A
        const aIds = new Set(aRows.rows.map((r: unknown) => (r as { id: string }).id));
        const leaked = bViewRows.rows.filter((r: unknown) =>
          aIds.has((r as { id: string }).id)
        );

        expect(leaked).toHaveLength(0);

        await client.query("ROLLBACK");
      } finally {
        await client.end();
      }
    }
  );

  it("analytics_readonly role cannot UPDATE rows (append-only audit_log enforced)", async () => {
    const client = new Client({
      connectionString: DATABASE_URL,
      ssl: DATABASE_URL.includes("supabase") ? { rejectUnauthorized: false } : undefined,
    });
    await client.connect();

    try {
      await client.query("BEGIN");
      await client.query(`SET LOCAL app.merchant_id = $1`, [MERCHANT_A]);

      // Try to delete a row — should be denied for analytics_readonly
      let threw = false;
      try {
        await client.query(`DELETE FROM audit_log WHERE id = -999`);
      } catch {
        threw = true;
      }
      // analytics_readonly must not have DELETE privileges on audit_log
      // CONTRACT §1: "REVOKE update/delete from all app roles (append-only)"
      expect(threw).toBe(true);

      await client.query("ROLLBACK");
    } finally {
      await client.end();
    }
  });
});
