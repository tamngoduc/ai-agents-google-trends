import { runDiscoveryRefresh } from "@/lib/refresh/discovery-executor";
import { runMacroRefresh } from "@/lib/refresh/macro-executor";

import { checkCronAuth } from "../auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 800;

export async function GET(request: Request): Promise<Response> {
  const auth = checkCronAuth(request);
  if (!auth.ok) return auth.response;

  const macro = await runMacroRefresh();
  const discovery = await runDiscoveryRefresh();
  return Response.json({ macro, discovery });
}
