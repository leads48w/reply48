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
