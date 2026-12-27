import { NextRequest, NextResponse } from "next/server";
import { getAdminRole, getRequestUser } from "@/lib/auth/session";

/**
 * Server-verified identity & role endpoint.
 * Frontend uses this strictly for UI visibility; every protected API enforces
 * role checks independently on the server.
 */
export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.json({
      authenticated: false,
      uid: null,
      email: null,
      emailVerified: false,
      isAdmin: false,
      role: null,
    });
  }

  const role = await getAdminRole(user);
  return NextResponse.json({
    authenticated: true,
    uid: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
    isAdmin: Boolean(role),
    role,
  });
}
