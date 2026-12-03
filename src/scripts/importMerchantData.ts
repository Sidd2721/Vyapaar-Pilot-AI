/**
 * Merchant CSV Data Importer for VANIK (वणिक्)
 * Invoked via:
 *   npm run import-data -- <csvPath> [--store-name "..."] [--city "..."] [--category "..."]
 *
 * Invariants:
 * - Zero external CSV dependencies (hand-rolled RFC4180-lite parser)
 * - Strict Zod validation on frozen 8-column schema
 * - DPDP-safe: strips PII columns (phone, mobile, email, etc.) and stores zero PII
 * - unit_cost required for new SKUs (never invented)
 * - Idempotent on (merchant_id, reference_id) via deterministic UUID primary key
 * - All money/percentage decomposition computed exclusively by vanik-brain kernel
 * - Writes Blind Contract P2 profile to src/fixtures/userDemoProfile.json on import
 * - Appends one audit_log row per import (actor_role='data_import', action='DATA_IMPORT')
 */

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { getAdminDb } from "../lib/db";
import { formatCurrencyINR, formatPercent } from "../lib/formatters";
import { decomposeRevenue, type RevenueDecomposition } from "../lib/vanik-brain/decomposeRevenue";

export const DEMO_MERCHANT_ID = "00000000-0000-0000-0000-000000000001";
export const DEMO_OWNER_AUTH_ID = "auth-demo-owner-sharma";
export const DATA_IMPORT_ACTOR_ID = "00000000-0000-0000-0000-000000000098";

export const FROZEN_CSV_HEADERS = [
  "date",
  "sku",
  "qty",
  "unit_price",
  "unit_cost",
  "discount",
  "payment_method",
  "reference_id",
] as const;

const PAYMENT_METHODS = ["UPI", "CASH", "CARD", "CREDIT"] as const;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

const PII_COLUMN_EXACT = new Set([
  "phone",
  "phone_number",
  "phonenumber",
  "mobile",
  "mobile_number",
  "mobilenumber",
  "tel",
  "telephone",
  "contact",
  "contact_number",
  "email",
  "e_mail",
  "e-mail",
  "email_address",
  "customer_phone",
  "customer_mobile",
  "customer_email",
  "customer_name",
  "cust_name",
  "cust_phone",
  "cust_email",
  "address",
  "pan",
  "aadhaar",
  "aadhar",
  "gstin",
]);

const CsvRowInputSchema = z
  .object({
    date: z.string().trim().min(1, "date is required"),
    sku: z.string().trim().min(1, "sku is required").max(200, "sku exceeds 200 characters"),
    qty: z.string().trim().min(1, "qty is required"),
    unit_price: z.string().trim().min(1, "unit_price is required"),
    unit_cost: z.string().trim(),
    discount: z.string().trim(),
    payment_method: z.string().trim().min(1, "payment_method is required"),
    reference_id: z
      .string()
      .trim()
      .min(1, "reference_id is required")
      .max(200, "reference_id exceeds 200 characters"),
  })
  .strict();

export interface ImportTx {
  query<T extends Record<string, unknown>>(sqlText: string, params?: unknown[]): Promise<T[]>;
}

export interface ImportDbClient {
  begin<T>(fn: (tx: ImportTx) => Promise<T>): Promise<T>;
  end?: () => Promise<void>;
}

export interface RejectedRow {
  rowNumber: number;
  reason: string;
}

export interface PeriodAggregate {
  from: string;
  to: string;
  revenue: number;
  orders: number;
  aov: number;
}

export interface UserDemoProfile {
  storeName: string;
  ownerName: string;
  city: string;
  category: string;
  source: "user-import";
  updatedAt: string;
}

export interface ImportSummary {
  merchantId: string;
  sourceFile: string;
  totalRows: number;
  insertedRows: number;
  duplicateRows: number;
  rejectedCount: number;
  rejectedRows: RejectedRow[];
  strippedPiiColumns: string[];
  productsUpserted: number;
  prevPeriod: PeriodAggregate | null;
  currPeriod: PeriodAggregate | null;
  decomposition: RevenueDecomposition | null;
  profilePath: string;
  auditAction: "DATA_IMPORT";
}

export interface CliOptions {
  csvPath: string;
  storeName?: string;
  ownerName?: string;
  city?: string;
  category?: string;
  merchantId: string;
}

