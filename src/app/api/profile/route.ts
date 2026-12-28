import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { normalizeIndianMobile, profileUpdateSchema } from "@/lib/validation/schemas";

export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("profiles")
    .select(
      "user_id, member_code, email, email_verified, full_name, phone_optional, preferred_language, registration_completed, kyc_status, account_status, avatar_url, created_at"
    )
    .eq("user_id", user.uid)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Could not load profile." }, { status: 500 });
  }
  return NextResponse.json({ profile: data });
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }
    const json = await request.json();
    const parsed = profileUpdateSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Check your inputs." },
        { status: 400 }
      );
    }

    let normalizedMobile: string | null | undefined = undefined;
    if (parsed.data.phoneOptional !== undefined) {
      if (parsed.data.phoneOptional === "") {
        normalizedMobile = null;
      } else {
        const clean = normalizeIndianMobile(parsed.data.phoneOptional);
        if (!clean) {
          return NextResponse.json(
            { error: "Enter a valid 10-digit Indian mobile number." },
            { status: 400 }
          );
        }
        normalizedMobile = clean;
      }
    }

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json({ error: "Database not configured." }, { status: 503 });
    }

    if (normalizedMobile) {
      const { data: owner } = await supabase
        .from("profiles")
        .select("user_id")
        .eq("phone_optional", normalizedMobile)
        .neq("user_id", user.uid)
        .maybeSingle();

      if (owner) {
        return NextResponse.json(
          { error: "This mobile number is already registered to another RMC account." },
          { status: 409 }
        );
      }
    }

    const updatePayload: Record<string, unknown> = {
      full_name: parsed.data.fullName,
    };
    if (normalizedMobile !== undefined) {
      updatePayload.phone_optional = normalizedMobile;
    }

    const { error } = await supabase
      .from("profiles")
      .update(updatePayload)
      .eq("user_id", user.uid);

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "This mobile number is already registered to another RMC account." },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: "Could not save profile." }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      fullName: parsed.data.fullName,
      phoneOptional: normalizedMobile ?? null,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
