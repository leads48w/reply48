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
