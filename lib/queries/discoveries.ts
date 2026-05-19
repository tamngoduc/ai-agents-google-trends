import { desc, eq } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { discoveries } from "@/lib/db/schema";

export type PendingDiscovery = {
  id: string;
  query: string;
  seedQuery: string;
  occurrenceCount: number;
  risingValue: number | null;
  lastSeenAt: Date;
};

export async function pendingDiscoveries(): Promise<PendingDiscovery[]> {
  return db
    .select({
      id: discoveries.id,
      query: discoveries.query,
      seedQuery: discoveries.seedQuery,
      occurrenceCount: discoveries.occurrenceCount,
      risingValue: discoveries.risingValue,
      lastSeenAt: discoveries.lastSeenAt,
    })
    .from(discoveries)
    .where(eq(discoveries.status, "pending"))
    .orderBy(desc(discoveries.occurrenceCount), desc(discoveries.lastSeenAt));
}
