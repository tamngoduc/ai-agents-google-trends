"use client";

import {
  CalendarRange,
  Download,
  LayoutGrid,
  MapPin,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { FilterPill } from "@/components/ui/filter-pill";
import { SelectItem } from "@/components/ui/select";
import type { CategoryOption } from "@/lib/queries/categories";
import type { RegionOption } from "@/lib/queries/regions";
import type { TimelineSeries } from "@/lib/queries/timeline";
import { cn } from "@/lib/utils";

const DAY_MS = 24 * 60 * 60 * 1000;
const WINDOW_MS: Record<TrendWindow, number> = {
  "1m": 30 * DAY_MS,
  "3m": 90 * DAY_MS,
  "12m": 365 * DAY_MS,
};

type TrendWindow = "1m" | "3m" | "12m";
const ALL_CATEGORIES = "all";

const WINDOW_LABELS: Record<TrendWindow, string> = {
  "1m": "Past month",
  "3m": "Past 3 months",
  "12m": "Past 12 months",
};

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

const VN_DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "short",
  year: "2-digit",
});

const VN_TICK_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "short",
});

export type TrendTabProps = {
  timeline: TimelineSeries[];
  categories: CategoryOption[];
  regions: RegionOption[];
  selectedRegion: string;
};

export function TrendTab({
  timeline,
  categories,
  regions,
  selectedRegion,
}: TrendTabProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const [windowKey, setWindowKey] = useState<TrendWindow>("12m");
  const [categoryId, setCategoryId] = useState<string>(ALL_CATEGORIES);
  const [hiddenKeywords, setHiddenKeywords] = useState<Set<string>>(
    () => new Set(),
  );

  const filteredTimeline = useMemo(() => {
    if (categoryId === ALL_CATEGORIES) return timeline;
    return timeline.filter((series) => series.categoryId === categoryId);
  }, [timeline, categoryId]);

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

  const regionLabel =
    regions.find((r) => r.code === selectedRegion)?.label ?? selectedRegion;
  const windowLabel = WINDOW_LABELS[windowKey];
  const categoryLabel =
    categoryId === ALL_CATEGORIES
      ? "All categories"
      : categories.find((c) => c.id === categoryId)?.label ?? "All categories";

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

  function selectRegion(code: string) {
    const params = new URLSearchParams(searchParams?.toString());
    params.set("region", code);
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  function downloadCsv() {
    if (chartData.length === 0 || filteredTimeline.length === 0) return;
    const headers = [
      "bucketTs",
      ...filteredTimeline.map((s) => s.keywordLabel),
    ];
    const rows = chartData.map((row) => {
      const ts = new Date(row.bucketTs as number).toISOString();
      const cells = filteredTimeline.map((s) => {
        const v = row[s.keywordId];
        return v === null || v === undefined ? "" : String(v);
      });
      return [ts, ...cells].join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `trend-${selectedRegion}-${windowKey}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mt-5 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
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

        <FilterPill
          ariaLabel="Timeframe"
          icon={<CalendarRange className="size-4 text-muted-foreground" />}
          value={windowKey}
          onValueChange={(value) => setWindowKey(value as TrendWindow)}
        >
          <SelectItem value="1m">{WINDOW_LABELS["1m"]}</SelectItem>
          <SelectItem value="3m">{WINDOW_LABELS["3m"]}</SelectItem>
          <SelectItem value="12m">{WINDOW_LABELS["12m"]}</SelectItem>
        </FilterPill>

        <FilterPill
          ariaLabel="Category"
          icon={<LayoutGrid className="size-4 text-muted-foreground" />}
          value={categoryId}
          onValueChange={setCategoryId}
        >
          <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
          {categories.map((category) => (
            <SelectItem key={category.id} value={category.id}>
              {category.label}
            </SelectItem>
          ))}
        </FilterPill>
      </div>

      <section className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Interest over time
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {regionLabel} · {windowLabel} · {categoryLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={downloadCsv}
            aria-label="Download CSV"
            className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Download className="size-4" />
          </button>
        </header>

        {filteredTimeline.length === 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">
            No timeline data for this category.
          </p>
        ) : (
          <>
            <ChartContainer
              config={chartConfig}
              className="mt-4 aspect-[16/7] w-full"
            >
              <LineChart
                data={chartData}
                margin={{ left: 4, right: 12, top: 8 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--chart-grid)"
                  strokeDasharray="0"
                />
                <XAxis
                  dataKey="bucketTs"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={32}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickFormatter={(value) =>
                    VN_TICK_FORMAT.format(new Date(value as number))
                  }
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  width={28}
                  ticks={[0, 20, 40, 60, 80, 100]}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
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
                {filteredTimeline.map((series, index) => {
                  if (hiddenKeywords.has(series.keywordId)) return null;
                  const stroke = CHART_COLORS[index % CHART_COLORS.length];
                  return (
                    <Line
                      key={series.keywordId}
                      dataKey={series.keywordId}
                      type="natural"
                      stroke={stroke}
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 4 }}
                      isAnimationActive={false}
                      connectNulls
                    />
                  );
                })}
              </LineChart>
            </ChartContainer>

            <ul className="mt-4 flex flex-wrap gap-2">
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
                        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs transition-colors",
                        hidden
                          ? "border-border/60 bg-background text-muted-foreground line-through opacity-60"
                          : "border-border/60 bg-card text-foreground hover:bg-muted/40",
                      )}
                    >
                      <span
                        className="size-2 rounded-full"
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
      </section>
    </div>
  );
}

function buildChartData(
  series: TimelineSeries[],
  windowKey: TrendWindow,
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
  const cutoff = latest - WINDOW_MS[windowKey];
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
