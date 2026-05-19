"use server";

import { randomUUID } from "node:crypto";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db/client";
import { discoveries, keywords } from "@/lib/db/schema";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function promoteDiscovery(id: string): Promise<ActionResult> {
  await requireAdmin();

  const [discovery] = await db
    .select({ id: discoveries.id, query: discoveries.query })
    .from(discoveries)
    .where(and(eq(discoveries.id, id), eq(discoveries.status, "pending")))
    .limit(1);

  if (!discovery) {
    return { ok: false, error: "Discovery not found or already resolved." };
  }

  const keywordId = generateKeywordId(discovery.query);
  const now = new Date();

  try {
    await db.batch([
      db.insert(keywords).values({
        id: keywordId,
        query: discovery.query,
        label: deriveLabel(discovery.query),
        categoryId: null,
        isAnchor: false,
        status: "tracked",
        source: "discovered",
      }),
      db
        .update(discoveries)
        .set({
          status: "promoted",
          promotedKeywordId: keywordId,
          resolvedAt: now,
        })
        .where(
          and(eq(discoveries.id, discovery.id), eq(discoveries.status, "pending")),
        ),
    ]);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Promote failed.",
    };
  }

  revalidatePath("/");
  return { ok: true };
}

export async function dismissDiscovery(id: string): Promise<ActionResult> {
  await requireAdmin();

  const result = await db
    .update(discoveries)
    .set({ status: "dismissed", resolvedAt: new Date() })
    .where(and(eq(discoveries.id, id), eq(discoveries.status, "pending")))
    .returning({ id: discoveries.id });

  if (result.length === 0) {
    return { ok: false, error: "Discovery not found or already resolved." };
  }

  revalidatePath("/");
  return { ok: true };
}

function deriveLabel(query: string): string {
  return query
    .trim()
    .split(/\s+/)
    .map((word) =>
      word.length === 0
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join(" ");
}

function generateKeywordId(query: string): string {
  const slug = query
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = randomUUID().slice(0, 8);
  return slug.length > 0 ? `${slug}-${suffix}` : `discovered-${suffix}`;
}
