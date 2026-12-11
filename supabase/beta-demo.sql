-- Update only the original fictional desks. Preserve historical leads and unlocks.
update public.profiles set country='USA' where id='33333333-3333-4333-8333-333333333333' and email='buyer@demo.test' and country='India';
update public.profiles set ship_countries=array['USA','UAE','Netherlands','UK','Singapore']
where id in ('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222')
and email in ('seller-t1@demo.test','seller-t0@demo.test') and ship_countries=array['Australia','Germany','UAE'];
with inserted as (
insert into public.leads(id,buyer_profile_id,buyer_company,product,hs_code,quantity,unit,country,port,payment_terms,supplier_country_allowed,status,incoterm)
select ('48be0000-0000-4000-8000-00000000000'||n)::uuid,p.id,'Buyer Desk',item,code,qty,'kg',market,destination,terms,'India','Open','FOB'
from public.profiles p cross join (values
 (1,'Crude coconut oil','151311',1200,'USA','Houston','TT'),
 (2,'Refined coconut oil','151319',500,'Netherlands','Rotterdam','LC'),
 (3,'Turmeric','091030',800,'UK','Felixstowe','TT'),
 (4,'Spices','0910',400,'UAE','Jebel Ali','LC'),
 (5,'Rice','1006',6000,'Singapore','Singapore','TT'),
 (6,'Spices','0910',950,'Netherlands','Amsterdam','TT')
) as seeds(n,item,code,qty,market,destination,terms)
where p.id='33333333-3333-4333-8333-333333333333' and p.email='buyer@demo.test' and p.verified_status='Verified'
and not exists(select 1 from public.leads l where l.id=('48be0000-0000-4000-8000-00000000000'||n)::uuid)
returning id)
insert into public.contacts(lead_id,desk_label,email,phone)
select id,'Buyer Desk','buyer@demo.test','+00 111 000 0099' from inserted;
