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

alter table public.leads add column if not exists supplier_profile_id uuid unique references public.profiles(id);

create or replace function public.sync_supplier_listing() returns trigger
language plpgsql set search_path = public as $$
declare listing_id uuid;
begin
  if new.role is distinct from 'seller' then return new; end if;
  insert into leads (id,supplier_profile_id,buyer_company,product,hs_code,quantity,unit,country,port,payment_terms,supplier_country_allowed,status)
  values (gen_random_uuid(),new.id,new.company_name,'Supplier catalog',array_to_string(new.seller_hs_codes, ', '),0,'',new.country,
          array_to_string(new.ship_countries, ', '),array_to_string(new.accepted_terms, ', '),new.country,
          case when new.verified_status = 'Tier 1 Verified' then 'open' else 'closed' end)
  on conflict (supplier_profile_id) do update set buyer_company=excluded.buyer_company,
     hs_code=excluded.hs_code,country=excluded.country,port=excluded.port,payment_terms=excluded.payment_terms,status=excluded.status
  returning id into listing_id;
  insert into contacts (lead_id,desk_label,email,phone)
  values (listing_id,new.company_name || ' desk','supplier-' || left(new.id::text,8) || '@demo.test','+00 111 000 0000')
  on conflict (lead_id) do update set desk_label=excluded.desk_label;
  return new;
end;
$$;
create or replace trigger reply48_supplier_listing after insert or update of company_name,country,seller_hs_codes,ship_countries,accepted_terms,verified_status on public.profiles
for each row execute function public.sync_supplier_listing();
update public.profiles set company_name=company_name where role='seller';
create or replace function public.reserve_unlock(seller uuid, lead uuid, credit_limit int)
returns unlocks language plpgsql set search_path = public as $$
declare reservation unlocks;
begin
  perform 1 from profiles where id = seller and ((role = 'seller' and verified_status = 'Tier 1 Verified') or (role = 'buyer' and verified_status = 'Verified')) for update;
  if not found then raise exception 'Seller verification is needed.'; end if;
  perform 1 from leads where id = lead and status <> 'closed' and (supplier_profile_id is not null) = (select role = 'buyer' from profiles where id = seller) for update;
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


alter table profiles add column if not exists welcome_approved_at timestamptz, add column if not exists welcome_grant_id text;
create or replace function stamp_welcome_approval() returns trigger language plpgsql set search_path=public as $$
begin
  if new.role='seller' and new.verified_status='Tier 1 Verified' and new.welcome_approved_at is null then new.welcome_approved_at=now(); end if;
  return new;
end $$;
create or replace trigger welcome_approval before insert or update on profiles for each row execute function stamp_welcome_approval();
alter table leads add column if not exists buyer_profile_id uuid references profiles, add column if not exists first_need boolean;
create unique index if not exists one_priority_need on leads(buyer_profile_id) where first_need;
create or replace function stamp_first_need() returns trigger language plpgsql set search_path=public as $$
begin
  if new.buyer_profile_id is not null then
    perform 1 from profiles where id=new.buyer_profile_id and role='buyer' and verified_status='Verified' for update;
    if not found then raise exception 'Buyer verification required'; end if;
    new.first_need = not exists(select 1 from leads where buyer_profile_id=new.buyer_profile_id);
  end if;
  return new;
end $$;
create or replace trigger first_need_priority before insert on leads for each row execute function stamp_first_need();
create or replace function seller_only_unlock() returns trigger language plpgsql set search_path=public as $$
begin
  if not exists(select 1 from profiles where id=new.seller_id and role='seller' and verified_status='Tier 1 Verified') then raise exception 'Tier 1 seller required'; end if;
  return new;
end $$;
create or replace trigger seller_unlock before insert on unlocks for each row execute function seller_only_unlock();

create table if not exists support_tickets(
 id uuid primary key default gen_random_uuid(), profile_id uuid not null references profiles, tier text not null,
 topic text not null, lead_id uuid references leads, unlock_id uuid references unlocks, transaction_id text,
 system_event boolean not null default false, evidence text not null, status text not null default 'open', ops_reply text, created_at timestamptz not null default now());
alter table support_tickets enable row level security;
revoke all on support_tickets from public,anon,authenticated;
grant all on support_tickets to service_role;
create unique index if not exists one_invalid_report on support_tickets(unlock_id) where topic='Invalid contact';

