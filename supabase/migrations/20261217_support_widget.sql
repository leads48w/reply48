alter table public.support_tickets
  alter column profile_id drop not null,
  add column if not exists guest_key text,
  add column if not exists widget_context jsonb,
  add column if not exists ops_replied_at timestamptz;

alter table public.support_messages alter column sender_id drop not null;
