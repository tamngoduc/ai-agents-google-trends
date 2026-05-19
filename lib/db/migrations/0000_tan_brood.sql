CREATE TYPE "public"."discovery_status" AS ENUM('pending', 'promoted', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."keyword_source" AS ENUM('seed', 'discovered');--> statement-breakpoint
CREATE TYPE "public"."keyword_status" AS ENUM('tracked', 'pending', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."refresh_call_data_type" AS ENUM('timeseries', 'related_queries');--> statement-breakpoint
CREATE TYPE "public"."refresh_run_status" AS ENUM('running', 'ok', 'partial', 'error', 'quota_blocked');--> statement-breakpoint
CREATE TYPE "public"."refresh_run_tier" AS ENUM('recent', 'macro', 'discovery');--> statement-breakpoint
CREATE TABLE "categories" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"display_order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "discoveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"query" text NOT NULL,
	"seed_query" text NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"occurrence_count" integer DEFAULT 1 NOT NULL,
	"rising_value" integer,
	"status" "discovery_status" DEFAULT 'pending' NOT NULL,
	"resolved_at" timestamp with time zone,
	"promoted_keyword_id" text
);
--> statement-breakpoint
CREATE TABLE "keywords" (
	"id" text PRIMARY KEY NOT NULL,
	"query" text NOT NULL,
	"label" text NOT NULL,
	"category_id" text,
	"is_anchor" boolean DEFAULT false NOT NULL,
	"status" "keyword_status" DEFAULT 'tracked' NOT NULL,
	"source" "keyword_source" DEFAULT 'seed' NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	"promoted_at" timestamp with time zone,
	"dismissed_at" timestamp with time zone,
	CONSTRAINT "keywords_query_unique" UNIQUE("query")
);
--> statement-breakpoint
CREATE TABLE "refresh_calls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"tier" "refresh_run_tier" NOT NULL,
	"region_code" text NOT NULL,
	"serpapi_date" text NOT NULL,
	"keywords_queried" text[] NOT NULL,
	"data_type" "refresh_call_data_type" NOT NULL,
	"response_json" jsonb NOT NULL,
	"http_status" integer NOT NULL,
	"called_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "refresh_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tier" "refresh_run_tier" NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"status" "refresh_run_status" NOT NULL,
	"calls_made" integer DEFAULT 0 NOT NULL,
	"error_message" text
);
--> statement-breakpoint
CREATE TABLE "regions" (
	"code" text PRIMARY KEY NOT NULL,
	"serpapi_geo" text NOT NULL,
	"label" text NOT NULL,
	"display_order" integer NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trend_points" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"keyword_id" text NOT NULL,
	"region_code" text NOT NULL,
	"tier" "refresh_run_tier" NOT NULL,
	"refresh_run_id" uuid NOT NULL,
	"bucket_ts" timestamp with time zone NOT NULL,
	"raw_value" integer NOT NULL,
	"anchor_value" integer NOT NULL,
	"normalized_value" real
);
--> statement-breakpoint
ALTER TABLE "discoveries" ADD CONSTRAINT "discoveries_promoted_keyword_id_keywords_id_fk" FOREIGN KEY ("promoted_keyword_id") REFERENCES "public"."keywords"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "keywords" ADD CONSTRAINT "keywords_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refresh_calls" ADD CONSTRAINT "refresh_calls_run_id_refresh_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."refresh_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refresh_calls" ADD CONSTRAINT "refresh_calls_region_code_regions_code_fk" FOREIGN KEY ("region_code") REFERENCES "public"."regions"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trend_points" ADD CONSTRAINT "trend_points_keyword_id_keywords_id_fk" FOREIGN KEY ("keyword_id") REFERENCES "public"."keywords"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trend_points" ADD CONSTRAINT "trend_points_region_code_regions_code_fk" FOREIGN KEY ("region_code") REFERENCES "public"."regions"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trend_points" ADD CONSTRAINT "trend_points_refresh_run_id_refresh_runs_id_fk" FOREIGN KEY ("refresh_run_id") REFERENCES "public"."refresh_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "discoveries_query_seed_idx" ON "discoveries" USING btree ("query","seed_query");--> statement-breakpoint
CREATE UNIQUE INDEX "keywords_only_one_anchor_idx" ON "keywords" USING btree (((1))) WHERE "keywords"."is_anchor";--> statement-breakpoint
CREATE UNIQUE INDEX "trend_points_unique_bucket_idx" ON "trend_points" USING btree ("keyword_id","region_code","tier","refresh_run_id","bucket_ts");--> statement-breakpoint
CREATE INDEX "trend_points_lookup_idx" ON "trend_points" USING btree ("keyword_id","region_code","tier","bucket_ts");--> statement-breakpoint
CREATE INDEX "trend_points_run_idx" ON "trend_points" USING btree ("refresh_run_id");