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
