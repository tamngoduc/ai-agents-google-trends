export const DISCOVERY_SEED_QUERIES = [
  "ai agent",
  "ai coding agent",
  "ai assistant",
  "llm agent",
] as const;

export type DiscoverySeedQuery = (typeof DISCOVERY_SEED_QUERIES)[number];
