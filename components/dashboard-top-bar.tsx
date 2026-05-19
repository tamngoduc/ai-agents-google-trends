import Link from "next/link";

import { cn } from "@/lib/utils";

type TabKey = "now" | "trend";

type DashboardTopBarProps = {
  activeTab: TabKey;
  lastRefreshLabel: string;
  quotaUsed: number;
  quotaCeiling: number;
};

const TABS: Array<{ key: TabKey; label: string; href: string }> = [
  { key: "now", label: "Now", href: "/" },
  { key: "trend", label: "Trend", href: "/trend" },
];

export function DashboardTopBar({
  activeTab,
  lastRefreshLabel,
  quotaUsed,
  quotaCeiling,
}: DashboardTopBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b pb-4">
      <nav
        role="tablist"
        aria-label="Dashboard tabs"
        className="flex items-center gap-1"
      >
        {TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              role="tab"
              aria-selected={isActive}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <div
        className="text-xs text-muted-foreground"
        aria-label="Last refresh time (Vietnam time)"
      >
        Last refresh:{" "}
        <span className="font-mono text-foreground">{lastRefreshLabel}</span>
        <span className="ml-1">VN</span>
      </div>

      <div
        className="ml-auto text-sm text-muted-foreground"
        aria-label="SerpApi quota usage this month"
      >
        <span className="font-mono text-foreground">{quotaUsed}</span>
        <span className="font-mono"> / {quotaCeiling}</span>
        <span className="ml-1">this month</span>
      </div>
    </div>
  );
}
