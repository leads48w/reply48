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
