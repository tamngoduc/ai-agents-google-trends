import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { refreshRunTier, refreshRuns } from "@/lib/db/schema";

export type LastRefreshTier = (typeof refreshRunTier.enumValues)[number];

export async function latestRefreshEndedAt(
  tier: LastRefreshTier,
): Promise<Date | null> {
  const rows = await db
    .select({ endedAt: refreshRuns.endedAt })
    .from(refreshRuns)
    .where(
      and(
        eq(refreshRuns.tier, tier),
        inArray(refreshRuns.status, ["ok", "partial"]),
        isNotNull(refreshRuns.endedAt),
      ),
    )
    .orderBy(desc(refreshRuns.endedAt))
    .limit(1);

  return rows[0]?.endedAt ?? null;
}
