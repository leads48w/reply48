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
