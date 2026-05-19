import { and, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db/client";
import {
  refreshRunStatus,
  refreshRunTier,
  refreshRuns,
} from "@/lib/db/schema";
import {
  QUOTA_MONTHLY_CEILING,
  callsUsedThisMonth,
} from "@/lib/refresh/quota";

type Tier = (typeof refreshRunTier.enumValues)[number];
type RunStatus = (typeof refreshRunStatus.enumValues)[number];

export type LatestRunStatusByTier = Record<Tier, RunStatus | null>;

export type QuotaStatus = {
  callsUsed: number;
  monthlyCeiling: number;
  latestRunStatusByTier: LatestRunStatusByTier;
};

export async function quotaStatus(): Promise<QuotaStatus> {
  const latestPerTier = db
    .select({
      tier: refreshRuns.tier,
      maxStarted: sql<Date>`max(${refreshRuns.startedAt})`.as("max_started"),
    })
    .from(refreshRuns)
    .groupBy(refreshRuns.tier)
    .as("latest_per_tier");

  const [callsUsed, latestRows] = await Promise.all([
    callsUsedThisMonth(),
    db
      .select({
        tier: refreshRuns.tier,
        status: refreshRuns.status,
      })
      .from(refreshRuns)
      .innerJoin(
        latestPerTier,
        and(
          eq(latestPerTier.tier, refreshRuns.tier),
          eq(latestPerTier.maxStarted, refreshRuns.startedAt),
        ),
      ),
  ]);

  const latestRunStatusByTier: LatestRunStatusByTier = {
    recent: null,
    macro: null,
    discovery: null,
  };
  for (const row of latestRows) {
    latestRunStatusByTier[row.tier] = row.status;
  }

  return {
    callsUsed,
    monthlyCeiling: QUOTA_MONTHLY_CEILING,
    latestRunStatusByTier,
  };
}
