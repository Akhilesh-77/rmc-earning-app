import { NextRequest, NextResponse } from "next/server";
import { getAdminRole, getRequestUser } from "@/lib/auth/session";
import { getServerAppOrigin } from "@/lib/auth/redirects";

/**
 * Server-side Next.js 16 proxy guarding /admin routes.
 * Redirects unauthenticated users to /login and non-admin users to /home
 * BEFORE any /admin HTML or UI is returned.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  const origin = getServerAppOrigin(request);
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.redirect(`${origin}/login?next=/admin`);
  }

  const role = await getAdminRole(user);
  if (!role) {
    return NextResponse.redirect(`${origin}/home`);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
