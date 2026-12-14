import { readFileSync } from "node:fs";
import { closeDatabase, ingestEvents } from "../src/lib/db";
import { parseIngest } from "../src/lib/ingest";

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
  const target = process.env.DATABASE_URL ? "DATABASE_URL (Postgres)" : "local SQLite (data/anikura.db)";
  console.log((dryRun ? "[dry-run] " : "") + parsed.events.length + " events -> " + target);
  const report = await ingestEvents(parsed.events, { dryRun, today: todayJst() });
  const show = (label: string, rows: { title: string; date: string }[], extra?: (i: number) => string) =>
    rows.forEach((row, i) => console.log("  " + label + " " + row.date + " " + row.title + (extra ? extra(i) : "")));
  show("+ insert   ", report.inserted);
  show("~ update   ", report.updated, (i) => "  [" + report.updated[i].fields.join(",") + "]");
  console.log("  = unchanged " + report.unchanged.length);
  console.log("inserted " + report.inserted.length + ", updated " + report.updated.length + ", unchanged " + report.unchanged.length + ", past(not in default list) " + report.past + (dryRun ? "  (nothing written)" : ""));
  await closeDatabase();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
