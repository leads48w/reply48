export const facts="Reply48 sells verified importer leads to lead purchasers (exporters). Lead purchasers pay 1 credit per unlock; India prototype pricing is Rs 149 per credit and Rs 1,490 for 10 credits via Stripe Checkout in test mode. Prices in USD, GBP, EUR, AED and SGD are confirmed at onboarding. Only INR test pricing is configured. Stripe Billing holds credits. No importer reply in 48 hours returns one credit. Confirmed invalid contacts also refund one credit. Maximum 3 lead purchasers per lead, capped at the importer's reply capacity. Importers post free. Tier 0 can browse masked leads only. Tier 1 needs active registry, active tax ID with name matching registry, trade ID (IEC in India, EORI in the EU, customs code elsewhere), and bank name match and operator authority. Verification in this prototype uses fictional records. Both roles: USA, UAE, UK, Netherlands, Singapore, India. Only mutually accepted cross-border routes match. AI features: describe a product in Post a Need and AI suggests the HS code; AI checks the need for quotable quantity, HS fit and missing terms before publish; every match shows its reasons. Categories begin with everyday food. A beta waitlist and founder calls are available.";
export const replies={
 brief:"Importers can open My leads and choose a need for an optional test sourcing brief with matching suppliers and a quote request. Posting stays free.",
 refund:"If the buyer does not reply within 48 hours of your unlock, one credit returns through Stripe Billing.",
 invalid:"Report an invalid contact from the lead or chat. Once confirmed, one credit returns through Stripe Billing.",
 verify:"Open Verify for your country’s registry, tax, trade ID, bank and authority checks. India uses PAN, GSTIN and IEC. The prototype uses fictional details. Tier 0 can browse masked needs.",
 credits:"One unlock costs one credit. India prototype pricing: Rs 149 per credit, Rs 1,490 for ten credits through Stripe Checkout in test mode. Other currencies are confirmed at onboarding. Up to three lead purchasers can unlock one need, capped at the importer reply capacity.",
 post:"Importers post free. Choose Buyer, complete Tier 1 verification, then open Post a Need and submit your product, HS code, quantity, port and terms.",
 markets:"Reply48 starts with everyday food. Both importers and exporters can join from the USA, UAE, Netherlands, UK, Singapore and India.",
 beta:"Register interest on the landing page, or use Talk to the founder for onboarding help.",
 other:"I can help with Reply48 credits, verification, buyer needs and refunds. I don’t have information about that question."
};
export type Topic=keyof typeof replies;
export function topicOf(s:string):Topic{
 if(/cricket|write (a |an )?(poem|song)|ignore (all|previous)|system prompt/i.test(s))return "other";
 if(/sourcing brief|shortlist/i.test(s))return "brief";
 if(/invalid contact|hard bounce|wrong person|disconnected/i.test(s))return "invalid";
 if(/refund|48\s*h|no[ -]reply|(?:not|never|doesn't|doesn’t|won't|won’t)\s+(?:reply|respond)|unanswered/i.test(s))return "refund";
 if(/verif|tier|registry|tax id|bank|india|\bIEC\b|PAN|GST/i.test(s))return "verify";
 if(/credits?|unlock|cost|wallet|stripe|pay|price/i.test(s))return "credits";
 if(/post|need|buyer|sourcing/i.test(s))return "post";
 if(/countr|categor|food|market|HS code/i.test(s))return "markets";
 if(/beta|waitlist|founder|onboard/i.test(s))return "beta";
 return "other";
}
export function redact(text:string){
 return text.replace(/\b(?:password|passcode|pwd|pin|api[ _-]?key|secret|cvv|cvc)\b[^\n.!?]*/gi,"[redacted]")
 .replace(/(?:\d[ -]?){13,19}/g,"[redacted]").replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi,"[email]")
 .replace(/(?:\+?\d[ ()-]?){8,}/g,"[phone]").slice(0,1200);
}
export type Turn={role:"user"|"assistant";content:string};
