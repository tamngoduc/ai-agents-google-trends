import { eq } from "drizzle-orm";

import { db } from "@/lib/db/client";
import {
  keywords,
  refreshCalls,
  refreshRuns,
  regions,
  trendPoints,
} from "@/lib/db/schema";
import { fetchTimeseries } from "@/lib/serpapi/client";

import { planBatches } from "./batch-planner";
import type { Batch, PlanKeyword } from "./batch-planner";
import { buildTrendPoints } from "./timeseries-persister";

const RECENT_SERPAPI_DATE = "now 7-d";
const RECENT_TZ = -420;

export type RecentRefreshSummary = {
  runId: string;
  status: "ok" | "partial" | "error";
  callsMade: number;
  failedBatches: number;
};

type LoadedUniverse = {
  anchor: { id: string; query: string };
  tracked: PlanKeyword[];
  region: { code: string; serpapiGeo: string };
};

async function loadRecentUniverse(): Promise<LoadedUniverse> {
  const keywordRows = await db
    .select({
      id: keywords.id,
      query: keywords.query,
      categoryId: keywords.categoryId,
      isAnchor: keywords.isAnchor,
    })
    .from(keywords)
    .where(eq(keywords.status, "tracked"));

  const anchorRow = keywordRows.find((k) => k.isAnchor);
  if (!anchorRow) {
    throw new Error("No anchor keyword (is_anchor=true) found in keywords table");
  }
  const tracked = keywordRows
    .filter((k) => !k.isAnchor)
    .map((k) => ({ id: k.id, query: k.query, categoryId: k.categoryId }));

  const regionRow = await db
    .select({ code: regions.code, serpapiGeo: regions.serpapiGeo })
    .from(regions)
    .where(eq(regions.code, "WW"))
    .limit(1);
  const region = regionRow[0];
  if (!region) {
    throw new Error("Worldwide region (code='WW') not found in regions table");
  }

  return {
    anchor: { id: anchorRow.id, query: anchorRow.query },
    tracked,
    region,
  };
}

async function runBatch(
  batch: Batch,
  runId: string,
): Promise<{ persisted: boolean; failed: boolean }> {
  const result = await fetchTimeseries({
    queries: batch.queries,
    geo: batch.region.serpapiGeo,
    date: RECENT_SERPAPI_DATE,
    tz: RECENT_TZ,
  });

  await db.insert(refreshCalls).values({
    runId,
    tier: batch.tier,
    regionCode: batch.region.code,
    serpapiDate: RECENT_SERPAPI_DATE,
    keywordsQueried: batch.queries,
    dataType: "timeseries",
    responseJson: result.rawJson ?? null,
    httpStatus: result.httpStatus,
  });

  if (!result.ok) {
    return { persisted: false, failed: true };
  }

  const trendRows = buildTrendPoints(batch, result.buckets, {
    refreshRunId: runId,
    tier: batch.tier,
    regionCode: batch.region.code,
  });
  if (trendRows.length > 0) {
    await db.insert(trendPoints).values(trendRows);
  }
  return { persisted: true, failed: false };
}

export async function runRecentRefresh(): Promise<RecentRefreshSummary> {
  const universe = await loadRecentUniverse();
  const batches = planBatches({
    tier: "recent",
    region: universe.region,
    anchor: universe.anchor,
    keywords: universe.tracked,
  });

  const [run] = await db
    .insert(refreshRuns)
    .values({ tier: "recent", status: "running" })
    .returning({ id: refreshRuns.id });

  let failedBatches = 0;
  let callsMade = 0;
  let errorMessage: string | null = null;

  try {
    for (const batch of batches) {
      const outcome = await runBatch(batch, run.id);
      callsMade += 1;
      if (outcome.failed) failedBatches += 1;
    }
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : String(err);
    await db
      .update(refreshRuns)
      .set({
        status: "error",
        endedAt: new Date(),
        callsMade,
        errorMessage,
      })
      .where(eq(refreshRuns.id, run.id));
    return { runId: run.id, status: "error", callsMade, failedBatches };
  }

  const status: RecentRefreshSummary["status"] =
    failedBatches === 0 ? "ok" : "partial";
  await db
    .update(refreshRuns)
    .set({
      status,
      endedAt: new Date(),
      callsMade,
      errorMessage:
        failedBatches === 0
          ? null
          : `${failedBatches} of ${batches.length} batches failed`,
    })
    .where(eq(refreshRuns.id, run.id));

  return { runId: run.id, status, callsMade, failedBatches };
}
