import postgres from "postgres";

/**
 * DB Client Configuration for VANIK
 * Reference: docs/CONTRACT.md §1, §2, §8
 *
 * Invariants:
 * - Pool connects with { prepare: false } (required by Supabase transaction pooler)
 * - LLM/tool path connects using SELECT-only role (analytics_readonly)
 * - Every request sets `app.merchant_id` before querying
 */

let readonlySql: postgres.Sql | null = null;
let adminSql: postgres.Sql | null = null;

export const POOL_MAX = 4; // Within 3-5 connections per instance for serverless pool hygiene

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertValidMerchantId(merchantId: string): void {
  if (!merchantId || !UUID_REGEX.test(merchantId)) {
    throw new Error("Invalid or missing merchantId for RLS context");
  }
}

export function getReadonlyDb(): postgres.Sql {
  if (readonlySql) {
    return readonlySql;
  }

  const url = process.env.DATABASE_URL || "postgres://analytics_readonly:postgres@localhost:5432/postgres";
  readonlySql = postgres(url, {
    prepare: false,
    max: POOL_MAX,
    idle_timeout: 20,
    connect_timeout: 2,
  });

  return readonlySql;
}

export function getAdminDb(): postgres.Sql {
  if (adminSql) {
    return adminSql;
  }

  // Admin DB is used ONLY by the Action Engine for approvals and audit_log writes
  const url =
    process.env.SUPABASE_DB_ADMIN_URL ||
    process.env.DATABASE_URL?.replace(/analytics_readonly:[^@]+@/, "postgres:postgres@") ||
    process.env.DATABASE_URL ||
    "postgres://postgres:postgres@localhost:5432/postgres";

  adminSql = postgres(url, {
    prepare: false,
    max: POOL_MAX,
    idle_timeout: 20,
    connect_timeout: 2,
  });

  return adminSql;
}

/**
 * Direct/session-mode DB connection for migrations ONLY (port 5432).
 * Never uses transaction pooler port 6543.
 */
export function getMigrationDb(): postgres.Sql {
  const url = process.env.MIGRATION_DATABASE_URL;
  if (!url) {
    throw new Error("MIGRATION_DATABASE_URL is required for migrations (direct session port 5432)");
  }
  if (/:6543(\/|\?|$)/.test(url)) {
    throw new Error("MIGRATION_DATABASE_URL must use direct/session port 5432, never pooler port 6543");
  }

  return postgres(url, {
    max: 1,
    idle_timeout: 20,
    connect_timeout: 15,
  });
}

/**
 * Executes a callback within a single transaction where `app.merchant_id` is set locally.
 * Guarantees fail-closed RLS isolation for all queries executed within the transaction.
 */
export async function withMerchantContext<T>(
  merchantId: string,
  callback: (sql: postgres.TransactionSql) => Promise<T>,
  useAdmin = false
): Promise<T> {
  assertValidMerchantId(merchantId);
  const db = useAdmin ? getAdminDb() : getReadonlyDb();

  const result = await db.begin(async (tx) => {
    await tx`SELECT set_config('app.merchant_id', ${merchantId}, true)`;
    return await callback(tx);
  });

  return result as T;
}
