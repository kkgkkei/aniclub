import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/** Load .env.local (DATABASE_URL etc.) when the variable is not already set. Values are never printed. */
function loadEnvLocal() {
  const file = path.join(process.cwd(), ".env.local");
  if (process.env.DATABASE_URL || !existsSync(file)) return;
  for (const raw of readFileSync(file, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim().replace(/^export\s+/, "");
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith("'") && value.endsWith("'")) || (value.startsWith('"') && value.endsWith('"'))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}
loadEnvLocal();

// Neon hosts: talk over HTTPS instead of TCP 5432 (unless ANICLUB_DB_HTTP=0 forces TCP).
try {
  const host = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL).hostname : "";
  if (host.endsWith(".neon.tech") && process.env.ANICLUB_DB_HTTP !== "0") process.env.ANICLUB_DB_HTTP = "1";
} catch {
  // leave as is; db.ts reports a bad URL
}

import { parseIngest } from "../src/lib/ingest";
import { closeDatabase, ingestEvents } from "../src/lib/db";

function todayJst() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const file = args.find((arg) => !arg.startsWith("--"));
  if (!file) {
    console.error("usage: npm run ingest -- <events.json> [--dry-run]");
    process.exit(2);
  }
  const parsed = parseIngest(JSON.parse(readFileSync(file, "utf8")));
  if (parsed.errors.length) {
    console.error("入力に問題があるため何も書き込みません:");
    for (const line of parsed.errors) console.error("  - " + line);
    process.exit(1);
  }
  const target = process.env.DATABASE_URL
    ? "DATABASE_URL (Postgres" + (process.env.ANICLUB_DB_HTTP === "1" ? ", Neon HTTP" : "") + ")"
    : "local SQLite (data/anikura.db)";
  console.log((dryRun ? "[dry-run] " : "") + parsed.events.length + " events -> " + target);
  const report = await ingestEvents(parsed.events, { dryRun, today: todayJst() });
  const show = (label: string, rows: { title: string; date: string }[], extra?: (i: number) => string) =>
    rows.forEach((row, i) => console.log("  " + label + " " + row.date + " " + row.title + (extra ? extra(i) : "")));
  show("+ insert   ", report.inserted);
  show("~ update   ", report.updated, (i) => "  [" + report.updated[i].fields.join(",") + "]");
  console.log("  = unchanged " + report.unchanged.length);
  for (const m of report.merged) console.log("  ~ merged   " + m.date + " " + m.incomingTitle + " -> existing " + m.title + " (" + m.id + ")" + (m.fields.length ? "  [filled " + m.fields.join(",") + "]" : ""));
  console.log("inserted " + report.inserted.length + ", updated " + report.updated.length + ", unchanged " + report.unchanged.length + ", merged(similar title) " + report.merged.length + ", past(not in default list) " + report.past + (dryRun ? "  (nothing written)" : ""));
  await closeDatabase();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
