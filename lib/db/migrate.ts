import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

async function main() {
  const url = process.env.POSTGRES_URL;
  if (!url) {
    throw new Error(
      "POSTGRES_URL is not set. Run `pnpm db:migrate` via Doppler so env vars are injected.",
    );
  }

  const sql = postgres(url, { max: 1, prepare: false });
  const db = drizzle(sql);

  await migrate(db, { migrationsFolder: "lib/db/migrations" });
  await sql.end();
  console.log("✔ migrations applied");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
