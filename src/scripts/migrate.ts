import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { getMigrationDb } from "../lib/db";

export async function runMigrations() {
  const sql = getMigrationDb();
  const migrationsDir = join(process.cwd(), "supabase", "migrations");
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  try {
    await sql`
      CREATE TABLE IF NOT EXISTS _vanik_migrations (
        filename text PRIMARY KEY,
        sha256 text NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `;

    const appliedRows = await sql`SELECT filename, sha256 FROM _vanik_migrations`;
    const applied = new Map<string, string>(
      appliedRows.map((r) => [String(r.filename), String(r.sha256)])
    );

    const executed: string[] = [];

    for (const file of files) {
      const content = readFileSync(join(migrationsDir, file), "utf8");
      const sha256 = createHash("sha256").update(content, "utf8").digest("hex");

      const existingHash = applied.get(file);
      if (existingHash) {
        if (existingHash !== sha256) {
          throw new Error(`Migration checksum mismatch for already-applied file: ${file}`);
        }
        continue;
      }

      await sql.begin(async (tx) => {
        await tx.unsafe(content);
        await tx`
          INSERT INTO _vanik_migrations (filename, sha256)
          VALUES (${file}, ${sha256})
        `;
      });

      executed.push(file);
    }

    return { applied: executed, totalFiles: files.length };
  } finally {
    await sql.end();
  }
}

if (typeof process !== "undefined" && process.argv[1]?.includes("migrate.ts")) {
  runMigrations()
    .then((res) => {
      console.log("[MIGRATE] Complete:", res);
      process.exit(0);
    })
    .catch((err) => {
      console.error("[MIGRATE] Error:", (err as Error).message);
      process.exit(1);
    });
}