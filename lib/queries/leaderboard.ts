import { and, desc, eq, max } from "drizzle-orm";

import { db } from "@/lib/db/client";
import {
  categories,
  keywords,
  trendPoints,
  type tierEnum,
} from "@/lib/db/schema";

type Tier = (typeof tierEnum.enumValues)[number];

export type LeaderboardRow = {
  keywordId: string;
  label: string;
  categoryLabel: string | null;
  normalizedValue: number | null;
};

export type LeaderboardParams = {
  tier: Tier;
  region: string;
};

export async function leaderboard({
  tier,
  region,
}: LeaderboardParams): Promise<LeaderboardRow[]> {
  const latestBucket = db
    .select({
      keywordId: trendPoints.keywordId,
      bucketTs: max(trendPoints.bucketTs).as("bucket_ts"),
    })
    .from(trendPoints)
    .where(
      and(eq(trendPoints.tier, tier), eq(trendPoints.regionCode, region)),
    )
    .groupBy(trendPoints.keywordId)
    .as("latest");

  const rows = await db
    .select({
      keywordId: keywords.id,
      label: keywords.label,
      categoryLabel: categories.label,
      normalizedValue: trendPoints.normalizedValue,
    })
    .from(keywords)
    .innerJoin(latestBucket, eq(latestBucket.keywordId, keywords.id))
    .innerJoin(
      trendPoints,
      and(
        eq(trendPoints.keywordId, latestBucket.keywordId),
        eq(trendPoints.bucketTs, latestBucket.bucketTs),
        eq(trendPoints.tier, tier),
        eq(trendPoints.regionCode, region),
      ),
    )
    .leftJoin(categories, eq(categories.id, keywords.categoryId))
    .where(
      and(eq(keywords.isAnchor, false), eq(keywords.status, "tracked")),
    )
    .orderBy(desc(trendPoints.normalizedValue));

  return rows;
}
