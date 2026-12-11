# Reply48

Pay only for a verified importer who replies. 48 is our promise: a verified importer replies within 48 hours, or the lead purchaser's credit comes back. The name is the deadline.

Reply48 is a B2B trade platform where importers post sourcing needs free and lead purchasers (exporters outside India) pay per replied lead instead of yearly memberships. Importers are hard-gated by registry and tax checks before listing, unlock slots are capped at each importer's reply capacity, and the 48-hour refund is enforced by Stripe Billing, not by policy. Prototype test pricing: Rs 149 per replied lead, 10-credit pack Rs 1,490 in Stripe test mode; beta pricing is per market and value band in USD, GBP and EUR.

This prototype uses fictional leads and contacts, format-only verification, and Stripe test mode. Live demo: https://reply48.vercel.app

## Run locally

```bash
npm ci
npm run dev
```

Open http://localhost:3000. Run `npm run lint` and `npm run build` to check the project.

Select **Buyer** (importer), **Seller Tier 0 Explore**, or **Seller Tier 1 Verified** (lead purchaser) on the login page, or choose **Try instantly without email** for a separate temporary profile. The shared demo accounts are intentionally public and must contain fictional data only. Local mode persists demo data in `data/demo-store.json` and gives the Tier 1 demo seller three sandbox credits when Stripe is absent. A paid unlock requires Supabase and Stripe test mode.

## Connect the test services

1. In the Supabase project `reply48`, run `supabase/schema.sql`, then the SQL files in `supabase/migrations/` in filename order, then `supabase/seed.sql`, `supabase/beta.sql` and `supabase/beta-demo.sql` in SQL Editor. This loads six fictional leads and three demo desks (two sellers and one buyer).
2. Copy `.env.example` to `.env.local`. Set the Supabase project URL, anon key, server-only service role key, and a random `SESSION_SECRET` of at least 32 characters. Set `APP_URL` to the exact app origin.
3. For external email login, configure custom SMTP in Supabase and set the Supabase email template to include `{{ .Token }}`. The inbox stays outside the app profile data. The app uses a fictional profile for the mail test. Demo login remains available independently. OTP signs in the user. The Verify page runs separate prototype checks.
4. In Stripe test mode, create a **sum** meter with event name `lead_unlock`, customer payload key `stripe_customer_id`, and value key `value`. Create an INR recurring usage-based price for that meter at **₹149 per unit** and copy the price ID into `STRIPE_METERED_PRICE_ID`.
5. Set `STRIPE_SECRET_KEY` using a test key. Set `STRIPE_WEBHOOK_SECRET` to the signing secret of a test webhook receiving `checkout.session.completed` and `checkout.session.async_payment_succeeded` at `/api/stripe/webhook`. For local testing, Stripe CLI can forward these events to the same path on localhost.
6. Use Stripe test card `4242 4242 4242 4242`, a future expiry and any test CVC. Use distinct synthetic seller profiles or distinct matched leads for repeated paid runs.

## Billing flow

1. A Tier 1 lead purchaser pays ₹1,490 in Stripe test Checkout for 10 credits.
2. A signed paid webhook creates the metered subscription and a Stripe Billing credit grant tied to the Checkout session.
3. Supabase reserves one credit and one of three slots. A successful `lead_unlock` meter request reveals the fictional contact.
4. **Importer replies** keeps the credit spent. **Advance 48 hours** simulates the no-reply deadline and issues a one-credit Stripe Billing grant. It does not refund the card.
5. Wallet derives credits left from Stripe grants minus reserved or metered unlocks. Its invoice preview is fetched from Stripe and can lag behind a newly accepted meter event.

## Matching

Exact HS code, destination, accepted terms, and allowed supplier country are hard filters. Crude coconut oil `151311` and refined coconut oil `151319` match independently. Score is out of 100 across HS code, quantity, country and port, payment terms, freshness, buyer reply history, and seller speed. Scores of 70+ show **Strong Match** and 50–69 show **Possible**.

## Deploy to Vercel

