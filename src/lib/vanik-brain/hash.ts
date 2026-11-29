/**
 * Canonical JSON serialization & SHA-256 Hash Generation.
 * Keys sorted lexicographically, no whitespace, separators `,`/`:`.
 * Reference: docs/CONTRACT.md §1 line 43 & §5 (Invariant 7)
 */

import { createHash } from "node:crypto";

export function canonicalizeJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    const items = value.map((item) => canonicalizeJson(item));
    return `[${items.join(",")}]`;
  }

  const record = value as Record<string, unknown>;
  const sortedKeys = Object.keys(record).sort();
  const entries = sortedKeys.map((key) => {
    const serializedKey = JSON.stringify(key);
    const serializedValue = canonicalizeJson(record[key]);
    return `${serializedKey}:${serializedValue}`;
  });

  return `{${entries.join(",")}}`;
}

export function canonicalPayloadHash(payload: unknown): string {
  const canonicalStr = canonicalizeJson(payload);
  return createHash("sha256").update(canonicalStr, "utf8").digest("hex");
}
