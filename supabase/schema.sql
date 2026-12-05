-- Demo schema. Stripe meter events stay null until Prompt B.

create table if not exists profiles (
  id uuid primary key,
  email text unique not null,
  role text check (role in ('buyer', 'seller')),
  company_name text,
  country text,
  verified_status text,
  seller_hs_codes text[] default '{}',
  ship_countries text[] default '{}',
  accepted_terms text[] default '{}'
);

create table if not exists leads (
  id uuid primary key,
  buyer_company text not null,
  product text not null,
  hs_code text not null,
  quantity numeric not null,
  unit text not null,
  country text not null,
  port text not null,
  payment_terms text not null,
  supplier_country_allowed text not null,
  match_score integer default 0,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table if not exists unlocks (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references profiles (id),
  lead_id uuid not null references leads (id),
  stripe_meter_event_id text,
  reply_status text not null default 'none',
  unlocked_at timestamptz not null default now(),
  unique (seller_id, lead_id)
);

alter table profiles add column if not exists stripe_customer_id text unique;

create table if not exists contacts (
  lead_id uuid primary key references leads (id) on delete cascade,
  desk_label text not null,
  email text not null,
  phone text not null
);

alter table profiles enable row level security;
alter table leads enable row level security;
alter table unlocks enable row level security;
alter table contacts enable row level security;

create or replace function public.post_verified_need(need jsonb)
returns void language plpgsql set search_path = public as $$
declare new_lead leads;
begin
  new_lead := jsonb_populate_record(null::leads, need);
  insert into leads select (new_lead).*;
  insert into contacts (lead_id, desk_label, email, phone)
  values (new_lead.id, new_lead.buyer_company || ' desk',
          'buyer-' || left(new_lead.id::text, 8) || '@demo.test', '+00 111 000 0099');
end;
$$;
revoke all on function public.post_verified_need(jsonb) from public, anon, authenticated;
grant execute on function public.post_verified_need(jsonb) to service_role;
