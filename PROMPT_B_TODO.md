# Prompt B TODO

Stripe is not built in Prompt A. All Stripe work is test mode only.

- [ ] Add Stripe Checkout or Payment Element in test mode for buying credits.
- [ ] Persist purchased credits on the seller profile or a credits table.
- [ ] On successful unlock, send a Stripe Billing Meter event (test mode).
- [ ] Save `stripe_meter_event_id` on `unlocks`.
- [ ] Enforce unlock only after a credit is consumed.
- [ ] Keep max 3 sellers per lead after Stripe is wired.
- [ ] Block Tier 0 Explore from paying or unlocking until verification.
- [ ] Add a test-mode webhook endpoint. No live keys. No domain. No paid add-ons.
- [ ] Never store real personal data. Keep synthetic @demo.test contacts.
- [ ] Show credits left from Stripe-backed balance, not only the local starter pool.
