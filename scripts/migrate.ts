import { closeDatabase, migrateDatabase } from "../src/lib/db";

async function main() {
  const applied = await migrateDatabase();
  console.log(applied.length ? `migrated: ${applied.join(", ")}` : "migrations already applied");
  await closeDatabase();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
