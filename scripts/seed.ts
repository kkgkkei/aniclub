import { closeDatabase, seedDatabase } from "../src/lib/db";

async function main() {
  const result = await seedDatabase();
  console.log(result === "inserted" ? "seeded real events (existing rows kept)" : "seed skipped (this seed version is already applied)");
  await closeDatabase();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
