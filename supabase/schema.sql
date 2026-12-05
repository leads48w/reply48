-- Reply48 synthetic prototype schema.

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

alter table unlocks add column if not exists refund_grant_id text;
alter table unlocks add column if not exists refund_pending boolean not null default false;
alter table unlocks add column if not exists refund_started_at timestamptz;

create or replace function public.reserve_unlock(seller uuid, lead uuid, credit_limit int)
returns unlocks language plpgsql set search_path = public as $$
declare reservation unlocks;
begin
  perform 1 from profiles where id = seller and role = 'seller' and verified_status = 'Tier 1 Verified' for update;
  if not found then raise exception 'Seller verification is needed.'; end if;
  perform 1 from leads where id = lead and status <> 'closed' for update;
  if not found then raise exception 'Lead is unavailable.'; end if;
  select * into reservation from unlocks where seller_id = seller and lead_id = lead;
  if found then return reservation; end if;
  if (select count(*) from unlocks where lead_id = lead) >= 3
    then raise exception 'This lead has reached its three-seller limit.'; end if;
  if (select count(*) from unlocks where seller_id = seller) >= credit_limit
    then raise exception 'No credits left. Buy credits in Wallet.'; end if;
  insert into unlocks (seller_id, lead_id) values (seller, lead) returning * into reservation;
  return reservation;
end;
$$;
revoke all on function public.reserve_unlock(uuid, uuid, int) from public, anon, authenticated;
grant execute on function public.reserve_unlock(uuid, uuid, int) to service_role;

grant select, insert, update, delete on profiles, leads, unlocks, contacts to service_role;
