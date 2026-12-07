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