export function deterministicUuid(namespace: string, ...parts: string[]): string {
  const hash = createHash("sha256")
    .update(`${namespace}\0${parts.join("\0")}`, "utf8")
    .digest();
  // Set RFC 4122 version 4 and variant bits for universal UUID compatibility
  hash[6] = (hash[6]! & 0x0f) | 0x40;
  hash[8] = (hash[8]! & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function isPiiColumn(columnName: string): boolean {
  const normalized = columnName.trim().toLowerCase().replace(/[\s]+/g, "_");
  if (PII_COLUMN_EXACT.has(normalized)) {
    return true;
  }
  return (
    normalized.includes("phone") ||
    normalized.includes("mobile") ||
    normalized.includes("email") ||
    normalized.includes("e-mail") ||
    normalized.includes("aadhaar") ||
    normalized.includes("aadhar")
  );
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function parseStrictNumber(raw: string): number | null {
  if (!/^-?\d+(?:\.\d+)?$/.test(raw)) {
    return null;
  }
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function parseIsoDateToUtc(rawDate: string): { occurredAt: string; utcDay: string } | null {
  const dateOnlyMatch = ISO_DATE_ONLY_REGEX.exec(rawDate);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const utcCheck = new Date(Date.UTC(year, month - 1, day, 12, 0, 0, 0));
    if (
      utcCheck.getUTCFullYear() !== year ||
      utcCheck.getUTCMonth() + 1 !== month ||
      utcCheck.getUTCDate() !== day
    ) {
      return null;
    }
    return {
      occurredAt: utcCheck.toISOString(),
      utcDay: rawDate,
    };
  }

  if (ISO_DATETIME_REGEX.test(rawDate)) {
    const parsedMs = Date.parse(rawDate);
    if (!Number.isFinite(parsedMs)) {
      return null;
    }
    const iso = new Date(parsedMs).toISOString();
    return {
      occurredAt: iso,
      utcDay: iso.slice(0, 10),
    };
  }

  return null;
}

function addUtcDays(isoDay: string, deltaDays: number): string {
  const match = ISO_DATE_ONLY_REGEX.exec(isoDay);
  if (!match) {
    throw new Error(`Invalid UTC calendar day: ${isoDay}`);
  }
  const ms = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + deltaDays);
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Hand-rolled RFC4180-lite CSV parser.
 * Supports quoted fields, embedded commas, escaped quotes (""), CRLF/LF, and UTF-8 BOM.
 */
export function parseCsvRfc4180(
  content: string
): { header: string[]; rows: Array<{ rowNumber: number; cells: string[] }> } {
  const normalized = content.startsWith("\uFEFF") ? content.slice(1) : content;
  const records: Array<{ rowNumber: number; cells: string[] }> = [];

  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;
  let fieldStartedQuoted = false;
  let justClosedQuote = false;
  let lineNumber = 1;
  let recordStartLine = 1;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i]!;

    if (inQuotes) {
      if (ch === '"') {
        const next = normalized[i + 1];
        if (next === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
          justClosedQuote = true;
        }
      } else {
        if (ch === "\n") {
          lineNumber++;
        }
        currentField += ch;
      }
      continue;
    }

    if (justClosedQuote) {
      if (ch === ",") {
        currentRow.push(currentField);
        currentField = "";
        fieldStartedQuoted = false;
        justClosedQuote = false;
        continue;
      }
      if (ch === "\r" || ch === "\n") {
        if (ch === "\r" && normalized[i + 1] === "\n") {
          i++;
        }
        currentRow.push(currentField);
        records.push({ rowNumber: recordStartLine, cells: currentRow });
        currentRow = [];
        currentField = "";
        fieldStartedQuoted = false;
        justClosedQuote = false;
        lineNumber++;
        recordStartLine = lineNumber;
        continue;
      }
      throw new Error(`Malformed CSV quote near row ${recordStartLine}`);
    }

    if (ch === '"' && currentField.length === 0 && !fieldStartedQuoted) {
      inQuotes = true;
      fieldStartedQuoted = true;
      continue;
    }

    if (ch === ",") {
      currentRow.push(currentField);
      currentField = "";
      fieldStartedQuoted = false;
      continue;
    }

    if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && normalized[i + 1] === "\n") {
        i++;
      }
      currentRow.push(currentField);
      const isTrailingEmptyLine =
        currentRow.length === 1 && currentRow[0] === "" && i === normalized.length - 1;
      if (!isTrailingEmptyLine) {
        records.push({ rowNumber: recordStartLine, cells: currentRow });
      }
      currentRow = [];
      currentField = "";
      fieldStartedQuoted = false;
      lineNumber++;
      recordStartLine = lineNumber;
      continue;
    }

    currentField += ch;
  }

  if (inQuotes) {
    throw new Error(`Unclosed quoted field starting at row ${recordStartLine}`);
  }

  if (currentField.length > 0 || currentRow.length > 0 || fieldStartedQuoted || justClosedQuote) {
    currentRow.push(currentField);
    records.push({ rowNumber: recordStartLine, cells: currentRow });
  }

  const nonEmptyRecords = records.filter(
    (rec) => !(rec.cells.length === 1 && rec.cells[0]!.trim() === "")
  );

  if (nonEmptyRecords.length === 0) {
    throw new Error("CSV file is empty or missing header row");
  }

  const headerRecord = nonEmptyRecords[0]!;
  return {
    header: headerRecord.cells.map((c) => c.trim()),
    rows: nonEmptyRecords.slice(1),
  };
}

