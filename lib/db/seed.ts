import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import {
  SEED_ANCHOR,
  SEED_CATEGORIES,
  SEED_KEYWORDS,
  SEED_REGIONS,
} from "./seed-data";
import { categories, keywords, regions } from "./schema";

async function main() {
  const url = process.env.POSTGRES_URL;
  if (!url) {
    throw new Error(
      "POSTGRES_URL is not set. Run `pnpm db:seed` via Doppler so env vars are injected.",
    );
  }

  const sql = postgres(url, { max: 1, prepare: false });
  const db = drizzle(sql);

  await db
    .insert(categories)
    .values(
      SEED_CATEGORIES.map((c) => ({
        id: c.id,
        label: c.label,
        displayOrder: c.displayOrder,
      })),
    )
    .onConflictDoNothing();

  await db
    .insert(regions)
    .values(
      SEED_REGIONS.map((r) => ({
        code: r.code,
        serpapiGeo: r.serpapiGeo,
        label: r.label,
        displayOrder: r.displayOrder,
      })),
    )
    .onConflictDoNothing();

  await db
    .insert(keywords)
    .values({
      id: SEED_ANCHOR.id,
      query: SEED_ANCHOR.query,
      label: SEED_ANCHOR.label,
      categoryId: null,
      isAnchor: true,
      status: "tracked",
      source: "seed",
    })
    .onConflictDoNothing();

  await db
    .insert(keywords)
    .values(
      SEED_KEYWORDS.map((k) => ({
        id: k.id,
        query: k.query,
        label: k.label,
        categoryId: k.categoryId,
        isAnchor: false,
        status: "tracked" as const,
        source: "seed" as const,
      })),
    )
    .onConflictDoNothing();

  await sql.end();
  console.log("✔ seed complete");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
