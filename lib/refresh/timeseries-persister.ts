import type { refreshRunTier, trendPoints } from "@/lib/db/schema";
import type { SerpApiBucket } from "@/lib/serpapi/client";

import type { Batch } from "./batch-planner";

type Tier = (typeof refreshRunTier.enumValues)[number];

export type TrendPointInsert = Omit<typeof trendPoints.$inferInsert, "id">;

export type PersistContext = {
  refreshRunId: string;
  tier: Tier;
  regionCode: string;
};

function indexByQuery(bucket: SerpApiBucket): Map<string, number> {
  const map = new Map<string, number>();
  for (const value of bucket.values) {
    map.set(value.query, value.extractedValue);
  }
  return map;
}

export function buildTrendPoints(
  batch: Batch,
  buckets: SerpApiBucket[],
  context: PersistContext,
): TrendPointInsert[] {
  const rows: TrendPointInsert[] = [];
  for (const bucket of buckets) {
    const byQuery = indexByQuery(bucket);
    const anchorValue = byQuery.get(batch.anchor.query);
    if (typeof anchorValue !== "number") continue;
    const bucketTs = new Date(bucket.timestamp * 1000);
    for (const keyword of batch.keywords) {
      const rawValue = byQuery.get(keyword.query);
      if (typeof rawValue !== "number") continue;
      const normalizedValue =
        anchorValue === 0 ? null : (rawValue / anchorValue) * 100;
      rows.push({
        keywordId: keyword.id,
        regionCode: context.regionCode,
        tier: context.tier,
        refreshRunId: context.refreshRunId,
        bucketTs,
        rawValue,
        anchorValue,
        normalizedValue,
      });
    }
  }
  return rows;
}
