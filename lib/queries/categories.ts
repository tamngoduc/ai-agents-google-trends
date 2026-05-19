import { asc } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { categories } from "@/lib/db/schema";

export type CategoryOption = {
  id: string;
  label: string;
};

export async function listCategories(): Promise<CategoryOption[]> {
  return db
    .select({ id: categories.id, label: categories.label })
    .from(categories)
    .orderBy(asc(categories.displayOrder));
}