interface ParsedValidRow {
  rowNumber: number;
  occurredAt: string;
  utcDay: string;
  sku: string;
  qty: number;
  unitPrice: number;
  unitCost?: number;
  discount: number;
  gross: number;
  net: number;
  paymentMethod: (typeof PAYMENT_METHODS)[number];
  referenceId: string;
}

function validateRow(
  rowNumber: number,
  rawObj: Record<string, string>
): { ok: true; value: ParsedValidRow } | { ok: false; reason: string } {
  const schemaResult = CsvRowInputSchema.safeParse(rawObj);
  if (!schemaResult.success) {
    const firstIssue = schemaResult.error.issues[0];
    const detail = firstIssue
      ? `${firstIssue.path.length > 0 ? firstIssue.path.join(".") + ": " : ""}${firstIssue.message}`
      : "Schema validation failed";
    return { ok: false, reason: detail };
  }

  const data = schemaResult.data;

  const parsedDate = parseIsoDateToUtc(data.date);
  if (!parsedDate) {
    return {
      ok: false,
      reason: `Invalid ISO date "${data.date}" (expected YYYY-MM-DD or ISO-8601 timestamp)`,
    };
  }

  if (!/^\d+$/.test(data.qty)) {
    return { ok: false, reason: `Invalid qty "${data.qty}" (must be a positive integer)` };
  }
  const qty = Number(data.qty);
  if (!Number.isSafeInteger(qty) || qty < 1) {
    return { ok: false, reason: `Invalid qty "${data.qty}" (must be >= 1)` };
  }

  const unitPrice = parseStrictNumber(data.unit_price);
  if (unitPrice === null || unitPrice <= 0) {
    return { ok: false, reason: `Invalid unit_price "${data.unit_price}" (must be > 0)` };
  }

  let unitCost: number | undefined;
  if (data.unit_cost !== "") {
    const parsedCost = parseStrictNumber(data.unit_cost);
    if (parsedCost === null || parsedCost < 0) {
      return { ok: false, reason: `Invalid unit_cost "${data.unit_cost}" (must be >= 0)` };
    }
    unitCost = round2(parsedCost);
  }

  let discount = 0;
  if (data.discount !== "") {
    const parsedDiscount = parseStrictNumber(data.discount);
    if (parsedDiscount === null || parsedDiscount < 0) {
      return { ok: false, reason: `Invalid discount "${data.discount}" (must be >= 0)` };
    }
    discount = round2(parsedDiscount);
  }

  const gross = round2(qty * round2(unitPrice));
  if (discount > gross) {
    return {
      ok: false,
      reason: `discount (${discount}) exceeds gross amount (${gross})`,
    };
  }
  const net = round2(gross - discount);

  const paymentUpper = data.payment_method.toUpperCase();
  const paymentCheck = z.enum(PAYMENT_METHODS).safeParse(paymentUpper);
  if (!paymentCheck.success) {
    return {
      ok: false,
      reason: `Invalid payment_method "${data.payment_method}" (allowed: ${PAYMENT_METHODS.join("|")})`,
    };
  }

  return {
    ok: true,
    value: {
      rowNumber,
      occurredAt: parsedDate.occurredAt,
      utcDay: parsedDate.utcDay,
      sku: data.sku,
      qty,
      unitPrice: round2(unitPrice),
      unitCost,
      discount,
      gross,
      net,
      paymentMethod: paymentCheck.data,
      referenceId: data.reference_id,
    },
  };
}

