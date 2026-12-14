import { closeDatabase, seedDatabase } from "../src/lib/db";

async function main() {
  const result = await seedDatabase();
  console.log(result === "inserted" ? "seeded sample events" : "seed skipped (data already present)");
  await closeDatabase();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
