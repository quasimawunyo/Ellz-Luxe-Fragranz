-- Remembers a WhatsApp message id so a retried webhook does not answer twice.

create table if not exists public.whatsapp_inbound (
  message_id text primary key,
  received_at timestamptz not null default now()
);

alter table public.whatsapp_inbound enable row level security;
