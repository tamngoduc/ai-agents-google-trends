import { runRecentRefresh } from "@/lib/refresh/recent-executor";

import { checkCronAuth } from "../auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(request: Request): Promise<Response> {
  const auth = checkCronAuth(request);
  if (!auth.ok) return auth.response;

  const summary = await runRecentRefresh();
  return Response.json(summary);
}
