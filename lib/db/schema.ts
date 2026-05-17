import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  index,
} from "drizzle-orm/pg-core";

export const tierEnum = pgEnum("tier", ["recent", "macro", "discovery"]);

export const keywordStatusEnum = pgEnum("keyword_status", [
  "tracked",
  "pending",
  "dismissed",
]);

export const keywordSourceEnum = pgEnum("keyword_source", [
  "seed",
  "discovered",
]);

export const refreshRunStatusEnum = pgEnum("refresh_run_status", [
  "running",
  "ok",
  "partial",
  "error",
  "quota_blocked",
]);

export const refreshCallDataTypeEnum = pgEnum("refresh_call_data_type", [
  "timeseries",
  "related_queries",
]);

export const discoveryStatusEnum = pgEnum("discovery_status", [
  "pending",
  "promoted",
  "dismissed",
]);

export const categories = pgTable("categories", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  displayOrder: integer("display_order").notNull().default(0),
});

export const keywords = pgTable(
  "keywords",
  {
    id: text("id").primaryKey(),
    query: text("query").notNull().unique(),
    label: text("label").notNull(),
    categoryId: text("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    isAnchor: boolean("is_anchor").notNull().default(false),
    status: keywordStatusEnum("status").notNull().default("tracked"),
    source: keywordSourceEnum("source").notNull().default("seed"),
    addedAt: timestamp("added_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    promotedAt: timestamp("promoted_at", { withTimezone: true }),
    dismissedAt: timestamp("dismissed_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("keywords_single_anchor_idx")
      .on(sql`((1))`)
      .where(sql`${table.isAnchor}`),
  ],
);

export const regions = pgTable("regions", {
  code: text("code").primaryKey(),
  serpapiGeo: text("serpapi_geo").notNull().default(""),
  label: text("label").notNull(),
  displayOrder: integer("display_order").notNull().default(0),
  enabled: boolean("enabled").notNull().default(true),
});

export const refreshRuns = pgTable("refresh_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  tier: tierEnum("tier").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  status: refreshRunStatusEnum("status").notNull().default("running"),
  callsMade: integer("calls_made").notNull().default(0),
  errorMessage: text("error_message"),
});

export const refreshCalls = pgTable("refresh_calls", {
  id: uuid("id").primaryKey().defaultRandom(),
  runId: uuid("run_id")
    .notNull()
    .references(() => refreshRuns.id, { onDelete: "cascade" }),
  tier: tierEnum("tier").notNull(),
  regionCode: text("region_code")
    .notNull()
    .references(() => regions.code),
  serpapiDate: text("serpapi_date").notNull(),
  keywordsQueried: text("keywords_queried").array().notNull(),
  dataType: refreshCallDataTypeEnum("data_type").notNull(),
  responseJson: jsonb("response_json"),
  httpStatus: integer("http_status").notNull(),
  calledAt: timestamp("called_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const trendPoints = pgTable(
  "trend_points",
  {
    id: bigserial("id", { mode: "bigint" }).primaryKey(),
    keywordId: text("keyword_id")
      .notNull()
      .references(() => keywords.id, { onDelete: "cascade" }),
    regionCode: text("region_code")
      .notNull()
      .references(() => regions.code),
    tier: tierEnum("tier").notNull(),
    refreshRunId: uuid("refresh_run_id")
      .notNull()
      .references(() => refreshRuns.id, { onDelete: "cascade" }),
    bucketTs: timestamp("bucket_ts", { withTimezone: true }).notNull(),
    rawValue: integer("raw_value").notNull(),
    anchorValue: integer("anchor_value").notNull(),
    normalizedValue: real("normalized_value"),
  },
  (table) => [
    uniqueIndex("trend_points_unique_idx").on(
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
    status: discoveryStatusEnum("status").notNull().default("pending"),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    promotedKeywordId: text("promoted_keyword_id").references(
      () => keywords.id,
      { onDelete: "set null" },
    ),
  },
  (table) => [
    uniqueIndex("discoveries_query_seed_idx").on(table.query, table.seedQuery),
  ],
);
