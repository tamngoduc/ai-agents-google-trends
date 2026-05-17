import { runRecentRefresh } from "@/lib/refresh/recent-executor";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.REFRESH_TRIGGER_SECRET;
  if (!secret) {
    return Response.json(
      { error: "REFRESH_TRIGGER_SECRET is not configured" },
      { status: 500 },
    );
  }
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const summary = await runRecentRefresh();
  return Response.json(summary);
}
