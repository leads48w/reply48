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
