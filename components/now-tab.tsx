"use client";

import { ArrowDownIcon, ArrowUpIcon, MapPin, TrendingUpIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";

import {
  dismissDiscovery,
  promoteDiscovery,
} from "@/app/actions/discoveries";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { FilterPill } from "@/components/ui/filter-pill";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import type { LeaderboardRow } from "@/lib/queries/leaderboard";
import type { TimelinePoint, TimelineSeries } from "@/lib/queries/timeline";
import type { CategoryOption } from "@/lib/queries/categories";
import type { PendingDiscovery } from "@/lib/queries/discoveries";
import type { RegionOption } from "@/lib/queries/regions";
import { cn } from "@/lib/utils";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

type Window = "24h" | "7d";
const ALL_CATEGORIES = "all";

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--primary)",
  "var(--destructive)",
  "var(--muted-foreground)",
];

const VN_TIME_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const VN_DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export type NowTabProps = {
  leaderboard: LeaderboardRow[];
  timeline: TimelineSeries[];
  categories: CategoryOption[];
  discoveries: PendingDiscovery[];
  isAdmin: boolean;
  regions: RegionOption[];
  selectedRegion: string;
  awaitingFirstRefresh: boolean;
};

export function NowTab({
  leaderboard,
  timeline,
  categories,
  discoveries,
  isAdmin,
  regions,
  selectedRegion,
  awaitingFirstRefresh,
}: NowTabProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startRegionTransition] = useTransition();
  const [windowKey, setWindowKey] = useState<Window>("24h");
  const [categoryId, setCategoryId] = useState<string>(ALL_CATEGORIES);
  const [hiddenKeywords, setHiddenKeywords] = useState<Set<string>>(
    () => new Set(),
  );

  function selectRegion(code: string) {
    const params = new URLSearchParams(searchParams?.toString());
    params.set("region", code);
    startRegionTransition(() => {
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  const filteredLeaderboard = useMemo(() => {
    if (categoryId === ALL_CATEGORIES) return leaderboard;
    return leaderboard.filter((row) => row.categoryId === categoryId);
  }, [leaderboard, categoryId]);

  const filteredTimeline = useMemo(() => {
    if (categoryId === ALL_CATEGORIES) return timeline;
    return timeline.filter((series) => series.categoryId === categoryId);
  }, [timeline, categoryId]);

  const colorByKeyword = useMemo(() => {
    const map = new Map<string, string>();
    filteredTimeline.forEach((series, index) => {
      map.set(series.keywordId, CHART_COLORS[index % CHART_COLORS.length]);
    });
    return map;
  }, [filteredTimeline]);

  const seriesByKeyword = useMemo(() => {
    const map = new Map<string, TimelineSeries>();
    for (const series of filteredTimeline) {
      map.set(series.keywordId, series);
    }
    return map;
  }, [filteredTimeline]);

  const chartData = useMemo(
    () => buildChartData(filteredTimeline, windowKey),
    [filteredTimeline, windowKey],
  );

  const chartConfig: ChartConfig = useMemo(() => {
    const config: ChartConfig = {};
    filteredTimeline.forEach((series, index) => {
      config[series.keywordId] = {
        label: series.keywordLabel,
        color: CHART_COLORS[index % CHART_COLORS.length],
      };
    });
    return config;
  }, [filteredTimeline]);

  function toggleKeyword(keywordId: string) {
    setHiddenKeywords((prev) => {
      const next = new Set(prev);
      if (next.has(keywordId)) {
        next.delete(keywordId);
      } else {
        next.add(keywordId);
      }
      return next;
    });
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <FilterPill
          ariaLabel="Region"
          icon={<MapPin className="size-4 text-muted-foreground" />}
          value={selectedRegion}
          onValueChange={selectRegion}
        >
          {regions.map((region) => (
            <SelectItem key={region.code} value={region.code}>
              {region.label}
            </SelectItem>
          ))}
        </FilterPill>

        <ToggleGroup
          type="single"
          value={windowKey}
          onValueChange={(value) => {
            if (value) setWindowKey(value as Window);
          }}
          variant="outline"
          aria-label="Window"
        >
          <ToggleGroupItem value="24h" aria-label="Last 24 hours">
            Last 24h
          </ToggleGroupItem>
          <ToggleGroupItem value="7d" aria-label="Last 7 days">
            Last 7d
          </ToggleGroupItem>
        </ToggleGroup>

        <div className="ml-auto flex items-center gap-2">
          <label
            htmlFor="category-select"
            className="text-sm text-muted-foreground"
          >
            Category
          </label>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger id="category-select" className="w-44">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_CATEGORIES}>All</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {awaitingFirstRefresh ? (
        <div className="mt-10 rounded-md border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Awaiting first refresh</p>
          <p className="mt-1">
            The Recent tier has no data yet for this region. The daily refresh
            will populate the leaderboard once it runs.
          </p>
        </div>
      ) : (
        <LeaderboardAndChart
          filteredLeaderboard={filteredLeaderboard}
          filteredTimeline={filteredTimeline}
          seriesByKeyword={seriesByKeyword}
          colorByKeyword={colorByKeyword}
          chartData={chartData}
          chartConfig={chartConfig}
          windowKey={windowKey}
          hiddenKeywords={hiddenKeywords}
          toggleKeyword={toggleKeyword}
        />
      )}

      <DiscoveriesPanel discoveries={discoveries} isAdmin={isAdmin} />
    </div>
  );
}

type LeaderboardAndChartProps = {
  filteredLeaderboard: LeaderboardRow[];
  filteredTimeline: TimelineSeries[];
  seriesByKeyword: Map<string, TimelineSeries>;
  colorByKeyword: Map<string, string>;
  chartData: Array<Record<string, number | null>>;
  chartConfig: ChartConfig;
  windowKey: Window;
  hiddenKeywords: Set<string>;
  toggleKeyword: (keywordId: string) => void;
};

function LeaderboardAndChart({
  filteredLeaderboard,
  filteredTimeline,
  seriesByKeyword,
  colorByKeyword,
  chartData,
  chartConfig,
  windowKey,
  hiddenKeywords,
  toggleKeyword,
}: LeaderboardAndChartProps) {
  return (
    <>
      <table className="mt-6 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="py-2 pr-4 font-medium">#</th>
            <th className="py-2 pr-4 font-medium">Label</th>
            <th className="py-2 pr-4 font-medium">Category</th>
            <th className="py-2 pr-4 font-medium">Trend</th>
            <th className="py-2 pr-4 text-right font-medium">WoW Δ</th>
            <th className="py-2 pr-4 text-right font-medium">Normalized</th>
          </tr>
        </thead>
        <tbody>
          {filteredLeaderboard.map((row, index) => {
            const series = seriesByKeyword.get(row.keywordId);
            const points = series?.points ?? [];
            const sparkPoints = pointsInWindow(points, windowKey);
            const delta = computeWoWDelta(points);
            // `aboveAnchor` flags rows whose latest Normalized exceeded the
            // Anchor keyword's value (>100) — intentional highlight, not a glitch.
            const aboveAnchor = (row.normalizedValue ?? 0) > 100;
            const color = colorByKeyword.get(row.keywordId) ?? CHART_COLORS[0];
            return (
              <tr
                key={row.keywordId}
                className={cn(
                  "border-b last:border-b-0",
                  aboveAnchor && "bg-amber-500/10",
                )}
              >
                <td className="py-2 pr-4 text-muted-foreground">{index + 1}</td>
                <td className="py-2 pr-4">
                  <span className="inline-flex items-center gap-1.5">
                    {row.label}
                    {aboveAnchor && (
                      <span
                        className="inline-flex items-center gap-0.5 rounded-sm border border-amber-500/40 bg-amber-500/15 px-1 py-px text-[10px] font-medium uppercase tracking-wide text-amber-700 dark:text-amber-300"
                        title="Briefly out-ranked the anchor keyword (Normalized > 100)"
                      >
                        <TrendingUpIcon className="h-3 w-3" />
                        &gt; anchor
                      </span>
                    )}
                  </span>
                </td>
                <td className="py-2 pr-4 text-muted-foreground">
                  {row.categoryLabel ?? "—"}
                </td>
                <td className="py-2 pr-4">
                  <Sparkline points={sparkPoints} color={color} />
                </td>
                <td className="py-2 pr-4 text-right font-mono">
                  <WoWDelta delta={delta} />
                </td>
                <td className="py-2 pr-4 text-right font-mono">
                  {row.normalizedValue === null
                    ? "—"
                    : row.normalizedValue.toFixed(1)}
                </td>
              </tr>
            );
          })}
          {filteredLeaderboard.length === 0 && (
            <tr>
              <td
                colSpan={6}
                className="py-6 text-center text-sm text-muted-foreground"
              >
                No keywords in this category.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="mt-8">
        <h2 className="text-sm font-medium text-foreground">
          Normalized value over time
        </h2>
        {filteredTimeline.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No timeline data for this category.
          </p>
        ) : (
          <>
            <ChartContainer
              config={chartConfig}
              className="mt-3 aspect-[16/7] w-full"
            >
              <LineChart data={chartData} margin={{ left: 4, right: 12, top: 8 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="bucketTs"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={32}
                  tickFormatter={(value) =>
                    formatTick(value as number, windowKey)
                  }
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  width={32}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(_label, payload) => {
                        const ts = payload?.[0]?.payload?.bucketTs as
                          | number
                          | undefined;
                        return ts ? VN_DATE_FORMAT.format(new Date(ts)) : "";
                      }}
                    />
                  }
                />
                {/* Dashed reference at y=100 marks the Anchor keyword's value;
                    points above this line are surfaced with an explicit dot. */}
                <ReferenceLine
                  y={100}
                  stroke="var(--muted-foreground)"
                  strokeDasharray="4 4"
                  ifOverflow="extendDomain"
                  label={{
                    value: "Anchor",
                    position: "insideTopRight",
                    fontSize: 10,
                    fill: "var(--muted-foreground)",
                  }}
                />
                {filteredTimeline.map((series, index) => {
                  const hidden = hiddenKeywords.has(series.keywordId);
                  if (hidden) return null;
                  const stroke = CHART_COLORS[index % CHART_COLORS.length];
                  return (
                    <Line
                      key={series.keywordId}
                      dataKey={series.keywordId}
                      type="monotone"
                      stroke={stroke}
                      strokeWidth={2}
                      dot={renderAboveAnchorDot}
                      activeDot={{ r: 4 }}
                      isAnimationActive={false}
                      connectNulls
                    />
                  );
                })}
              </LineChart>
            </ChartContainer>

            <ul className="mt-3 flex flex-wrap gap-2">
              {filteredTimeline.map((series, index) => {
                const color = CHART_COLORS[index % CHART_COLORS.length];
                const hidden = hiddenKeywords.has(series.keywordId);
                return (
                  <li key={series.keywordId}>
                    <button
                      type="button"
                      onClick={() => toggleKeyword(series.keywordId)}
                      aria-pressed={!hidden}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors",
                        hidden
                          ? "border-border bg-background text-muted-foreground opacity-60"
                          : "border-border bg-muted text-foreground",
                      )}
                    >
                      <span
                        className="inline-block h-2 w-2 rounded-[2px]"
                        style={{ backgroundColor: color }}
                      />
                      {series.keywordLabel}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </>
  );
}

function DiscoveriesPanel({
  discoveries,
  isAdmin,
}: {
  discoveries: PendingDiscovery[];
  isAdmin: boolean;
}) {
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(() => new Set());
  const visible = useMemo(
    () => discoveries.filter((d) => !resolvedIds.has(d.id)),
    [discoveries, resolvedIds],
  );

  function markResolved(id: string) {
    setResolvedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }

  return (
    <div className="mt-8">
      <h2 className="text-sm font-medium text-foreground">
        Trending Discoveries
      </h2>
      {visible.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          No rising queries yet — the discovery refresh will populate this list.
        </p>
      ) : (
        <ul className="mt-3 divide-y rounded-md border">
          {visible.map((discovery) => (
            <DiscoveryRow
              key={discovery.id}
              discovery={discovery}
              isAdmin={isAdmin}
              onResolved={() => markResolved(discovery.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function DiscoveryRow({
  discovery,
  isAdmin,
  onResolved,
}: {
  discovery: PendingDiscovery;
  isAdmin: boolean;
  onResolved: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) {
          onResolved();
        } else {
          setError(result.error);
        }
      } catch {
        setError("Request failed — check your session and try again.");
      }
    });
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-foreground">
          {discovery.query}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Rising for {discovery.occurrenceCount}{" "}
          {discovery.occurrenceCount === 1 ? "week" : "weeks"}
          {" · seed: "}
          {discovery.seedQuery}
        </p>
        {error && (
          <p role="alert" className="mt-1 text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
      <span className="font-mono text-xs text-muted-foreground">
        {discovery.risingValue === null
          ? "—"
          : `+${discovery.risingValue}%`}
      </span>
      {isAdmin && (
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            size="xs"
            variant="default"
            disabled={pending}
            onClick={() => run(() => promoteDiscovery(discovery.id))}
          >
            Track
          </Button>
          <Button
            type="button"
            size="xs"
            variant="outline"
            disabled={pending}
            onClick={() => run(() => dismissDiscovery(discovery.id))}
          >
            Dismiss
          </Button>
        </div>
      )}
    </li>
  );
}

function buildChartData(
  series: TimelineSeries[],
  windowKey: Window,
): Array<Record<string, number | null>> {
  if (series.length === 0) return [];
  const bucketTimes = new Set<number>();
  for (const s of series) {
    for (const point of s.points) {
      bucketTimes.add(point.bucketTs.getTime());
    }
  }
  const orderedTimes = Array.from(bucketTimes).sort((a, b) => a - b);
  if (orderedTimes.length === 0) return [];
  const latest = orderedTimes[orderedTimes.length - 1];
  const windowMs =
    windowKey === "24h" ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  const cutoff = latest - windowMs;
  const visibleTimes = orderedTimes.filter((t) => t >= cutoff);

  return visibleTimes.map((time) => {
    const row: Record<string, number | null> = { bucketTs: time };
    for (const s of series) {
      const point = s.points.find((p) => p.bucketTs.getTime() === time);
      row[s.keywordId] = point?.normalizedValue ?? null;
    }
    return row;
  });
}

function formatTick(value: number, windowKey: Window): string {
  const date = new Date(value);
  if (windowKey === "24h") return VN_TIME_FORMAT.format(date);
  return VN_DATE_FORMAT.format(date);
}

function pointsInWindow(
  points: TimelinePoint[],
  windowKey: Window,
): TimelinePoint[] {
  if (points.length === 0) return points;
  const latest = points[points.length - 1].bucketTs.getTime();
  const cutoff = latest - (windowKey === "24h" ? DAY_MS : WEEK_MS);
  return points.filter((p) => p.bucketTs.getTime() >= cutoff);
}

function computeWoWDelta(points: TimelinePoint[]): number | null {
  if (points.length < 2) return null;
  const latest = points[points.length - 1];
  if (latest.normalizedValue === null) return null;
  const target = latest.bucketTs.getTime() - WEEK_MS;
  let closest: TimelinePoint | null = null;
  let minDiff = Infinity;
  for (const p of points) {
    if (p.normalizedValue === null) continue;
    const diff = Math.abs(p.bucketTs.getTime() - target);
    if (diff < minDiff) {
      minDiff = diff;
      closest = p;
    }
  }
  // Insufficient history if the nearest sample is more than a day off target.
  if (!closest || minDiff > DAY_MS) return null;
  return latest.normalizedValue - (closest.normalizedValue ?? 0);
}

function Sparkline({
  points,
  color,
}: {
  points: TimelinePoint[];
  color: string;
}) {
  const data = useMemo(
    () =>
      points.map((p) => ({
        t: p.bucketTs.getTime(),
        v: p.normalizedValue,
      })),
    [points],
  );
  if (data.length < 2) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  return (
    <div className="h-7 w-24">
      <LineChart
        data={data}
        width={96}
        height={28}
        margin={{ top: 2, right: 2, bottom: 2, left: 2 }}
      >
        <Line
          dataKey="v"
          type="monotone"
          stroke={color}
          strokeWidth={1.5}
          dot={false}
          isAnimationActive={false}
          connectNulls
        />
      </LineChart>
    </div>
  );
}

function WoWDelta({ delta }: { delta: number | null }) {
  if (delta === null) {
    return <span className="text-muted-foreground">—</span>;
  }
  const up = delta > 0;
  const down = delta < 0;
  return (
    <span
      className={cn(
        "inline-flex items-center justify-end gap-0.5",
        up && "text-emerald-600 dark:text-emerald-400",
        down && "text-rose-600 dark:text-rose-400",
        !up && !down && "text-muted-foreground",
      )}
    >
      {up && <ArrowUpIcon className="h-3 w-3" aria-hidden />}
      {down && <ArrowDownIcon className="h-3 w-3" aria-hidden />}
      {(up ? "+" : "") + delta.toFixed(1)}
    </span>
  );
}

type DotProps = {
  cx?: number;
  cy?: number;
  stroke?: string;
  value?: number | null;
  index?: number;
};

function renderAboveAnchorDot(props: DotProps) {
  const { cx, cy, stroke, value, index } = props;
  if (
    typeof cx !== "number" ||
    typeof cy !== "number" ||
    typeof value !== "number" ||
    value <= 100
  ) {
    // Recharts requires a returned SVG element; render an empty group.
    return <g key={`dot-${index ?? 0}`} />;
  }
  return (
    <circle
      key={`dot-${index ?? 0}`}
      cx={cx}
      cy={cy}
      r={4}
      fill={stroke ?? "currentColor"}
      stroke="var(--background)"
      strokeWidth={1.5}
    />
  );
}
