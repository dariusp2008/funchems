import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { sendHelpMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";

// Backs the help-page chat widget. Each tab owns a random session_id stored in
// sessionStorage; rows from before per-session isolation have session_id NULL
// and are never returned. Support replies arrive via the Telegram webhook.
const NO_STORE = { "Cache-Control": "private, no-store" };
const SESSION_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_MESSAGE_LENGTH = 3500;

function validSessionId(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return SESSION_ID_RE.test(trimmed) ? trimmed.toLowerCase() : null;
}

export async function GET(request) {
  const sessionId = validSessionId(request.headers.get("x-help-chat-session"));

  // Returning an empty log (rather than an error) also clears old global logs
  // still held in memory by browser tabs running the pre-isolation script.
  if (!sessionId) {
    return NextResponse.json({ ok: true, messages: [] }, { headers: NO_STORE });
  }

  const { data, error } = await supabaseAdmin()
    .from("help_chat_messages")
    .select("id,from_role,text,created_at")
    .eq("session_id", sessionId)
    .order("id", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: NO_STORE });
  }

  return NextResponse.json(
    { ok: true, messages: (data || []).reverse() },
    { headers: NO_STORE }
  );
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const sessionId = validSessionId(body && body.sessionId);
  const text = typeof (body && body.text) === "string" ? body.text.trim() : "";

  if (!sessionId) {
    return NextResponse.json({ ok: false, error: "invalid session" }, { status: 400, headers: NO_STORE });
  }
  if (!text) {
    return NextResponse.json({ ok: false, error: "empty message" }, { status: 400, headers: NO_STORE });
  }
  if (text.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json({ ok: false, error: "message too long" }, { status: 400, headers: NO_STORE });
  }

  let sent;
  try {
    sent = await sendHelpMessage(text, sessionId);
  } catch (e) {
    console.error("help chat delivery failed", e);
    return NextResponse.json({ ok: false, error: "delivery failed" }, { status: 502, headers: NO_STORE });
  }

  const admin = supabaseAdmin();
  const { data, error } = await admin
    .from("help_chat_messages")
    .insert({
      session_id: sessionId,
      from_role: "visitor",
      text,
      telegram_chat_id: String(sent.chat.id),
      telegram_message_id: sent.message_id,
    })
    .select("id,from_role,text,created_at")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: NO_STORE });
  }

  return NextResponse.json({ ok: true, message: data }, { headers: NO_STORE });
}
