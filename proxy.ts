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
    const target=new URL("/login?required=1",request.url);
    if(pathname==="/buyer/post"||pathname.startsWith("/leads/"))target.searchParams.set("next",pathname);
    return NextResponse.redirect(target);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/seller/:path*", "/buyer/:path*", "/leads/:path*", "/role"],
};
