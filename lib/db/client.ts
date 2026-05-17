import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

function readConnectionString(): string {
  const url = process.env.POSTGRES_URL;
  if (!url) {
    throw new Error("POSTGRES_URL is not set.");
  }
  return url;
}

const globalForDb = globalThis as unknown as {
  __postgres: ReturnType<typeof postgres> | undefined;
};

const client =
  globalForDb.__postgres ??
  postgres(readConnectionString(), { prepare: false });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__postgres = client;
}

export const db = drizzle(client, { schema });

export { schema };
