import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, getSecret, verifySession } from "@/lib/session";

/** First line of defence for the admin. Pages, actions and API routes also check the session themselves. */
export async function proxy(req: NextRequest) {
  if (req.nextUrl.pathname === "/admin/login") return NextResponse.next();
  if (await verifySession(req.cookies.get(SESSION_COOKIE)?.value, getSecret())) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/login", req.url));
}
// /api/admin/upload is deliberately not matched: proxy caps request bodies at 10 MB, which would truncate videos.
export const config = { matcher: ["/admin/:path*"] };
