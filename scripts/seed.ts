import { config } from "dotenv";
config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const { db, schema } = await import("../src/db");
  const { DEFAULT_CATEGORIES } = await import("../src/lib/palette");
  const rows = DEFAULT_CATEGORIES.map((c, i) => ({ ...c, sortOrder: i }));
  await db.insert(schema.category).values(rows).onConflictDoNothing({ target: schema.category.name });
  console.log(`Seeded ${rows.length} categories (existing ones were left alone).`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