create or replace function confirm_bad_contact(ticket uuid) returns void language plpgsql set search_path=public as $$
declare claim support_tickets; owner_id uuid;
begin
 select * into strict claim from support_tickets where id=ticket and topic='Invalid contact' and status in ('open','processing') for update;
 update leads set status='closed' where id=claim.lead_id returning buyer_profile_id into owner_id;
 if owner_id is not null then update profiles set verified_status='Needs fix' where id=owner_id; end if;
 update support_tickets set status='processing' where id=ticket;
end $$;
revoke all on function confirm_bad_contact(uuid) from public,anon,authenticated;
grant execute on function confirm_bad_contact(uuid) to service_role;

create table if not exists support_messages(
 id uuid primary key default gen_random_uuid(), ticket_id uuid not null references support_tickets,
 sender_id uuid not null references profiles, from_ops boolean not null, message text not null,
 created_at timestamptz not null default now());
alter table support_messages enable row level security;
revoke all on support_messages from public,anon,authenticated;
grant all on support_messages to service_role;
create index if not exists support_messages_by_ticket on support_messages(ticket_id,created_at);

alter table profiles add column if not exists tier smallint default 0, add column if not exists registry_id text, add column if not exists tax_id text, add column if not exists trade_id text, add column if not exists created_at timestamptz default now(), add column if not exists welcome_grant_claimed boolean default false, add column if not exists min_quantity_kg numeric default 0, add column if not exists max_quantity_kg numeric default 1000000;
alter table leads add column if not exists expires_at timestamptz, add column if not exists quantity_value numeric, add column if not exists quantity_unit text, add column if not exists buyer_country text, add column if not exists supplier_countries text[], add column if not exists unlock_count int default 0;
create table if not exists credit_lots(id uuid primary key default gen_random_uuid(),profile_id uuid not null references profiles,source text not null check (source in ('welcome','purchase','refund')),credits_total int not null check(credits_total>0),credits_remaining int not null check(credits_remaining>=0 and credits_remaining<=credits_total),stripe_grant_id text unique not null,expires_at timestamptz,created_at timestamptz not null default now());
alter table unlocks add column if not exists seller_profile_id uuid references profiles, add column if not exists credit_lot_id uuid references credit_lots, add column if not exists state text, add column if not exists reply_deadline timestamptz, add column if not exists replied_at timestamptz, add column if not exists refunded_at timestamptz;
create table if not exists messages(id uuid primary key default gen_random_uuid(),unlock_id uuid not null references unlocks,sender_profile_id uuid not null references profiles,body text not null,created_at timestamptz not null default now());
create table if not exists verification_checks(id uuid primary key default gen_random_uuid(),profile_id uuid not null references profiles,check_name text not null,result text not null check(result in ('Pass','Fail','Pending')),detail text not null,created_at timestamptz not null default now(),unique(profile_id,check_name));
alter table support_tickets add column if not exists body text generated always as (evidence) stored;
alter table credit_lots enable row level security;
alter table messages enable row level security;
alter table verification_checks enable row level security;
revoke all on credit_lots,messages,verification_checks from public,anon,authenticated;
grant all on credit_lots,messages,verification_checks to service_role;
create or replace function sync_need_fields() returns trigger language plpgsql set search_path=public as $$
begin
 new.quantity_value=new.quantity; new.quantity_unit=new.unit; new.buyer_country=new.country;
 new.supplier_countries=regexp_split_to_array(new.supplier_country_allowed,',\s*');
 new.expires_at=coalesce(new.expires_at,new.created_at+interval '30 days'); new.unlock_count=coalesce(new.unlock_count,0);
 new.status=case lower(new.status) when 'closed' then 'Closed' when 'needs fix' then 'Needs fix' else 'Open' end;
 return new;
end $$;
create or replace trigger sync_need before insert or update on leads for each row execute function sync_need_fields();
update leads set quantity=quantity;
create or replace function sync_unlock_fields() returns trigger language plpgsql set search_path=public as $$
begin
 new.seller_profile_id=new.seller_id; new.reply_deadline=new.unlocked_at+interval '48 hours';
 if new.reply_status='replied' then new.state='Replied'; new.replied_at=coalesce(new.replied_at,now());
 elsif new.reply_status='refunded' then new.state=case when new.state='Refunded invalid' then new.state else 'Refunded no-reply' end; new.refunded_at=coalesce(new.refunded_at,now());
 else new.state='Awaiting reply'; end if;
 return new;