1. In Vercel select **Add New → Project** and import `leads48w/reply48`. Use the repo root and the Next.js preset.
2. In the project environment variables, add the values in `.env.example`. Use the deployed origin for `APP_URL` and use test accounts and keys. You can set the final origin and webhook secret after Vercel assigns the production URL, then redeploy.
3. Deploy and copy the production URL. Create the Stripe **test** webhook endpoint at `https://<deployed-host>/api/stripe/webhook`, update the webhook signing secret in Vercel and redeploy. Stripe must be able to reach that route without a Vercel login.
4. Execute the checklist twice against configured test services and once more at the deployed URL. Check Stripe's event delivery and meter history during the test.

## End-to-end checklist

1. Open the landing page. Check the headline and floating **Help** button.
2. Sign in as Buyer and post coconut oil, HS `151311`, 1 ton, USA, Houston, FOB, TT, and India allowed. The lead should show **Verified**.
3. Sign in as Tier 1. Confirm matched leads, masked contact and scores. Set only `151311` in the profile and confirm the refined `151319` lead disappears, then restore both codes.
4. Sign in as Tier 0 and confirm the same matched leads are masked and **Unlock for 1 credit** returns the verification message.
5. Sign in as Tier 1 and buy the pack with the test card. Refresh Wallet after the webhook and verify exactly 10 credits were added for that session.
6. Unlock a matched lead. Confirm one meter event and a one-credit decrease, then check the contact and chat.
7. Sign in as the buyer, open the thread from My leads, send a reply and confirm **Replied**, with the credit still spent.
8. Unlock a second lead and select **Advance 48 hours**. Confirm **Refunded**, one Stripe return grant, and one additional available credit.
9. Check Wallet for unlock history, the refund, and Stripe invoice usage, credits and amount due. Open **Help** on the landing page, dashboard and lead detail. Check credits, refunds, HS codes, posting, tiers and the unknown-question fallback.
10. Refresh Wallet and both lead pages. Confirm persisted state and fictional contact data. Confirm repeat webhook delivery for the same session leaves the grant count unchanged.

Tax, contact compliance, classification advice, and document verification are outside the prototype. Keep the test Stripe customer dedicated to Reply48 metered usage. Receipt of a test meter request allows contact reveal. Review asynchronous errors in Stripe before relying on a billing run.

### Miro onboarding and support

Apply all SQL files in supabase/migrations in filename order after schema.sql. Buyers post free and their first verified live need sorts first among otherwise eligible matches. Tier 1 seller approval issues one promotional Stripe grant for three unlocks, expiring 30 days after approval. Rechecking verification retries an unconfirmed grant using the same source ID.

Set SUPPORT_OPS_IDS to the comma-separated profile IDs of authorized Supabase-authenticated operators, and SUPPORT_EMAIL to the monitored fallback inbox. Operators visit /support to see queues and respond. Sellers can attach fictional evidence to an unlocked lead within 48 hours. Contact reviews are due within 24 hours. A confirmed report removes the listing, flags its linked buyer for re-verification and returns one metered credit. Historical seed listings without a linked buyer can only be removed.

Trusted test delivery integrations can POST JSON with unlock_id and kind (hard_bounce or disconnected) to /api/contact-events, using Authorization: Bearer followed by the server-side CONTACT_EVENT_SECRET. This route requires a secret of at least 32 characters. Seller-reported invalid contacts above 30% of metered unlocks route subsequent system events to manual review. The prototype uses the in-app queue; shared inbox and WhatsApp require production integrations.


## Beta sandbox

Run `node tests/beta.cjs` for market, identity, matching and payment rejection checks. Treat the demo desks as public. Temporary profiles cannot be recovered after sign-out. Prototype checks only match fictional fixtures. Disable demo access, replace fixtures with reviewed verification and isolate live data before using real customers.

The daily Vercel backup job at /api/cron/refunds requires a random server-side CRON_SECRET. Wallet and chat also check overdue unlocks on access. The deadline stays at 48 hours. Background posting can lag until the daily sweep.

For the overseas flow, open My leads as Buyer, choose the USA crude coconut oil need and request the optional USD 19 sourcing brief. Test Checkout collects a fictional billing address. The signed webhook saves the supplier snapshot and quote request once per need. Return to My leads to reopen it. No trade funds move between users.
