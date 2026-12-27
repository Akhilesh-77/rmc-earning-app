import { NextRequest, NextResponse } from "next/server";
import {
  getSupabaseAdminClient,
  getSupabaseAnonServerClient,
} from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { accessToken?: string };
    const accessToken = body.accessToken?.trim();
    if (!accessToken) {
      return NextResponse.json({ error: "Missing access token." }, { status: 400 });
    }

    const client = getSupabaseAdminClient() || getSupabaseAnonServerClient();
    if (!client) {
      return NextResponse.json(
        { error: "Supabase is not configured on this server." },
        { status: 503 }
      );
    }

    const { data, error } = await client.auth.getUser(accessToken);
    if (error || !data?.user) {
      return NextResponse.json({ error: "Invalid session token." }, { status: 401 });
    }

    const response = NextResponse.json({
      ok: true,
      uid: data.user.id,
      email: data.user.email || null,
      emailVerified: Boolean(data.user.email_confirmed_at),
    });

    response.cookies.set("rmc_sb_token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60,
    });

    return response;
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set("rmc_sb_token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
