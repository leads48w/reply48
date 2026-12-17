-- Update only the original fictional desks. Preserve historical leads and unlocks.
update public.profiles set country='USA' where id='33333333-3333-4333-8333-333333333333' and email='buyer@demo.test' and country='India';
update public.profiles set ship_countries=array['USA','UAE','Netherlands','UK','Singapore']
where id in ('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222')
and email in ('seller-t1@demo.test','seller-t0@demo.test') and ship_countries=array['Australia','Germany','UAE'];
with inserted as (
insert into public.leads(id,buyer_profile_id,buyer_company,product,hs_code,quantity,unit,country,port,payment_terms,supplier_country_allowed,status,incoterm)
select ('48be0000-0000-4000-8000-00000000000'||n)::uuid,p.id,'Buyer Desk',item,code,qty,'kg',market,destination,terms,array_to_string(array_remove(array['India','USA','UK','UAE','Netherlands','Singapore'],market),','),'Open','FOB'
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

-- Global demo catalogs. Existing supplier desks and credit balances stay intact.
insert into public.profiles(id,email,role,company_name,country,verified_status,tier,seller_hs_codes,ship_countries,accepted_terms)
values
('48be0101-0000-4000-8000-000000000001','fen@demo.test','seller','Demo Fen Oils','UK','Verified',1,array['151319'],array['India','USA','Netherlands'],array['TT','LC']),
('48be0102-0000-4000-8000-000000000002','ridge@demo.test','seller','Demo Ridge Pulses','USA','Verified',1,array['0713'],array['India','UK','Singapore'],array['TT','LC']),
('48be0103-0000-4000-8000-000000000003','dune@demo.test','seller','Demo Dune Foods','UAE','Verified',1,array['0910'],array['India','USA','UK'],array['TT','LC']),
('48be0104-0000-4000-8000-000000000004','imports-in@demo.test','buyer','Demo Coast Imports','India','Verified',1,'{}','{}','{}')
on conflict (id) do nothing;

insert into public.leads(id,buyer_profile_id,buyer_company,product,hs_code,quantity,unit,country,port,payment_terms,supplier_country_allowed,status,incoterm)
values
('48be0000-0000-4000-8000-000000000007','48be0104-0000-4000-8000-000000000004','Demo Coast Imports','Refined coconut oil (demo)','151319',1800,'kg','India','Mundra','TT','UK,USA,UAE','Open','FOB'),
('48be0000-0000-4000-8000-000000000008','48be0104-0000-4000-8000-000000000004','Demo Coast Imports','Pulses and lentils (demo)','0713',5000,'kg','India','Chennai','LC','UK,USA,UAE','Open','FOB')
on conflict(id) do nothing;

insert into public.contacts(lead_id,desk_label,email,phone) values
('48be0000-0000-4000-8000-000000000007','Demo Coast Imports','oils-in@demo.test','+00 111 000 0007'),
('48be0000-0000-4000-8000-000000000008','Demo Coast Imports','pulses-in@demo.test','+00 111 000 0008')
on conflict(lead_id) do nothing;

update public.leads l
set supplier_country_allowed=array_to_string(array_remove(array['India','USA','UK','UAE','Singapore','Netherlands'],l.country),',')
from public.contacts c
where c.lead_id=l.id and c.email like '%@demo.test'
and l.supplier_profile_id is null and l.supplier_country_allowed='India'
and (left(l.id::text,8) in ('10000000','48be0000') or l.buyer_profile_id='33333333-3333-4333-8333-333333333333'
 or (l.id in ('eb8e766b-20a6-4a33-97bb-e6ba6965a2aa','842b6289-d2ed-438e-9cc2-93e89f34c6c4') and l.buyer_company like 'Buyer%'));
