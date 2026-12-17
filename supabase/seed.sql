-- Fictional labels and synthetic contacts only. No real personal data.

insert into profiles (
  id, email, role, company_name, country, verified_status,
  seller_hs_codes, ship_countries, accepted_terms
) values
  (
    '11111111-1111-4111-8111-111111111111',
    'seller-t1@demo.test',
    'seller',
    'Seller Tier 1 Verified',
    'India',
    'Verified',
    array['151311', '151319'],
    array['Australia', 'Germany', 'UAE'],
    array['TT', 'LC']
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'seller-t0@demo.test',
    'seller',
    'Seller Tier 0 Explore',
    'India',
    'Unverified',
    array['151311', '151319'],
    array['Australia', 'Germany', 'UAE'],
    array['TT', 'LC']
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'buyer@demo.test',
    'buyer',
    'Buyer Desk',
    'India',
    'Unverified',
    array[]::text[],
    array[]::text[],
    array[]::text[]
  )
on conflict (id) do nothing;

insert into leads (
  id, buyer_company, product, hs_code, quantity, unit, country, port,
  payment_terms, supplier_country_allowed, match_score, status, created_at
) values
  ('10000000-0001-4000-8000-000000000001', 'Buyer A', 'Coconut oil', '151311', 1, 'ton', 'Australia', 'Port AUS-01', 'TT', 'India,UK,USA,UAE', 0, 'replied', now() - interval '6 hours'),
  ('10000000-0002-4000-8000-000000000002', 'Buyer B', 'Coconut oil', '151319', 500, 'kg', 'Germany', 'Port DEU-01', 'LC', 'India,UK,USA,UAE', 0, 'open', now() - interval '18 hours'),
  ('10000000-0003-4000-8000-000000000003', 'Buyer C', 'Spices', '0910', 2, 'tons', 'UAE', 'Port ARE-01', 'TT', 'India,UK,USA', 0, 'open', now() - interval '30 hours'),
  ('10000000-0004-4000-8000-000000000004', 'Buyer D', 'Rice', '1006', 25, 'tons', 'Qatar', 'Port QAT-01', 'LC', 'India,UK,USA,UAE', 0, 'open', now() - interval '40 hours'),
  ('10000000-0005-4000-8000-000000000005', 'Buyer E', 'Textiles', '5208', 5, 'tons', 'USA', 'Port USA-01', 'TT', 'India,UK,UAE', 0, 'open', now() - interval '55 hours'),
  ('10000000-0006-4000-8000-000000000006', 'Buyer F', 'Ayurveda products', '3304', 300, 'kg', 'UK', 'Port GBR-01', 'TT', 'India,USA,UAE', 0, 'open', now() - interval '70 hours')
on conflict (id) do nothing;

insert into contacts (lead_id, desk_label, email, phone)
select id, buyer_company || ' desk', 'buyer-' || right(id::text, 2) || '@demo.test',
       '+00 111 000 00' || right(id::text, 2)
from leads
where left(id::text, 8) = '10000000'
on conflict (lead_id) do nothing;

update profiles set tier=1, verified_status='Verified' where email in ('buyer@demo.test','seller-t1@demo.test');
