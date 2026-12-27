import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  const supabase = getSupabaseAdminClient();
  if (!supabase || !user) {
    return NextResponse.json({
      persisted: false,
      code: null,
      stats: { totalAttributed: 0, verified: 0 },
      history: [],
    });
  }

  const { data: code, error: codeErr } = await supabase.rpc(
    "ensure_user_referral_code",
    { p_user_id: user.uid }
  );

  if (codeErr) {
    return NextResponse.json(
      { error: "Could not load referral code." },
      { status: 500 }
    );
  }

  const { data: history } = await supabase
    .from("referral_attributions")
    .select("id, referred_user_id, referral_code, status, created_at")
    .eq("referrer_user_id", user.uid)
    .order("created_at", { ascending: false })
    .limit(100);

  const rows = history || [];
  return NextResponse.json({
    persisted: true,
    code: String(code),
    stats: {
      totalAttributed: rows.length,
      verified: rows.filter((r) => r.status === "verified").length,
    },
    history: rows,
  });
}

export async function POST(request: NextRequest) {
  const user = await getRequestUser(request);
  const supabase = getSupabaseAdminClient();
  if (!supabase || !user) {
    return NextResponse.json(
      { error: "Sign in required to apply a referral code." },
      { status: 401 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as { code?: string };
  const code = body.code?.trim();
  if (!code || code.length < 4) {
    return NextResponse.json({ error: "Enter a valid referral code." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("attribute_referral_code", {
    p_referred_user_id: user.uid,
    p_code: code,
  });

  if (error) {
    return NextResponse.json({ error: "Could not apply code." }, { status: 500 });
  }

  return NextResponse.json(data);
}
