export type CronAuthFailure = { ok: false; response: Response };
export type CronAuthSuccess = { ok: true };

export function checkCronAuth(
  request: Request,
): CronAuthFailure | CronAuthSuccess {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return {
      ok: false,
      response: Response.json(
        { error: "CRON_SECRET is not configured" },
        { status: 500 },
      ),
    };
  }
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) {
    return {
      ok: false,
      response: Response.json({ error: "unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true };
}
