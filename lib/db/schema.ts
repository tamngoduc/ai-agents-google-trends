import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const refreshRunStatus = pgEnum("refresh_run_status", [
  "running",
  "ok",
  "partial",
  "error",
  "quota_blocked",
]);

export const refreshRunTier = pgEnum("refresh_run_tier", [
  "recent",
  "macro",
  "discovery",
]);

export const keywordStatus = pgEnum("keyword_status", [
  "tracked",
  "pending",
  "dismissed",
]);

export const keywordSource = pgEnum("keyword_source", ["seed", "discovered"]);

export const refreshCallDataType = pgEnum("refresh_call_data_type", [
  "timeseries",
  "related_queries",
]);

export const discoveryStatus = pgEnum("discovery_status", [
  "pending",
  "promoted",
  "dismissed",
]);

export const categories = pgTable("categories", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  displayOrder: integer("display_order").notNull(),
});

export const keywords = pgTable(
  "keywords",
  {
    id: text("id").primaryKey(),
    query: text("query").notNull().unique(),
    label: text("label").notNull(),
    categoryId: text("category_id").references(() => categories.id),
    isAnchor: boolean("is_anchor").notNull().default(false),
    status: keywordStatus("status").notNull().default("tracked"),
    source: keywordSource("source").notNull().default("seed"),
    addedAt: timestamp("added_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    promotedAt: timestamp("promoted_at", { withTimezone: true }),
    dismissedAt: timestamp("dismissed_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("keywords_only_one_anchor_idx")
      .on(sql`((1))`)
      .where(sql`${table.isAnchor}`),
  ],
);

export const regions = pgTable("regions", {
  code: text("code").primaryKey(),
  serpapiGeo: text("serpapi_geo").notNull(),
  label: text("label").notNull(),
  displayOrder: integer("display_order").notNull(),
  enabled: boolean("enabled").notNull().default(true),
});

export const refreshRuns = pgTable("refresh_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  tier: refreshRunTier("tier").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  status: refreshRunStatus("status").notNull(),
  callsMade: integer("calls_made").notNull().default(0),
  errorMessage: text("error_message"),
});

export const refreshCalls = pgTable("refresh_calls", {
  id: uuid("id").primaryKey().defaultRandom(),
  runId: uuid("run_id")
    .notNull()
    .references(() => refreshRuns.id, { onDelete: "cascade" }),
  tier: refreshRunTier("tier").notNull(),
  regionCode: text("region_code")
    .notNull()
    .references(() => regions.code),
  serpapiDate: text("serpapi_date").notNull(),
  keywordsQueried: text("keywords_queried").array().notNull(),
  dataType: refreshCallDataType("data_type").notNull(),
  responseJson: jsonb("response_json").notNull(),
  httpStatus: integer("http_status").notNull(),
  calledAt: timestamp("called_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const trendPoints = pgTable(
  "trend_points",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    keywordId: text("keyword_id")
      .notNull()
      .references(() => keywords.id),
    regionCode: text("region_code")
      .notNull()
      .references(() => regions.code),
    tier: refreshRunTier("tier").notNull(),
    refreshRunId: uuid("refresh_run_id")
      .notNull()
      .references(() => refreshRuns.id, { onDelete: "cascade" }),
    bucketTs: timestamp("bucket_ts", { withTimezone: true }).notNull(),
    rawValue: integer("raw_value").notNull(),
    anchorValue: integer("anchor_value").notNull(),
    normalizedValue: real("normalized_value"),
  },
  (table) => [
    uniqueIndex("trend_points_unique_bucket_idx").on(
      table.keywordId,
      table.regionCode,
      table.tier,
      table.refreshRunId,
      table.bucketTs,
    ),
    index("trend_points_lookup_idx").on(
      table.keywordId,
      table.regionCode,
      table.tier,
      table.bucketTs,
    ),
    index("trend_points_run_idx").on(table.refreshRunId),
  ],
);

export const discoveries = pgTable(
  "discoveries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    query: text("query").notNull(),
    seedQuery: text("seed_query").notNull(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    occurrenceCount: integer("occurrence_count").notNull().default(1),
    risingValue: integer("rising_value"),
    status: discoveryStatus("status").notNull().default("pending"),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    promotedKeywordId: text("promoted_keyword_id").references(
      () => keywords.id,
    ),
  },
  (table) => [
    uniqueIndex("discoveries_query_seed_idx").on(table.query, table.seedQuery),
  ],
);
