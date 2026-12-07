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