export function createPostgresImportDbAdapter(): ImportDbClient {
  const sql = getAdminDb();
  return {
    async begin<T>(fn: (tx: ImportTx) => Promise<T>): Promise<T> {
      const result = await sql.begin(async (pgTx) => {
        const txAdapter: ImportTx = {
          async query<R extends Record<string, unknown>>(
            sqlText: string,
            params: unknown[] = []
          ): Promise<R[]> {
            const rows = await pgTx.unsafe<R[]>(
              sqlText,
              params as Parameters<typeof pgTx.unsafe>[1]
            );
            return Array.from(rows);
          },
        };
        return await fn(txAdapter);
      });
      return result as T;
    },
  };
}

export async function createPgliteImportDbAdapter(): Promise<ImportDbClient> {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite();
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const migrationsDir = path.resolve(currentDir, "..", "..", "supabase", "migrations");
  if (fs.existsSync(migrationsDir)) {
    const migrationFiles = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();
    for (const file of migrationFiles) {
      await db.exec(fs.readFileSync(path.join(migrationsDir, file), "utf8"));
    }
  }
  return {
    async begin<T>(fn: (tx: ImportTx) => Promise<T>): Promise<T> {
      return await db.transaction(async (pgTx) => {
        const txAdapter: ImportTx = {
          async query<R extends Record<string, unknown>>(
            sqlText: string,
            params: unknown[] = []
          ): Promise<R[]> {
            const res = await pgTx.query<R>(sqlText, params);
            return res.rows;
          },
        };
        return await fn(txAdapter);
      });
    },
    async end() {
      await db.close();
    },
  };
}

function getDefaultProfilePath(): string {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(currentDir, "..", "fixtures", "userDemoProfile.json");
}

async function queryPeriodAggregate(
  tx: ImportTx,
  merchantId: string,
  fromDay: string,
  toDay: string
): Promise<PeriodAggregate> {
  const fromIso = `${fromDay}T00:00:00.000Z`;
  const toIso = `${toDay}T23:59:59.999Z`;
  const rows = await tx.query<{ revenue: string | number; orders: string | number }>(
    `SELECT
       COALESCE(SUM(net), 0)::numeric AS revenue,
       COUNT(*)::int AS orders
     FROM transactions
     WHERE merchant_id = $1
       AND occurred_at >= $2::timestamptz
       AND occurred_at <= $3::timestamptz`,
    [merchantId, fromIso, toIso]
  );
  const revenue = Number(rows[0]?.revenue ?? 0);
  const orders = Number(rows[0]?.orders ?? 0);
  const aov = orders > 0 ? round2(revenue / orders) : 0;
  return { from: fromDay, to: toDay, revenue, orders, aov };
}

