import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/config";

export function proxy(request: NextRequest) {
  const session = request.cookies.get(SESSION_COOKIE)?.value;
  const { pathname } = request.nextUrl;
  const gated =
    pathname.startsWith("/seller") ||
    pathname.startsWith("/buyer") ||
    pathname.startsWith("/leads") ||
    pathname.startsWith("/role");

  if (gated && !session) {
    return NextResponse.redirect(new URL("/login?required=1", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/seller/:path*", "/buyer/:path*", "/leads/:path*", "/role"],
};
