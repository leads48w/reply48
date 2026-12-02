# Hackathon demo (Prompt A)

Sellers pay per verified lead that replies, not for a directory listing.

Local app. No domain. No paid services. Stripe is not wired yet. See `PROMPT_B_TODO.md`.

All demo data is fictional and synthetic. Do not add real names, emails, phone numbers, PAN, GST, or IEC.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Login

Email OTP. Without Supabase env vars, local demo auth is on.

Synthetic desks:

- `seller-t1@demo.test` — Seller Tier 1 Verified (can unlock)
- `seller-t0@demo.test` — Seller Tier 0 Explore (masked browse, unlock blocked)
- `buyer@demo.test` — Buyer (post a need)

Local one-time code: `424848`

Optional: copy `.env.example` to `.env.local` and set Supabase URL + anon key. Then OTP for non-demo emails goes through Supabase Auth. SQL for Postgres is in `supabase/`.

## Matching

Hard filters first: exact HS code, buyer country in seller ship list, payment terms accepted, supplier country allows India.

Crude HS `151311` is not an exact match for refined `151319`.

Score / 100: HS exact 30, quantity fit 20, country and port 15, payment fit 10, freshness 10, buyer reply history 10, seller speed 5.

Show 70+ as Strong Match, 50–69 as Possible, hide below 50.

Seeded coconut-oil leads match the two fictional sellers. Other seeded HS codes do not.

Unlock cap: max 3 sellers per lead. Contact stays masked until unlock.