export async function importMerchantCsv(
  options: CliOptions,
  deps?: {
    db?: ImportDbClient;
    profilePath?: string;
  }
): Promise<ImportSummary> {
  const resolvedCsvPath = path.resolve(options.csvPath);
  if (!fs.existsSync(resolvedCsvPath)) {
    throw new Error(`CSV file not found: ${resolvedCsvPath}`);
  }
  const csvContent = fs.readFileSync(resolvedCsvPath, "utf8");
  const { header, rows } = parseCsvRfc4180(csvContent);

  const strippedPiiColumns: string[] = [];
  const keptIndices: Array<{ index: number; name: string }> = [];

  for (let i = 0; i < header.length; i++) {
    const col = header[i]!;
    if (isPiiColumn(col)) {
      strippedPiiColumns.push(col);
    } else {
      keptIndices.push({ index: i, name: col });
    }
  }

  const keptColNames = new Set(keptIndices.map((k) => k.name));
  const missingCols = FROZEN_CSV_HEADERS.filter((reqCol) => !keptColNames.has(reqCol));
  if (missingCols.length > 0) {
    throw new Error(
      `Missing required CSV header column(s): ${missingCols.join(", ")}. Expected: ${FROZEN_CSV_HEADERS.join(",")}`
    );
  }

  const rejectedRows: RejectedRow[] = [];
  const schemaValidRows: ParsedValidRow[] = [];

  for (const row of rows) {
    if (row.cells.length !== header.length) {
      rejectedRows.push({
        rowNumber: row.rowNumber,
        reason: `Expected ${header.length} columns, found ${row.cells.length}`,
      });
      continue;
    }

    const rawObj: Record<string, string> = {};
    for (const { index, name } of keptIndices) {
      rawObj[name] = row.cells[index] ?? "";
    }

    const validated = validateRow(row.rowNumber, rawObj);
    if (!validated.ok) {
      rejectedRows.push({ rowNumber: row.rowNumber, reason: validated.reason });
      continue;
    }
    schemaValidRows.push(validated.value);
  }

  const ownsDb = !deps?.db;
  const db = deps?.db ?? createPostgresImportDbAdapter();
  const profilePath = deps?.profilePath ?? getDefaultProfilePath();
  const sourceFile = path.basename(resolvedCsvPath);

  try {
    const dbOutcome = await db.begin(async (tx) => {
      await tx.query(`SELECT set_config('app.merchant_id', $1, true)`, [options.merchantId]);

      // Ensure merchant record exists and reflect CLI metadata when explicitly provided
      const existingMerchantRows = await tx.query<{
        id: string;
        name: string;
        city: string | null;
        category: string | null;
      }>(`SELECT id, name, city, category FROM merchants WHERE id = $1 LIMIT 1`, [
        options.merchantId,
      ]);

      const existingMerchant = existingMerchantRows[0];
      const finalStoreName =
        options.storeName ?? existingMerchant?.name ?? "Imported Kirana Store";
      const finalCity = options.city ?? existingMerchant?.city ?? "Jaipur";
      const finalCategory = options.category ?? existingMerchant?.category ?? "Grocery & Retail";
      const finalOwnerName = options.ownerName ?? "Merchant Owner";

      await tx.query(
        `INSERT INTO merchants (id, name, category, city, tz, owner_auth_id)
         VALUES ($1, $2, $3, $4, 'Asia/Kolkata', $5)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           category = EXCLUDED.category,
           city = EXCLUDED.city`,
        [options.merchantId, finalStoreName, finalCategory, finalCity, DEMO_OWNER_AUTH_ID]
      );

      // Load existing products for this merchant so existing SKUs can omit unit_cost
      const existingProducts = await tx.query<{
        id: string;
        name: string;
        category: string | null;
        unit_cost: string | number;
        sell_price: string | number;
      }>(
        `SELECT id, name, category, unit_cost, sell_price
         FROM products
         WHERE merchant_id = $1`,
        [options.merchantId]
      );

      const productMap = new Map<
        string,
        { id: string; name: string; category: string; unitCost: number; sellPrice: number }
      >();
      for (const p of existingProducts) {
        productMap.set(p.name.trim().toLowerCase(), {
          id: p.id,
          name: p.name,
          category: p.category ?? finalCategory,
          unitCost: Number(p.unit_cost),
          sellPrice: Number(p.sell_price),
        });
      }

      const productsToUpsert = new Map<
        string,
        { id: string; name: string; category: string; unitCost: number; sellPrice: number }
      >();
      const seenReferenceIds = new Set<string>();
      let csvDuplicateCount = 0;

      const txsToInsert: Array<{
        id: string;
        merchant_id: string;
        product_id: string;
        qty: number;
        gross: number;
        discount: number;
        net: number;
        payment_method: string;
        occurred_at: string;
      }> = [];

      for (const row of schemaValidRows) {
        const skuKey = row.sku.trim().toLowerCase();
        let product = productMap.get(skuKey);

        if (!product) {
          if (row.unitCost === undefined) {
            rejectedRows.push({
              rowNumber: row.rowNumber,
              reason: `unit_cost is required for new SKU "${row.sku}"`,
            });
            continue;
          }
          product = {
            id: deterministicUuid("vanik-product", options.merchantId, skuKey),
            name: row.sku.trim(),
            category: options.category ?? "Imported",
            unitCost: row.unitCost,
            sellPrice: row.unitPrice,
          };
          productMap.set(skuKey, product);
          productsToUpsert.set(product.id, product);
        } else {
          const updatedUnitCost = row.unitCost !== undefined ? row.unitCost : product.unitCost;
          if (
            updatedUnitCost !== product.unitCost ||
            row.unitPrice !== product.sellPrice ||
            (options.category && options.category !== product.category)
          ) {
            product.unitCost = updatedUnitCost;
            product.sellPrice = row.unitPrice;
            if (options.category) {
              product.category = options.category;
            }
            productsToUpsert.set(product.id, product);
          }
        }

        const refKey = row.referenceId.trim();
        if (seenReferenceIds.has(refKey)) {
          csvDuplicateCount++;
          continue;
        }
        seenReferenceIds.add(refKey);

        txsToInsert.push({
          id: deterministicUuid("vanik-tx", options.merchantId, refKey),
          merchant_id: options.merchantId,
          product_id: product.id,
          qty: row.qty,
          gross: row.gross,
          discount: row.discount,
          net: row.net,
          payment_method: row.paymentMethod,
          occurred_at: row.occurredAt,
        });
      }

      // Upsert products
      for (const prod of productsToUpsert.values()) {
        await tx.query(
          `INSERT INTO products (id, merchant_id, name, category, unit_cost, sell_price, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, true)
           ON CONFLICT (id) DO UPDATE SET
             name = EXCLUDED.name,
             category = EXCLUDED.category,
             unit_cost = EXCLUDED.unit_cost,
             sell_price = EXCLUDED.sell_price,
             is_active = true`,
          [prod.id, options.merchantId, prod.name, prod.category, prod.unitCost, prod.sellPrice]
        );
      }

      // Idempotent transaction inserts in chunks of 250
      let insertedRows = 0;
      let dbDuplicateCount = 0;

      for (let i = 0; i < txsToInsert.length; i += 250) {
        const chunk = txsToInsert.slice(i, i + 250);
        const placeholders = chunk
          .map((_, idx) => {
            const b = idx * 9;
            return `($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5}, $${b + 6}, $${b + 7}, $${b + 8}, $${b + 9})`;
          })
          .join(", ");
        const params = chunk.flatMap((r) => [
          r.id,
          r.merchant_id,
          r.product_id,
          r.qty,
          r.gross,
          r.discount,
          r.net,
          r.payment_method,
          r.occurred_at,
        ]);

        const inserted = await tx.query<{ id: string }>(
          `INSERT INTO transactions (id, merchant_id, product_id, qty, gross, discount, net, payment_method, occurred_at)
           VALUES ${placeholders}
           ON CONFLICT (id) DO NOTHING
           RETURNING id`,
          params
        );
        insertedRows += inserted.length;
        dbDuplicateCount += chunk.length - inserted.length;
      }

      const duplicateRows = csvDuplicateCount + dbDuplicateCount;

      // Determine anchor UTC calendar day from imported rows or merchant DB max occurred_at
      let anchorDay: string | null = null;
      for (const row of schemaValidRows) {
        if (!anchorDay || row.utcDay > anchorDay) {
          anchorDay = row.utcDay;
        }
      }
      if (!anchorDay) {
        const maxRows = await tx.query<{ max_day: string | null }>(
          `SELECT to_char(MAX(occurred_at) AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS max_day
           FROM transactions
           WHERE merchant_id = $1`,
          [options.merchantId]
        );
        anchorDay = maxRows[0]?.max_day ?? null;
      }

      let prevPeriod: PeriodAggregate | null = null;
      let currPeriod: PeriodAggregate | null = null;
      let decomposition: RevenueDecomposition | null = null;

      if (anchorDay) {
        const currFrom = addUtcDays(anchorDay, -6);
        const currTo = anchorDay;
        const prevFrom = addUtcDays(anchorDay, -13);
        const prevTo = addUtcDays(anchorDay, -7);

        prevPeriod = await queryPeriodAggregate(tx, options.merchantId, prevFrom, prevTo);
        currPeriod = await queryPeriodAggregate(tx, options.merchantId, currFrom, currTo);

        if (
          prevPeriod.revenue > 0 &&
          prevPeriod.orders > 0 &&
          currPeriod.revenue > 0 &&
          currPeriod.orders > 0
        ) {
          decomposition = decomposeRevenue(
            {
              revenue: prevPeriod.revenue,
              orders: prevPeriod.orders,
              aov: prevPeriod.revenue / prevPeriod.orders,
            },
            {
              revenue: currPeriod.revenue,
              orders: currPeriod.orders,
              aov: currPeriod.revenue / currPeriod.orders,
            }
          );
        }
      }

      // Append audit_log row
      const auditMeta = {
        actor: "data_import",
        sourceFile,
        total: rows.length,
        inserted: insertedRows,
        rejected: rejectedRows.length,
        duplicates: duplicateRows,
      };

      await tx.query(
        `INSERT INTO audit_log (merchant_id, actor, actor_role, action, object_type, object_id, meta, at)
         VALUES ($1, $2, 'data_import', 'DATA_IMPORT', 'transactions', $3, $4::jsonb, now())`,
        [
          options.merchantId,
          DATA_IMPORT_ACTOR_ID,
          options.merchantId,
          JSON.stringify(auditMeta),
        ]
      );

      return {
        insertedRows,
        duplicateRows,
        productsUpserted: productsToUpsert.size,
        prevPeriod,
        currPeriod,
        decomposition,
        profile: {
          storeName: finalStoreName,
          ownerName: finalOwnerName,
          city: finalCity,
          category: finalCategory,
          source: "user-import" as const,
          updatedAt: new Date().toISOString(),
        } satisfies UserDemoProfile,
      };
    });

    // Write Blind Contract P2 profile after DB transaction succeeds
    fs.mkdirSync(path.dirname(profilePath), { recursive: true });
    fs.writeFileSync(profilePath, JSON.stringify(dbOutcome.profile, null, 2) + "\n", "utf8");

    rejectedRows.sort((a, b) => a.rowNumber - b.rowNumber);

    return {
      merchantId: options.merchantId,
      sourceFile,
      totalRows: rows.length,
      insertedRows: dbOutcome.insertedRows,
      duplicateRows: dbOutcome.duplicateRows,
      rejectedCount: rejectedRows.length,
      rejectedRows,
      strippedPiiColumns,
      productsUpserted: dbOutcome.productsUpserted,
      prevPeriod: dbOutcome.prevPeriod,
      currPeriod: dbOutcome.currPeriod,
      decomposition: dbOutcome.decomposition,
      profilePath,
      auditAction: "DATA_IMPORT",
    };
  } finally {
    if (ownsDb && db.end) {
      await db.end();
    }
  }
}

