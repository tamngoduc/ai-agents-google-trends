import { eq } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { refreshCalls, refreshRuns, regions } from "@/lib/db/schema";
import { fetchRelatedQueries } from "@/lib/serpapi/client";

import { DISCOVERY_SEED_QUERIES } from "./config";
import { persistDiscoveries } from "./discovery-persister";
import { evaluateQuota } from "./quota";

const DISCOVERY_SERPAPI_DATE = "today 12-m";
const DISCOVERY_TZ = -420;
const DISCOVERY_REGION_CODE = "WW";

export type DiscoveryRefreshSummary = {
  runId: string;
  status: "ok" | "partial" | "error" | "quota_blocked";
  callsMade: number;
  failedSeeds: number;
};

type LoadedRegion = { code: string; serpapiGeo: string };

async function loadWorldwideRegion(): Promise<LoadedRegion> {
  const regionRow = await db
    .select({ code: regions.code, serpapiGeo: regions.serpapiGeo })
    .from(regions)
    .where(eq(regions.code, DISCOVERY_REGION_CODE))
    .limit(1);
  const region = regionRow[0];
  if (!region) {
    throw new Error(
      `Worldwide region (code='${DISCOVERY_REGION_CODE}') not found in regions table`,
    );
  }
  return region;
}

async function runSeed(
  seedQuery: string,
  region: LoadedRegion,
  runId: string,
): Promise<{ failed: boolean }> {
  const result = await fetchRelatedQueries({
    query: seedQuery,
    geo: region.serpapiGeo,
    date: DISCOVERY_SERPAPI_DATE,
    tz: DISCOVERY_TZ,
  });

  await db.insert(refreshCalls).values({
    runId,
    tier: "discovery",
    regionCode: region.code,
    serpapiDate: DISCOVERY_SERPAPI_DATE,
    keywordsQueried: [seedQuery],
    dataType: "related_queries",
    responseJson: result.rawJson ?? {},
    httpStatus: result.httpStatus,
  });

  if (!result.ok) {
    return { failed: true };
  }

  await persistDiscoveries({ seedQuery, rising: result.rising });
  return { failed: false };
}

export async function runDiscoveryRefresh(): Promise<DiscoveryRefreshSummary> {
  const region = await loadWorldwideRegion();
  const seeds = DISCOVERY_SEED_QUERIES;

  const [run] = await db
    .insert(refreshRuns)
    .values({ tier: "discovery", status: "running" })
    .returning({ id: refreshRuns.id });

  let failedSeeds = 0;
  let callsMade = 0;
  let stoppedByQuota = false;

  try {
    for (const seed of seeds) {
      const decision = await evaluateQuota(seeds.length - callsMade);
      if (decision.state === "block") {
        stoppedByQuota = true;
        break;
      }
      const outcome = await runSeed(seed, region, run.id);
      callsMade += 1;
      if (outcome.failed) failedSeeds += 1;
    }
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    await db
      .update(refreshRuns)
      .set({
        status: "error",
        endedAt: new Date(),
        callsMade,
        errorMessage,
      })
      .where(eq(refreshRuns.id, run.id));
    return { runId: run.id, status: "error", callsMade, failedSeeds };
  }

  let status: DiscoveryRefreshSummary["status"];
  let errorMessage: string | null = null;
  if (stoppedByQuota && callsMade === 0) {
    status = "quota_blocked";
    errorMessage = "Monthly SerpApi quota threshold reached";
  } else if (stoppedByQuota || failedSeeds > 0) {
    status = "partial";
    if (failedSeeds > 0) {
      errorMessage = `${failedSeeds} of ${seeds.length} seed queries failed`;
    } else {
      errorMessage = `Quota threshold reached after ${callsMade} of ${seeds.length} seed queries`;
    }
  } else {
    status = "ok";
  }

  await db
    .update(refreshRuns)
    .set({
      status,
      endedAt: new Date(),
      callsMade,
      errorMessage,
    })
    .where(eq(refreshRuns.id, run.id));

  return { runId: run.id, status, callsMade, failedSeeds };
}