end $$;
create or replace trigger sync_unlock before insert or update on unlocks for each row execute function sync_unlock_fields();
update unlocks set reply_status=reply_status;

create or replace function public.sync_supplier_listing() returns trigger
language plpgsql set search_path = public as $$
declare listing_id uuid;
begin
  if new.role is distinct from 'seller' then return new; end if;
  insert into leads (id,supplier_profile_id,buyer_company,product,hs_code,quantity,unit,country,port,payment_terms,supplier_country_allowed,status)
  values (gen_random_uuid(),new.id,new.company_name,'Supplier catalog',array_to_string(new.seller_hs_codes, ', '),0,'',new.country,
          array_to_string(new.ship_countries, ', '),array_to_string(new.accepted_terms, ', '),new.country,
          case when new.verified_status = 'Verified' then 'open' else 'closed' end)
  on conflict (supplier_profile_id) do update set buyer_company=excluded.buyer_company,
     hs_code=excluded.hs_code,country=excluded.country,port=excluded.port,payment_terms=excluded.payment_terms,status=excluded.status
  returning id into listing_id;
  insert into contacts (lead_id,desk_label,email,phone)
  values (listing_id,new.company_name || ' desk','supplier-' || left(new.id::text,8) || '@demo.test','+00 111 000 0000')
  on conflict (lead_id) do update set desk_label=excluded.desk_label;
  return new;
end;
$$;

create or replace function public.reserve_unlock(seller uuid, lead uuid, credit_limit int)
returns unlocks language plpgsql set search_path = public as $$
declare reservation unlocks;
begin
  perform 1 from profiles where id = seller and ((role = 'seller' and verified_status = 'Verified') or (role = 'buyer' and verified_status = 'Verified')) for update;
  if not found then raise exception 'Seller verification is needed.'; end if;
  perform 1 from leads where id = lead and status = 'Open' and expires_at > now() and (supplier_profile_id is not null) = (select role = 'buyer' from profiles where id = seller) for update;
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

create or replace function stamp_welcome_approval() returns trigger language plpgsql set search_path=public as $$
begin
  if new.role='seller' and new.verified_status='Verified' and new.welcome_approved_at is null then new.welcome_approved_at=now(); end if;
  return new;
end $$;

create or replace function seller_only_unlock() returns trigger language plpgsql set search_path=public as $$
begin
  if not exists(select 1 from profiles where id=new.seller_id and role='seller' and verified_status='Verified') then raise exception 'Tier 1 seller required'; end if;
  return new;
end $$;

update profiles set tier=case when verified_status in ('Verified','Tier 1 Verified') then 1 else 0 end, verified_status=case verified_status when 'Tier 1 Verified' then 'Verified' when 'Tier 0 Explore' then 'Unverified' else verified_status end, welcome_grant_claimed=welcome_grant_id is not null;
create unique index if not exists open_need_identity on leads (buyer_profile_id,lower(product),hs_code,quantity,lower(unit),lower(country),lower(port),lower(payment_terms),lower(supplier_country_allowed)) where status='Open' and buyer_profile_id is not null;
create or replace function reserve_market_unlock(seller uuid,lead uuid) returns unlocks language plpgsql set search_path=public as $$
declare p profiles; l leads; u unlocks; lot credit_lots; kg numeric;
begin
 select * into p from profiles where id=seller and role='seller' and tier=1 and verified_status='Verified' for update;
 if not found then raise exception 'Tier 1 seller verification is required.'; end if;
 select * into u from unlocks where seller_id=seller and lead_id=lead;
 if found then return u; end if;
 select * into l from leads where id=lead and status='Open' and expires_at>now() and supplier_profile_id is null for update;
 if not found then raise exception 'Lead unavailable.'; end if;
 kg=l.quantity * case when lower(l.unit) in ('ton','tons','tonne','tonnes') then 1000 else 1 end;
 if not(l.hs_code=any(p.seller_hs_codes) and l.country=any(p.ship_countries) and l.payment_terms=any(p.accepted_terms) and lower(p.country)=any(string_to_array(lower(array_to_string(l.supplier_countries,',')),','))) or kg<=0 or kg not between p.min_quantity_kg and p.max_quantity_kg then raise exception 'This lead does not match your seller profile.'; end if;
 if (select count(*) from unlocks where lead_id=lead)>=3 then raise exception 'All three spots are taken.'; end if;
 select * into lot from credit_lots where profile_id=seller and credits_remaining>0 and (expires_at is null or expires_at>now()) order by expires_at nulls last,created_at limit 1 for update;
 if not found then raise exception 'No available credit. Open Wallet to buy credits.'; end if;
 update credit_lots set credits_remaining=credits_remaining-1 where id=lot.id;
 insert into unlocks(seller_id,lead_id,credit_lot_id) values(seller,lead,lot.id) returning * into u;
 update leads set unlock_count=unlock_count+1 where id=lead;
 return u;
