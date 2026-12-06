create table if not exists support_messages(
 id uuid primary key default gen_random_uuid(), ticket_id uuid not null references support_tickets,
 sender_id uuid not null references profiles, from_ops boolean not null, message text not null,
 created_at timestamptz not null default now());
alter table support_messages enable row level security;
revoke all on support_messages from public,anon,authenticated;
grant all on support_messages to service_role;
create index if not exists support_messages_by_ticket on support_messages(ticket_id,created_at);
