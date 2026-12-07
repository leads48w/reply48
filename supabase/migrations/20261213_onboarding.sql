alter table profiles add column if not exists experience_level text check(experience_level in ('newbie','trader')), add column if not exists checklist text[] default '{}',add column if not exists monthly_volume text,add column if not exists onboarding_pending boolean default false;
create table if not exists founder_call_requests(id uuid primary key,profile_id uuid references profiles not null,name text not null, company text not null,country text not null,role text not null,trade text not null,preferred_time text not null,created_at timestamptz not null default now());
alter table founder_call_requests enable row level security;
revoke all on founder_call_requests from public,anon,authenticated;
grant all on founder_call_requests to service_role;
