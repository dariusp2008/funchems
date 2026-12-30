-- Per-session Help Center live chat migration.
-- Run this once in the Supabase SQL Editor BEFORE deploying the updated chat code.
-- Safe to re-run. Existing rows keep session_id = NULL, so they are hidden from
-- every browser session without being deleted.

alter table help_chat_messages
  add column if not exists session_id uuid,
  add column if not exists telegram_chat_id text,
  add column if not exists telegram_message_id bigint;

create index if not exists help_chat_messages_session_idx
  on help_chat_messages (session_id, id);

create index if not exists help_chat_messages_telegram_message_idx
  on help_chat_messages (telegram_chat_id, telegram_message_id);

-- Optional cleanup after confirming the updated chat works in production:
-- delete from help_chat_messages where session_id is null;
