import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db/client";
import {
  categories,
  keywords,
  refreshRunTier,
  trendPoints,
} from "@/lib/db/schema";

export type LeaderboardTier = (typeof refreshRunTier.enumValues)[number];

export type LeaderboardRow = {
  keywordId: string;
  label: string;
  categoryId: string | null;
  categoryLabel: string | null;
  normalizedValue: number | null;
};

export async function leaderboard(
  tier: LeaderboardTier,
  regionCode: string,
  categoryId: string | null = null,
): Promise<LeaderboardRow[]> {
  const latestBuckets = db
    .select({
      keywordId: trendPoints.keywordId,
      maxBucket: sql<Date>`max(${trendPoints.bucketTs})`.as("max_bucket"),
    })
    .from(trendPoints)
    .where(
      and(eq(trendPoints.tier, tier), eq(trendPoints.regionCode, regionCode)),
    )
    .groupBy(trendPoints.keywordId)
    .as("latest_buckets");

  return db
    .select({
      keywordId: keywords.id,
      label: keywords.label,
      categoryId: keywords.categoryId,
      categoryLabel: categories.label,
      normalizedValue: trendPoints.normalizedValue,
    })
    .from(trendPoints)
    .innerJoin(
      latestBuckets,
      and(
        eq(latestBuckets.keywordId, trendPoints.keywordId),
        eq(latestBuckets.maxBucket, trendPoints.bucketTs),
      ),
    )
    .innerJoin(keywords, eq(keywords.id, trendPoints.keywordId))
    .leftJoin(categories, eq(categories.id, keywords.categoryId))
    .where(
      and(
        eq(trendPoints.tier, tier),
        eq(trendPoints.regionCode, regionCode),
        eq(keywords.isAnchor, false),
        categoryId === null ? undefined : eq(keywords.categoryId, categoryId),
      ),
    )
    .orderBy(
      sql`${trendPoints.normalizedValue} desc nulls last`,
      desc(keywords.id),
    );
}
