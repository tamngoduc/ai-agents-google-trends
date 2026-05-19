import { asc, eq } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { regions } from "@/lib/db/schema";

export type RegionOption = {
  code: string;
  label: string;
};

export async function listEnabledRegions(): Promise<RegionOption[]> {
  return db
    .select({ code: regions.code, label: regions.label })
    .from(regions)
    .where(eq(regions.enabled, true))
    .orderBy(asc(regions.displayOrder));
}
