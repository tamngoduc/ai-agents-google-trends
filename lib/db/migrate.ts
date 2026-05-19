import { migrate } from "drizzle-orm/neon-http/migrator";

import { db } from "./client";

async function main() {
  await migrate(db, { migrationsFolder: "./lib/db/migrations" });
  console.log("Migrations applied.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