export function parseCliArgs(argv: string[]): CliOptions {
  let csvPath: string | undefined;
  let storeName: string | undefined;
  let ownerName: string | undefined;
  let city: string | undefined;
  let category: string | undefined;
  let merchantId = DEMO_MERCHANT_ID;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--help" || arg === "-h") {
      throw new Error(
        'Usage: npm run import-data -- <csvPath> [--store-name "..."] [--city "..."] [--category "..."]'
      );
    }

    const readFlagValue = (flag: string): string => {
      const eqIdx = arg.indexOf("=");
      if (eqIdx !== -1) {
        return arg.slice(eqIdx + 1);
      }
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error(`Missing value for ${flag}`);
      }
      i++;
      return next;
    };

    if (arg === "--store-name" || arg.startsWith("--store-name=")) {
      storeName = readFlagValue("--store-name");
    } else if (arg === "--owner-name" || arg.startsWith("--owner-name=")) {
      ownerName = readFlagValue("--owner-name");
    } else if (arg === "--city" || arg.startsWith("--city=")) {
      city = readFlagValue("--city");
    } else if (arg === "--category" || arg.startsWith("--category=")) {
      category = readFlagValue("--category");
    } else if (arg === "--merchant-id" || arg.startsWith("--merchant-id=")) {
      merchantId = readFlagValue("--merchant-id");
      if (!UUID_REGEX.test(merchantId)) {
        throw new Error(`Invalid --merchant-id UUID: ${merchantId}`);
      }
    } else if (arg.startsWith("--")) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (!csvPath) {
      csvPath = arg;
    } else {
      throw new Error(`Unexpected positional argument: ${arg}`);
    }
  }

  if (!csvPath) {
    throw new Error(
      'Missing <csvPath>. Usage: npm run import-data -- <csvPath> [--store-name "..."] [--city "..."] [--category "..."]'
    );
  }

  return { csvPath, storeName, ownerName, city, category, merchantId };
}

