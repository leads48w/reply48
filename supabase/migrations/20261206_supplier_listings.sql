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

