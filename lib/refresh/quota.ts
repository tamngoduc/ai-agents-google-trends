import { and, gte, lt, sql } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { refreshCalls } from "@/lib/db/schema";

export const QUOTA_MONTHLY_CEILING = 250;
export const QUOTA_REFRESH_THRESHOLD = 240;

const VN_OFFSET_MINUTES = 420;
const VN_OFFSET_MS = VN_OFFSET_MINUTES * 60 * 1000;

export type QuotaDecision =
  | { state: "proceed"; used: number; remaining: number }
  | { state: "partial"; used: number; remaining: number }
  | { state: "block"; used: number; remaining: 0 };

export function currentMonthRangeVN(now: Date = new Date()): {
  start: Date;
  end: Date;
} {
  const vnNow = new Date(now.getTime() + VN_OFFSET_MS);
  const year = vnNow.getUTCFullYear();
  const month = vnNow.getUTCMonth();
  const start = new Date(Date.UTC(year, month, 1) - VN_OFFSET_MS);
  const end = new Date(Date.UTC(year, month + 1, 1) - VN_OFFSET_MS);
  return { start, end };
}

export async function callsUsedThisMonth(): Promise<number> {
  const { start, end } = currentMonthRangeVN();
  const rows = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(refreshCalls)
    .where(
      and(gte(refreshCalls.calledAt, start), lt(refreshCalls.calledAt, end)),
    );
  return rows[0]?.count ?? 0;
}

export async function evaluateQuota(
  batchesNeeded: number,
): Promise<QuotaDecision> {
  const used = await callsUsedThisMonth();
  const remaining = Math.max(0, QUOTA_REFRESH_THRESHOLD - used);
  if (remaining <= 0) {
    return { state: "block", used, remaining: 0 };
  }
  if (remaining < batchesNeeded) {
    return { state: "partial", used, remaining };
  }
  return { state: "proceed", used, remaining };
}
