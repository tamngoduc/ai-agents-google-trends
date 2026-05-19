const SERPAPI_ENDPOINT = "https://serpapi.com/search.json";
const RETRY_BACKOFF_MS = 500;

export type SerpApiTimeseriesParams = {
  queries: string[];
  geo: string;
  date: string;
  tz: number;
};

export type SerpApiRelatedQueriesParams = {
  query: string;
  geo: string;
  date: string;
  tz: number;
};

export type SerpApiBucket = {
  timestamp: number;
  values: { query: string; extractedValue: number }[];
};

export type SerpApiRisingQuery = {
  query: string;
  extractedValue: number;
};

export type SerpApiTimeseriesSuccess = {
  ok: true;
  httpStatus: number;
  rawJson: unknown;
  buckets: SerpApiBucket[];
};

export type SerpApiTimeseriesFailure = {
  ok: false;
  httpStatus: number;
  rawJson: unknown;
  error: string;
};

export type SerpApiTimeseriesResult =
  | SerpApiTimeseriesSuccess
  | SerpApiTimeseriesFailure;

export type SerpApiRelatedQueriesSuccess = {
  ok: true;
  httpStatus: number;
  rawJson: unknown;
  rising: SerpApiRisingQuery[];
};

export type SerpApiRelatedQueriesFailure = {
  ok: false;
  httpStatus: number;
  rawJson: unknown;
  error: string;
};

export type SerpApiRelatedQueriesResult =
  | SerpApiRelatedQueriesSuccess
  | SerpApiRelatedQueriesFailure;

type RawTimelineValue = {
  query?: string;
  extracted_value?: number;
};

type RawTimelineEntry = {
  timestamp?: string;
  values?: RawTimelineValue[];
};

type RawTimeseriesResponse = {
  interest_over_time?: {
    timeline_data?: RawTimelineEntry[];
  };
};

type RawRisingEntry = {
  query?: string;
  extracted_value?: number;
};

type RawRelatedQueriesResponse = {
  related_queries?: {
    rising?: RawRisingEntry[];
  };
};

function readApiKey(): string {
  const key = process.env.SERPAPI_API_KEY;
  if (!key) {
    throw new Error(
      "SERPAPI_API_KEY is not set. Add it to .env before triggering a refresh.",
    );
  }
  return key;
}

function buildUrl(params: SerpApiTimeseriesParams, apiKey: string): string {
  const url = new URL(SERPAPI_ENDPOINT);
  url.searchParams.set("engine", "google_trends");
  url.searchParams.set("data_type", "TIMESERIES");
  url.searchParams.set("q", params.queries.join(","));
  url.searchParams.set("geo", params.geo);
  url.searchParams.set("date", params.date);
  url.searchParams.set("tz", String(params.tz));
  url.searchParams.set("api_key", apiKey);
  return url.toString();
}

function buildRelatedQueriesUrl(
  params: SerpApiRelatedQueriesParams,
  apiKey: string,
): string {
  const url = new URL(SERPAPI_ENDPOINT);
  url.searchParams.set("engine", "google_trends");
  url.searchParams.set("data_type", "RELATED_QUERIES");
  url.searchParams.set("q", params.query);
  url.searchParams.set("geo", params.geo);
  url.searchParams.set("date", params.date);
  url.searchParams.set("tz", String(params.tz));
  url.searchParams.set("api_key", apiKey);
  return url.toString();
}

async function readJsonBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { raw_text: text };
  }
}

function parseRising(rawJson: unknown): SerpApiRisingQuery[] {
  const root = rawJson as RawRelatedQueriesResponse | null;
  const rising = root?.related_queries?.rising ?? [];
  const out: SerpApiRisingQuery[] = [];
  for (const entry of rising) {
    if (typeof entry?.query !== "string") continue;
    if (typeof entry?.extracted_value !== "number") continue;
    out.push({ query: entry.query, extractedValue: entry.extracted_value });
  }
  return out;
}

function parseBuckets(rawJson: unknown): SerpApiBucket[] {
  const root = rawJson as RawTimeseriesResponse | null;
  const timeline = root?.interest_over_time?.timeline_data ?? [];
  const buckets: SerpApiBucket[] = [];
  for (const entry of timeline) {
    const timestampStr = entry.timestamp;
    const values = entry.values;
    if (!timestampStr || !Array.isArray(values)) continue;
    const timestamp = Number.parseInt(timestampStr, 10);
    if (!Number.isFinite(timestamp)) continue;
    const parsedValues = values
      .filter(
        (v): v is { query: string; extracted_value: number } =>
          typeof v?.query === "string" &&
          typeof v?.extracted_value === "number",
      )
      .map((v) => ({ query: v.query, extractedValue: v.extracted_value }));
    buckets.push({ timestamp, values: parsedValues });
  }
  return buckets;
}

function isRetryable(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function attemptOnce(
  params: SerpApiTimeseriesParams,
  apiKey: string,
): Promise<SerpApiTimeseriesResult> {
  const response = await fetch(buildUrl(params, apiKey), { cache: "no-store" });
  const rawJson = await readJsonBody(response);
  if (!response.ok) {
    return {
      ok: false,
      httpStatus: response.status,
      rawJson,
      error: `SerpApi returned HTTP ${response.status}`,
    };
  }
  return {
    ok: true,
    httpStatus: response.status,
    rawJson,
    buckets: parseBuckets(rawJson),
  };
}

export async function fetchTimeseries(
  params: SerpApiTimeseriesParams,
): Promise<SerpApiTimeseriesResult> {
  if (params.queries.length === 0 || params.queries.length > 5) {
    throw new Error(
      `SerpApi TIMESERIES requires 1-5 queries, got ${params.queries.length}`,
    );
  }
  const apiKey = readApiKey();
  const first = await attemptOnce(params, apiKey);
  if (first.ok || !isRetryable(first.httpStatus)) {
    return first;
  }
  await sleep(RETRY_BACKOFF_MS);
  return attemptOnce(params, apiKey);
}

async function attemptRelatedQueriesOnce(
  params: SerpApiRelatedQueriesParams,
  apiKey: string,
): Promise<SerpApiRelatedQueriesResult> {
  const response = await fetch(buildRelatedQueriesUrl(params, apiKey), {
    cache: "no-store",
  });
  const rawJson = await readJsonBody(response);
  if (!response.ok) {
    return {
      ok: false,
      httpStatus: response.status,
      rawJson,
      error: `SerpApi returned HTTP ${response.status}`,
    };
  }
  return {
    ok: true,
    httpStatus: response.status,
    rawJson,
    rising: parseRising(rawJson),
  };
}

export async function fetchRelatedQueries(
  params: SerpApiRelatedQueriesParams,
): Promise<SerpApiRelatedQueriesResult> {
  const apiKey = readApiKey();
  const first = await attemptRelatedQueriesOnce(params, apiKey);
  if (first.ok || !isRetryable(first.httpStatus)) {
    return first;
  }
  await sleep(RETRY_BACKOFF_MS);
  return attemptRelatedQueriesOnce(params, apiKey);
}
