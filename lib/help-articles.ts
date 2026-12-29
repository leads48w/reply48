export const articles = [
  ["A1", "How credits work on Reply48", "Importers post needs for free. Lead purchasers, on either side, buy credits and spend 1 credit to unlock one counterparty lead. India prototype pricing: 1 credit is Rs 149 and a pack of 10 credits is Rs 1,490, paid through Stripe Checkout in test mode. Prices in USD, GBP, EUR, AED and SGD are proposed and will be confirmed at onboarding. No amount is set yet. Stripe Billing holds your credits, so every grant, unlock, and refund shows on your billing record. New Tier 1 verified lead purchasers receive 3 welcome credits, valid for 30 days."],
  ["A2", "The 48-hour reply promise", "When you unlock a lead, a 48-hour clock starts. If the counterparty replies in chat within 48 hours, the credit stays spent and the conversation is yours. If there is no reply in 48 hours, 1 credit returns to your wallet automatically through Stripe Billing. You pay for replies, never for silence."],
  ["A3", "Invalid contact refunds", "A credit also returns if the contact is invalid: the email hard-bounces, the phone is disconnected or reaches the wrong person, the company is defunct or does not match its registry record, or the lead is a broker posing as a counterparty. Report it from the chat with evidence inside the 48-hour window. We confirm within 24 hours. Confirmed invalid leads are removed and the counterparty must re-verify."],
  ["A4", "Seller verification by country", "Choose your business country. India requires PAN, GSTIN, IEC and a matching bank name. UK requires a Companies House number, VAT and EORI. Netherlands requires KVK, VAT and EORI. UAE requires a trade licence, tax registration number and customs code. USA requires EIN and state registration. Singapore requires UEN and GST if applicable. Bangladesh, Sri Lanka, Nepal, Saudi Arabia, Malaysia, Indonesia and Vietnam require business registration, tax ID and trade licence or customs ID, reviewed manually in beta. We check formats only, then send your submission to operations for manual review. This is not yet a full live registry check in every country. You can browse at Tier 0 while you wait."],
  ["A5", "Importer verification", "Importers post free, but a need goes live only after Tier 1 beta verification: format checks on your country document list, then operations manual review. It is not yet a full live registry check in every country. Importer markets include India, USA, UAE, Netherlands, UK, Singapore, Bangladesh, Sri Lanka, Nepal, Saudi Arabia, Malaysia, Indonesia and Vietnam. China is waitlist only. Verification is a precondition, not a paid badge."],
  ["A6", "Posting a need that gets replies", "Pick the exact category and HS code (crude coconut oil 151311 is not refined 151319), state quantity and unit, destination port, Incoterm (FOB or CIF), and payment terms (TT or LC). Specific needs match better and reply faster. At most 3 lead purchasers can unlock your need, so you get quotes, not spam."],
  ["A7", "Matching and match scores", "Hard filters first: HS code match, quantity in the seller's range, your country in the seller's ship list, payment terms the seller accepts. Then a score out of 100 from HS fit, quantity fit, country and port fit, payment fit, freshness, and reply history. 70 and above is a Strong Match."],
  ["A8", "Beta access and the waitlist", "Reply48 is in beta. Verification starts manual, so access opens in batches. Join the waitlist with your role, country, and categories. No documents at signup. Verification documents for your country are asked only at publish or unlock. Beta sellers get 3 welcome credits and founder onboarding."],
] as const;

export const faqs = [
  ["F1", "What does one lead cost?", "One unlock is 1 credit (Rs 149 in India prototype pricing, with other currency prices proposed and confirmed at onboarding). If the counterparty does not reply in 48 hours, the credit returns."],
  ["F2", "How many sellers see my need?", "At most 3 lead purchasers can unlock one need."],
  ["F3", "Can I browse before verifying?", "Yes. Tier 0 browses masked leads. Unlocking and live posting need Tier 1."],
  ["F4", "Which countries are live?", "Both roles can join from India, USA, UAE, Netherlands, UK, Singapore, Bangladesh, Sri Lanka, Nepal, Saudi Arabia, Malaysia, Indonesia and Vietnam. China is waitlist only. Matches are cross-border only."],
  ["F5", "How do I get my credit back?", "No reply in 48 hours returns it automatically. Invalid contacts refund after confirmation."],
  ["F6", "What payment methods work?", "Credit packs are paid by card through Stripe Checkout. Trade payments between buyer and seller stay outside Reply48."],
  ["F7", "I am new to exporting. Where do I start?", 'Create an account with basic details only, browse masked leads at Tier 0, and add your country verification documents only when you publish or unlock.'],
  ["F8", "How fast will a person reply?", "Support replies within 24 hours on working days. Founder onboarding calls are confirmed within 24 hours."],
] as const;

export type HelpEntry = readonly [string, string, string];
export const helpEntries: readonly HelpEntry[] = [...articles, ...faqs];

export function matchesHelp(entry: HelpEntry, search: string) {
  const text = (entry[1]+" "+entry[2]).toLowerCase();
  return search.trim().toLowerCase().split(/\s+/).every(word => text.includes(word));
}

const related: Record<string, string[]> = {
  A1:["A2","A3"], A2:["A1","A3"], A3:["A2","A5"], A4:["A1","A8"], A5:["A6","A8"], A6:["A5","A7"],
  A7:["A4","A6"], A8:["A4","A5"], F1:["A1","A2"], F2:["A6","A7"], F3:["A4","A5"], F4:["A5","A8"],
  F5:["A2","A3"], F6:["A1","A6"], F7:["A4","A8"], F8:["A8","A3"],
};
export function relatedHelp(id: string) {
  return articles.filter(([article]) => related[id]?.includes(article));
}
