import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { supportTicketSchema } from "@/lib/validation/schemas";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = supportTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid support ticket." },
        { status: 400 }
      );
    }

    const user = await getRequestUser(request);
    const ticketNo = `RMC-SUP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { data: ticket, error } = await supabase
        .from("support_tickets")
        .insert({
          ticket_no: ticketNo,
          user_id: user?.uid || null,
          contact_email: parsed.data.contactEmail,
          category: parsed.data.category,
          subject: parsed.data.subject,
          status: "open",
          priority: "normal",
        })
        .select("id, ticket_no, status, created_at")
        .single();

      if (error || !ticket) {
        return NextResponse.json(
          { error: "Failed to save support ticket." },
          { status: 500 }
        );
      }

      await supabase.from("support_messages").insert({
        ticket_id: ticket.id,
        sender_user_id: user?.uid || null,
        sender_role: "member",
        body: parsed.data.message,
      });

      return NextResponse.json({
        ok: true,
        ticketNo: ticket.ticket_no,
        status: ticket.status,
        persisted: true,
      });
    }

    return NextResponse.json({
      ok: true,
      ticketNo,
      status: "open",
      persisted: false,
      note: "Saved in preview session only. Email support.rmc26@gmail.com for urgent queries.",
    });
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
}
