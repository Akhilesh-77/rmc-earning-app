import { NextRequest, NextResponse } from "next/server";
import { consentAcceptanceSchema } from "@/lib/validation/schemas";
import { getLegalDocument, legalDocumentContentText } from "@/config/legal-docs";
import { getIpPrefix, sha256Hex } from "@/lib/security/crypto";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = consentAcceptanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Consent is required." },
        { status: 400 }
      );
    }

    const user = await getRequestUser(request);
    const docs = [
      { slug: "user-agreement", version: parsed.data.userAgreementVersion },
      { slug: "terms-and-conditions", version: parsed.data.termsVersion },
      { slug: "privacy-policy", version: parsed.data.privacyVersion },
    ].map((item) => {
      const def = getLegalDocument(item.slug);
      return {
        ...item,
        sha256: def ? sha256Hex(legalDocumentContentText(def)) : "unknown",
      };
    });

    const ipPrefix = getIpPrefix(request.headers.get("x-forwarded-for"));
    const acceptedAt = new Date().toISOString();

    const supabase = getSupabaseAdminClient();
    if (supabase && user) {
      for (const d of docs) {
        const { data: docRow } = await supabase
          .from("legal_documents")
          .select("id")
          .eq("slug", d.slug)
          .eq("version", d.version)
          .maybeSingle();

        if (docRow?.id) {
          await supabase.from("legal_acceptances").upsert(
            {
              user_id: user.uid,
              document_id: docRow.id,
              document_slug: d.slug,
              document_version: d.version,
              document_sha256: d.sha256,
              accepted_at: acceptedAt,
              ip_prefix: ipPrefix,
              user_agent: request.headers.get("user-agent")?.slice(0, 200) || null,
            },
            { onConflict: "user_id,document_id" }
          );
        }
      }
    }

    return NextResponse.json({
      ok: true,
      acceptedAt,
      documents: docs,
      persisted: Boolean(supabase && user),
    });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
