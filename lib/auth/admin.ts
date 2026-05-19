import { cookies } from "next/headers";

import { SESSION_COOKIE_NAME, verifySessionCookieValue } from "./session";

export async function isAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  return verifySessionCookieValue(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) {
    throw new Error("unauthorized");
  }
}
