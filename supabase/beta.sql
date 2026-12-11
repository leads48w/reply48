-- Sandbox purchases are separate from the credit ledger. One report per need.
create table if not exists public.sourcing_briefs(
 lead_id uuid primary key references public.leads,
 buyer_id uuid not null references public.profiles,
 session_id text unique not null,
 paid_at timestamptz not null default now(),
 report jsonb not null
);
alter table public.sourcing_briefs enable row level security;
revoke all on public.sourcing_briefs from public, anon, authenticated;
grant select,insert on public.sourcing_briefs to service_role;
