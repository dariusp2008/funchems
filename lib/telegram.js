const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;
const TOPIC_ID = process.env.TELEGRAM_TOPIC_ID || "";

async function call(method, params) {
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params || {}),
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.description || "relay error");
  return json.result;
}

// Posts a visitor's help-page message into the group, tagged with a short
// session reference so agents can tell concurrent chats apart. Replies are
// matched back to the session by Telegram's reply_to_message in the webhook.
// Server-only: the bot token must never reach the browser.
export async function sendHelpMessage(text, sessionId) {
  const ref = String(sessionId || "").replace(/-/g, "").slice(0, 8).toUpperCase();
  const prefix = ref ? `Store chat [${ref}]: ` : "Store chat: ";
  const params = { chat_id: CHAT_ID, text: prefix + text };
  if (TOPIC_ID) params.message_thread_id = Number(TOPIC_ID);
  return call("sendMessage", params);
}

// Sends a message to any chat (group or private DM with the bot). Used by
// the webhook handler for the admin /start menu — separate from the
// group-scoped help relay above.
export async function tgSend(chatId, text, extra) {
  return call("sendMessage", { chat_id: chatId, text, parse_mode: "HTML", ...extra });
}

export async function tgEditMessage(chatId, messageId, text, extra) {
  return call("editMessageText", { chat_id: chatId, message_id: messageId, text, parse_mode: "HTML", ...extra });
}

export async function tgAnswerCallback(callbackQueryId, text, showAlert) {
  return call("answerCallbackQuery", { callback_query_id: callbackQueryId, text, show_alert: !!showAlert });
}
