import type { refreshRunTier } from "@/lib/db/schema";

type Tier = (typeof refreshRunTier.enumValues)[number];

const MAX_QUERIES_PER_BATCH = 5;
const MAX_REAL_KEYWORDS_PER_BATCH = MAX_QUERIES_PER_BATCH - 1;

export type PlanKeyword = {
  id: string;
  query: string;
  categoryId: string | null;
};

export type PlanAnchor = {
  id: string;
  query: string;
};

export type PlanRegion = {
  code: string;
  serpapiGeo: string;
};

export type BatchKeyword = {
  id: string;
  query: string;
};

export type Batch = {
  tier: Tier;
  region: PlanRegion;
  anchor: BatchKeyword;
  keywords: BatchKeyword[];
  queries: string[];
};

export type PlanInput = {
  tier: Tier;
  region: PlanRegion;
  anchor: PlanAnchor;
  keywords: PlanKeyword[];
};

function compareByCategoryThenId(a: PlanKeyword, b: PlanKeyword): number {
  const ca = a.categoryId ?? "";
  const cb = b.categoryId ?? "";
  if (ca !== cb) return ca < cb ? -1 : 1;
  if (a.id !== b.id) return a.id < b.id ? -1 : 1;
  return 0;
}

export function planBatches(input: PlanInput): Batch[] {
  const sorted = [...input.keywords].sort(compareByCategoryThenId);
  const batches: Batch[] = [];
  for (let i = 0; i < sorted.length; i += MAX_REAL_KEYWORDS_PER_BATCH) {
    const chunk = sorted
      .slice(i, i + MAX_REAL_KEYWORDS_PER_BATCH)
      .map((k) => ({ id: k.id, query: k.query }));
    batches.push({
      tier: input.tier,
      region: input.region,
      anchor: { id: input.anchor.id, query: input.anchor.query },
      keywords: chunk,
      queries: [input.anchor.query, ...chunk.map((k) => k.query)],
    });
  }
  return batches;
}
