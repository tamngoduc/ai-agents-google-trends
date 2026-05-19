import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";

import { db } from "@/lib/db/client";
import {
  categories,
  keywords,
  refreshRunTier,
  refreshRuns,
  trendPoints,
} from "@/lib/db/schema";

export type TimelineTier = (typeof refreshRunTier.enumValues)[number];

export type TimelinePoint = {
  bucketTs: Date;
  normalizedValue: number | null;
};

export type TimelineSeries = {
  keywordId: string;
  keywordLabel: string;
  categoryId: string | null;
  categoryLabel: string | null;
  points: TimelinePoint[];
};

export async function timeline(
  tier: TimelineTier,
  regionCode: string,
  categoryId: string | null,
): Promise<TimelineSeries[]> {
  const latestRun = await db
    .select({ id: refreshRuns.id })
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

  if (latestRun.length === 0) return [];
  const runId = latestRun[0].id;

  const rows = await db
    .select({
      keywordId: keywords.id,
      keywordLabel: keywords.label,
      categoryId: keywords.categoryId,
      categoryLabel: categories.label,
      bucketTs: trendPoints.bucketTs,
      normalizedValue: trendPoints.normalizedValue,
    })
    .from(trendPoints)
    .innerJoin(keywords, eq(keywords.id, trendPoints.keywordId))
    .leftJoin(categories, eq(categories.id, keywords.categoryId))
    .where(
      and(
        eq(trendPoints.refreshRunId, runId),
        eq(trendPoints.tier, tier),
        eq(trendPoints.regionCode, regionCode),
        eq(keywords.isAnchor, false),
        categoryId === null
          ? undefined
          : eq(keywords.categoryId, categoryId),
      ),
    )
    .orderBy(asc(keywords.id), asc(trendPoints.bucketTs));

  const seriesByKeyword = new Map<string, TimelineSeries>();
  for (const row of rows) {
    let series = seriesByKeyword.get(row.keywordId);
    if (!series) {
      series = {
        keywordId: row.keywordId,
        keywordLabel: row.keywordLabel,
        categoryId: row.categoryId,
        categoryLabel: row.categoryLabel,
        points: [],
      };
      seriesByKeyword.set(row.keywordId, series);
    }
    series.points.push({
      bucketTs: row.bucketTs,
      normalizedValue: row.normalizedValue,
    });
  }
  return Array.from(seriesByKeyword.values());
}