end $$;
revoke all on function reserve_market_unlock(uuid,uuid) from public,anon,authenticated;
grant execute on function reserve_market_unlock(uuid,uuid) to service_role;
create or replace function send_market_message(thread uuid,actor uuid,content text) returns void language plpgsql set search_path=public as $$
declare u unlocks; buyer uuid;
begin
 select * into u from unlocks where id=thread and stripe_meter_event_id is not null for update;
 select buyer_profile_id into buyer from leads where id=u.lead_id;
 if u.id is null or (actor is distinct from buyer and actor is distinct from u.seller_id) then raise exception 'Thread unavailable'; end if;
 if u.reply_status='refunded' or u.refund_pending or (u.reply_status='none' and u.reply_deadline<=now()) then raise exception 'Reply window closed'; end if;
 insert into messages(unlock_id,sender_profile_id,body) values(thread,actor,content);
 if actor=buyer and u.reply_status='none' then update unlocks set reply_status='replied' where id=thread; end if;
end $$;
revoke all on function send_market_message(uuid,uuid,text) from public,anon,authenticated;
grant execute on function send_market_message(uuid,uuid,text) to service_role;
update profiles set tier=1,verified_status='Verified' where email='buyer@demo.test' and verified_status='Unverified';
create table if not exists public.beta_waitlist (
  id uuid primary key default gen_random_uuid(), position bigint generated always as identity unique,
  role text not null check(role in ('buyer','seller')), email text unique not null,
  company text not null, country text not null, hs_codes text not null, monthly_volume text not null,
  status text not null default 'Waiting' check(status in ('Waiting','Invited','Onboarded')),
  created_at timestamptz not null default now()
);
alter table public.beta_waitlist enable row level security;
revoke all on public.beta_waitlist from public,anon,authenticated;
grant all on public.beta_waitlist to service_role;

-- Only the queue position is public. The prototype accepts fictional addresses.
create or replace function public.join_beta_queue(p_role text,p_email text,p_company text,p_country text,p_products text,p_volume text)
returns bigint language plpgsql security definer set search_path='' as $$
declare place bigint; normalized text=lower(trim(p_email));
begin
 if normalized !~ '^[a-z0-9._+-]+@demo[.]test$' or length(normalized)>200 or p_role not in ('buyer','seller')
    or exists(select 1 from unnest(array[p_company,p_country,p_products,p_volume]) v where v is null or length(trim(v)) not between 1 and 160)
 then raise exception 'Invalid beta application'; end if;
 perform pg_advisory_xact_lock(hashtextextended(normalized,0));
 select position into place from public.beta_waitlist where email=normalized;
 if place is null then
  insert into public.beta_waitlist(role,email,company,country,hs_codes,monthly_volume)
  values(p_role,normalized,trim(p_company),trim(p_country),trim(p_products),trim(p_volume)) returning position into place;
 end if;
 return place;
end $$;
revoke all on function public.join_beta_queue(text,text,text,text,text,text) from public;
grant execute on function public.join_beta_queue(text,text,text,text,text,text) to anon,authenticated,service_role;
alter table public.messages add column if not exists quote jsonb;
create or replace function public.send_market_quote(thread uuid, actor uuid, offer jsonb)
returns void language plpgsql set search_path=public as $$
declare u unlocks;
begin
 select * into u from unlocks where id=thread and seller_id=actor and stripe_meter_event_id is not null for update;
 if not found or u.refund_pending or u.reply_status='refunded' or (u.reply_status='none' and u.reply_deadline<=now()) then
  raise exception 'Quote window closed'; end if;
 insert into messages(unlock_id,sender_profile_id,body,quote) values(thread,actor,'Supplier quote',offer);
