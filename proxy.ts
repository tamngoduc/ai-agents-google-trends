import { NextResponse, type NextRequest } from "next/server";

import {
  SESSION_COOKIE_NAME,
  verifySessionCookieValue,
} from "@/lib/auth/session";

// Next.js server actions are POSTed with this request header.
const SERVER_ACTION_HEADER = "next-action";

export function proxy(request: NextRequest): NextResponse {
  const cookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const isAuthed = verifySessionCookieValue(cookie);

  if (request.nextUrl.pathname.startsWith("/api/admin/")) {
    if (isAuthed) return NextResponse.next();
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // The login form posts a server action while the user is anonymous; that
  // path must stay reachable. Every other server action requires a session.
  if (
    request.method === "POST" &&
    request.headers.has(SERVER_ACTION_HEADER) &&
    !request.nextUrl.pathname.startsWith("/login") &&
    !isAuthed
  ) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/admin/:path*",
    "/((?!_next/|favicon.ico|api/cron|api/refresh).*)",
  ],
};
