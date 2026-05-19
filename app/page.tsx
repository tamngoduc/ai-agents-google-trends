import { DashboardTopBar } from "@/components/dashboard-top-bar";
import { NowTab } from "@/components/now-tab";
import { isAdmin } from "@/lib/auth/admin";
import { listCategories } from "@/lib/queries/categories";
import { pendingDiscoveries } from "@/lib/queries/discoveries";
import { latestRefreshEndedAt } from "@/lib/queries/last-refresh";
import { leaderboard } from "@/lib/queries/leaderboard";
import { quotaStatus } from "@/lib/queries/quota";
import { listEnabledRegions } from "@/lib/queries/regions";
import { timeline } from "@/lib/queries/timeline";

export const dynamic = "force-dynamic";

const VN_REFRESH_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

type NowSearchParams = {
  region?: string | string[];
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<NowSearchParams>;
}) {
  const params = await searchParams;
  const requestedRegion = Array.isArray(params.region)
    ? params.region[0]
    : params.region;

  const regions = await listEnabledRegions();
  if (regions.length === 0) {
    return (
      <main className="mx-auto w-full max-w-3xl px-6 py-10">
        <p className="text-sm text-muted-foreground">
          No enabled regions configured.
        </p>
      </main>
    );
  }
  const selectedRegion =
    regions.find((r) => r.code === requestedRegion)?.code ?? regions[0].code;
  const regionLabel =
    regions.find((r) => r.code === selectedRegion)?.label ?? selectedRegion;

  const [
    rows,
    quota,
    series,
    categories,
    lastRefreshEndedAt,
    discoveries,
    admin,
  ] = await Promise.all([
    leaderboard("recent", selectedRegion),
    quotaStatus(),
    timeline("recent", selectedRegion, null),
    listCategories(),
    latestRefreshEndedAt("recent"),
    pendingDiscoveries(),
    isAdmin(),
  ]);

  const recentQuotaBlocked =
    quota.latestRunStatusByTier.recent === "quota_blocked";
  const hasData = rows.length > 0;
  const lastRefreshLabel = lastRefreshEndedAt
    ? VN_REFRESH_FORMAT.format(lastRefreshEndedAt)
    : "—";

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <DashboardTopBar
        activeTab="now"
        lastRefreshLabel={lastRefreshLabel}
        quotaUsed={quota.callsUsed}
        quotaCeiling={quota.monthlyCeiling}
      />

      <div className="mt-6">
        <h1 className="text-2xl font-semibold tracking-tight">Now</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {regionLabel} leaderboard — recent tier.
        </p>
      </div>

      {recentQuotaBlocked && (
        <div
          role="alert"
          className="mt-6 rounded-md border-2 border-destructive/60 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <strong className="font-semibold">
            SerpApi quota exhausted — refreshes paused.
          </strong>{" "}
          The leaderboard below shows the last successful snapshot. Daily
          refreshes resume on the 1st of next month (Vietnam time).
        </div>
      )}

      <NowTab
        leaderboard={rows}
        timeline={series}
        categories={categories}
        discoveries={discoveries}
        isAdmin={admin}
        regions={regions}
        selectedRegion={selectedRegion}
        awaitingFirstRefresh={!hasData}
      />
    </main>
  );
}
