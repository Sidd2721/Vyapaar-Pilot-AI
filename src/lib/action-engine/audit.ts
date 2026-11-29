import type postgres from "postgres";
import { getAdminDb, withMerchantContext } from "../db";

const DEFAULT_MERCHANT_ID = "00000000-0000-0000-0000-000000000001";
const DEFAULT_ACTOR_ID = "00000000-0000-0000-0000-000000000099";
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface AuditLogRow {
  id?: number;
  merchantId?: string;
  actor: string;
  actorRole: string;
  action: string;
  objectType: string;
  objectId: string;
  meta?: Record<string, unknown>;
  at?: string;
}

const memoryAuditLogs: AuditLogRow[] = [];

export async function appendAuditLog(
  entry: {
    merchantId?: string;
    actor: string;
    actorRole: string;
    action: string;
    objectType: string;
    objectId: string;
    meta?: Record<string, unknown>;
  },
  tx?: postgres.TransactionSql
): Promise<void> {
  const merchantId = entry.merchantId && UUID_REGEX.test(entry.merchantId)
    ? entry.merchantId
    : DEFAULT_MERCHANT_ID;
  const actor = UUID_REGEX.test(entry.actor) ? entry.actor : DEFAULT_ACTOR_ID;

  // Always record into in-memory store for offline/unit test resilience
  memoryAuditLogs.unshift({
    id: memoryAuditLogs.length + 1,
    merchantId,
    actor,
    actorRole: entry.actorRole,
    action: entry.action,
    objectType: entry.objectType,
    objectId: entry.objectId,
    meta: entry.meta,
    at: new Date().toISOString(),
  });

  try {
    const sql = tx ?? getAdminDb();
    await sql`
      INSERT INTO audit_log (merchant_id, actor, actor_role, action, object_type, object_id, meta, at)
      VALUES (
        ${merchantId},
        ${actor},
        ${entry.actorRole},
        ${entry.action},
        ${entry.objectType},
        ${entry.objectId},
        ${JSON.stringify(entry.meta ?? {})}::jsonb,
        now()
      )
    `;
  } catch (err) {
    if (tx) {
      throw err;
    }
    console.warn(`[audit] Offline / simulated audit log write: ${(err as Error).message}`);
  }
}

export async function getRecentAuditLogs(
  merchantId: string = DEFAULT_MERCHANT_ID,
  limit: number = 50
): Promise<AuditLogRow[]> {
  let dbReachable = false;
  let result: AuditLogRow[] = [];

  try {
    result = await withMerchantContext(merchantId, async (tx) => {
      dbReachable = true;
      const rows = await tx`
        SELECT
          id,
          actor,
          actor_role as "actorRole",
          action,
          object_type as "objectType",
          object_id as "objectId",
          meta,
          at
        FROM audit_log
        ORDER BY id DESC
        LIMIT ${limit}
      `;

      return rows.map((r) => ({
        id: Number(r.id),
        actor: r.actor,
        actorRole: r.actorRole,
        action: r.action,
        objectType: r.objectType,
        objectId: r.objectId,
        meta: r.meta,
        at: new Date(r.at).toISOString(),
      }));
    });
    return result;
  } catch (err) {
    if (dbReachable) {
      throw err;
    }
    console.warn(`[audit] DB fallback for audit log: ${(err as Error).message}`);
    const filteredMemory = memoryAuditLogs.filter(
      (r) => !r.merchantId || r.merchantId === merchantId
    );
    if (filteredMemory.length > 0) {
      return filteredMemory.slice(0, limit);
    }
    return [
      {
        id: 1,
        actor: DEFAULT_ACTOR_ID,
        actorRole: "system",
        action: "SEED_INITIALIZE",
        objectType: "merchants",
        objectId: DEFAULT_MERCHANT_ID,
        meta: { version: "v1.1", scenarios: 3 },
        at: new Date().toISOString(),
      },
    ];
  }
}
