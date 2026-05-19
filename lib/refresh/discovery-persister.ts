import { sql } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { discoveries } from "@/lib/db/schema";
import type { SerpApiRisingQuery } from "@/lib/serpapi/client";

export type PersistDiscoveriesInput = {
  seedQuery: string;
  rising: SerpApiRisingQuery[];
};

function dedupeByQuery(rising: SerpApiRisingQuery[]): SerpApiRisingQuery[] {
  const map = new Map<string, SerpApiRisingQuery>();
  for (const entry of rising) {
    map.set(entry.query, entry);
  }
  return Array.from(map.values());
}

export async function persistDiscoveries(
  input: PersistDiscoveriesInput,
): Promise<void> {
  const unique = dedupeByQuery(input.rising);
  if (unique.length === 0) return;

  const now = new Date();
  const rows = unique.map((entry) => ({
    query: entry.query,
    seedQuery: input.seedQuery,
    firstSeenAt: now,
    lastSeenAt: now,
    occurrenceCount: 1,
    risingValue: entry.extractedValue,
    status: "pending" as const,
  }));

  // ON CONFLICT updates only rows whose existing status is 'pending'.
  // Rows already promoted/dismissed are immutable to the pipeline.
  await db
    .insert(discoveries)
    .values(rows)
    .onConflictDoUpdate({
      target: [discoveries.query, discoveries.seedQuery],
      set: {
        lastSeenAt: sql`excluded.last_seen_at`,
        occurrenceCount: sql`${discoveries.occurrenceCount} + 1`,
        risingValue: sql`excluded.rising_value`,
      },
      setWhere: sql`${discoveries.status} = 'pending'`,
    });
}
