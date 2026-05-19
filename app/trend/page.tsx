import { DashboardTopBar } from "@/components/dashboard-top-bar";
import { TrendTab } from "@/components/trend-tab";
import { listCategories } from "@/lib/queries/categories";
import { latestRefreshEndedAt } from "@/lib/queries/last-refresh";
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

type TrendSearchParams = {
  region?: string | string[];
};

export default async function TrendPage({
  searchParams,
}: {
  searchParams: Promise<TrendSearchParams>;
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

  const [quota, lastRefreshEndedAt, series, categories] = await Promise.all([
    quotaStatus(),
    latestRefreshEndedAt("macro"),
    timeline("macro", selectedRegion, null),
    listCategories(),
  ]);

  const macroQuotaBlocked =
    quota.latestRunStatusByTier.macro === "quota_blocked";
  const hasData = series.length > 0;
  const lastRefreshLabel = lastRefreshEndedAt
    ? VN_REFRESH_FORMAT.format(lastRefreshEndedAt)
    : "—";

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <DashboardTopBar
        activeTab="trend"
        lastRefreshLabel={lastRefreshLabel}
        quotaUsed={quota.callsUsed}
        quotaCeiling={quota.monthlyCeiling}
      />

      <div className="mt-6">
        <h1 className="text-2xl font-semibold tracking-tight">Trend</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Multi-month per-region trend — macro tier.
        </p>
      </div>

      {macroQuotaBlocked && (
        <div
          role="alert"
          className="mt-6 rounded-md border-2 border-destructive/60 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <strong className="font-semibold">
            SerpApi quota exhausted — refreshes paused.
          </strong>{" "}
          The chart below shows the last successful snapshot. Weekly refreshes
          resume on the 1st of next month (Vietnam time).
        </div>
      )}

      {hasData ? (
        <TrendTab
          timeline={series}
          categories={categories}
          regions={regions}
          selectedRegion={selectedRegion}
        />
      ) : (
        <div className="mt-10 rounded-md border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Awaiting first refresh</p>
          <p className="mt-1">
            The Macro tier has no data yet for this region. The weekly refresh
            will populate the chart once it runs.
          </p>
        </div>
      )}
    </main>
  );
}