end $$;
revoke all on function public.send_market_quote(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.send_market_quote(uuid,uuid,jsonb) to service_role;
alter table profiles add column if not exists experience_level text check(experience_level in ('newbie','trader')), add column if not exists checklist text[] default '{}',add column if not exists monthly_volume text,add column if not exists onboarding_pending boolean default false;
create table if not exists founder_call_requests(id uuid primary key,profile_id uuid references profiles not null,name text not null, company text not null,country text not null,role text not null,trade text not null,preferred_time text not null,created_at timestamptz not null default now());
alter table founder_call_requests enable row level security;
revoke all on founder_call_requests from public,anon,authenticated;
grant all on founder_call_requests to service_role;
create table if not exists public.help_limits (bucket text primary key, turns int not null, created_at timestamptz not null default now());
alter table public.help_limits enable row level security;
revoke all on public.help_limits from public,anon,authenticated;
create or replace function public.take_help_turn(bucket text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if bucket !~ '^[0-9a-f]{64}$' then return false; end if;
 insert into public.help_limits as counter values(bucket,1,now()) on conflict on constraint help_limits_pkey
 do update set turns=counter.turns+1 where counter.turns<20;
 return found;
end $$;
revoke all on function public.take_help_turn(text) from public;
grant execute on function public.take_help_turn(text) to anon,authenticated,service_role;

alter table profiles add column if not exists experience_level text check(experience_level in ('newbie','trader')), add column if not exists checklist text[] default '{}',add column if not exists monthly_volume text,add column if not exists onboarding_pending boolean default false;
create table if not exists founder_call_requests(id uuid primary key,profile_id uuid references profiles not null,name text not null, company text not null,country text not null,role text not null,trade text not null,preferred_time text not null,created_at timestamptz not null default now());
alter table founder_call_requests enable row level security;
revoke all on founder_call_requests from public,anon,authenticated;
grant all on founder_call_requests to service_role;
alter table public.profiles add column if not exists entry_details jsonb;
alter table public.leads add column if not exists incoterm text;
alter table public.founder_call_requests alter column profile_id drop not null, add column if not exists mobile text;
create or replace function public.request_demo_call(p_name text,p_mobile text,p_country text,p_trade text,p_time text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_country not in ('USA','UAE','Netherlands','UK','Singapore','India') or p_mobile !~ '^\+00[0-9 -]{3,24}$'
 or length(trim(p_name)) not between 1 and 120 or length(trim(p_trade)) not between 1 and 120
 or length(trim(p_time)) not between 1 and 120 then raise exception 'Invalid call details'; end if;
 insert into public.founder_call_requests(id,name,company,country,role,trade,preferred_time,mobile)
 values(gen_random_uuid(),p_name,'Guest desk',p_country,case when p_country='India' then 'seller' else 'buyer' end,p_trade,p_time,p_mobile);
end $$;
revoke all on function public.request_demo_call(text,text,text,text,text) from public;
grant execute on function public.request_demo_call(text,text,text,text,text) to anon,authenticated;
create or replace function public.request_demo_call(
 p_name text,p_mobile text,p_country text,p_trade text,p_time text,p_company text
)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_country not in ('USA','UAE','Netherlands','UK','Singapore','India') or p_mobile !~ '^\+00[0-9 -]{3,24}$'
 or exists(select 1 from unnest(array[p_name,p_company,p_trade,p_time]) as value where value is null or length(trim(value)) not between 1 and 120)
 then raise exception 'Invalid call details'; end if;
 insert into public.founder_call_requests(id,name,company,country,role,trade,preferred_time,mobile)
 values(gen_random_uuid(),p_name,p_company,p_country,case when p_country='India' then 'seller' else 'buyer' end,p_trade,p_time,p_mobile);
end $$;
revoke all on function public.request_demo_call(text,text,text,text,text,text) from public;
grant execute on function public.request_demo_call(text,text,text,text,text,text) to anon,authenticated;
alter table public.support_tickets
  alter column profile_id drop not null,
  add column if not exists guest_key text,
  add column if not exists widget_context jsonb,
  add column if not exists ops_replied_at timestamptz;

alter table public.support_messages alter column sender_id drop not null;