function printImportReport(summary: ImportSummary): void {
  console.log(`\n[IMPORT] Source file: ${summary.sourceFile} (merchant: ${summary.merchantId})`);
  if (summary.strippedPiiColumns.length > 0) {
    console.log(
      `[IMPORT] DPDP-safe PII stripping: removed column(s) [${summary.strippedPiiColumns.join(", ")}] — zero PII stored.`
    );
  }
  console.log(
    `[IMPORT] Summary: total=${summary.totalRows}, inserted=${summary.insertedRows}, duplicates=${summary.duplicateRows}, rejected=${summary.rejectedCount}, products_upserted=${summary.productsUpserted}`
  );

  if (summary.rejectedRows.length > 0) {
    console.log("[IMPORT] Rejected rows:");
    for (const rej of summary.rejectedRows) {
      console.log(`  - Row ${rej.rowNumber}: ${rej.reason}`);
    }
  }

  if (summary.prevPeriod && summary.currPeriod) {
    console.log("\n[IMPORT] 7-Day Window Aggregates (vanik-brain kernel):");
    console.log(
      `  Prev 7d (${summary.prevPeriod.from}..${summary.prevPeriod.to}): ${summary.prevPeriod.orders} orders, ${formatCurrencyINR(summary.prevPeriod.revenue)} revenue, ${formatCurrencyINR(summary.prevPeriod.aov)} AOV`
    );
    console.log(
      `  Curr 7d (${summary.currPeriod.from}..${summary.currPeriod.to}): ${summary.currPeriod.orders} orders, ${formatCurrencyINR(summary.currPeriod.revenue)} revenue, ${formatCurrencyINR(summary.currPeriod.aov)} AOV`
    );
  }

  if (summary.decomposition) {
    const d = summary.decomposition;
    console.log("[IMPORT] decomposeRevenue() output:");
    console.log(`  Revenue Delta: ${formatPercent(d.deltaPct)}`);
    console.log(`  Orders Delta:  ${formatPercent(d.ordersDeltaPct)} (log-share: ${d.logShareOrdersPct.toFixed(1)}%)`);
    console.log(`  AOV Delta:     ${formatPercent(d.aovDeltaPct)} (log-share: ${d.logShareAovPct.toFixed(1)}%)`);
    console.log(`  Multiplicative Check: ${d.multiplicativeCheck.toFixed(6)}`);
  } else {
    console.log(
      "[IMPORT] decomposeRevenue(): skipped (requires >0 revenue and >0 orders in both prev 7d and curr 7d windows)."
    );
  }

  console.log(`\n[IMPORT] Audit log recorded: action=${summary.auditAction}, actor=data_import`);
  console.log(`[IMPORT] Demo profile written: ${path.relative(process.cwd(), summary.profilePath)}`);
  console.log("\nNext steps: restart the dev server, open /demo, ask 'meri sales kam kyu ho rahi hai?'");
}

const isDirectExecution =
  typeof process !== "undefined" &&
  typeof process.argv[1] === "string" &&
  process.argv[1].replace(/\\/g, "/").endsWith("importMerchantData.ts");

if (isDirectExecution) {
  (async () => {
    const cliOptions = parseCliArgs(process.argv.slice(2));
    const hasConfiguredDbUrl = Boolean(
      process.env.SUPABASE_DB_ADMIN_URL || process.env.DATABASE_URL
    );

    let dbOverride: ImportDbClient | undefined;
    if (!hasConfiguredDbUrl) {
      try {
        await getAdminDb().unsafe("SELECT 1");
      } catch {
        console.warn(
          "[IMPORT] Postgres not reachable on localhost:5432 and no DATABASE_URL set; running offline ephemeral PGlite mode (not persisted to Postgres)."
        );
        dbOverride = await createPgliteImportDbAdapter();
      }
    }

    const summary = await importMerchantCsv(
      cliOptions,
      dbOverride ? { db: dbOverride } : undefined
    );
    printImportReport(summary);
    process.exit(0);
  })().catch((err) => {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[IMPORT] Error: ${message}`);
    process.exit(1);
  });
}
