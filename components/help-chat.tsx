"use client";

import Link from "next/link";
import { useState } from "react";

const answers = {
  invalid: "Report an invalid contact from the unlocked lead within 48 hours. Support reviews your evidence and returns one credit through Stripe if confirmed.",
  verify: "Open Verify to see each business check. Fix any failed check and submit again to reach Tier 1.",
  credits: "Tier 1 sellers get 3 welcome credits for 30 days. Buy 10 more for ₹1,490. One credit unlocks one verified lead at ₹149.",
  refund: "If the buyer does not reply in 48 hours, one credit returns through Stripe Billing.",
  hs: "Crude coconut oil 151311, refined 151319, spices 0910, rice 1006, textiles 5208, and ayurveda prototype example 3304.",
  post: "Buyers post for free. Enter the product, HS code, quantity, country, port, and payment terms.",
  tier: "Tier 0 Explore can browse masked leads. Tier 1 Verified can unlock them.",
  fallback: "I can help with credits, refunds, HS codes and posting a need.",
};

const quickReplies = [
  ["How credits work", "credits"],
  ["48 hour refund", "refund"],
  ["Invalid contact", "invalid"], ["Verification help", "verify"], ["Find HS code", "hs"],
  ["Post a need", "post"],
  ["Tier 0 vs Tier 1", "tier"],
] as const;

function match(question: string): keyof typeof answers {
  if (/invalid|wrong person|disconnected|bounce/i.test(question)) return "invalid";
  if (/verif|document|registry|tax id/i.test(question)) return "verify";
  if (/refund|48\s*(?:h|hours?)|no reply|credit back/i.test(question)) return "refund";
  if (/hs\s*code|\bhs\b|coconut|spice|rice\b|textile|ayurved/i.test(question)) return "hs";
  if (/\bpost\b|buyer need|sourcing need/i.test(question)) return "post";
  if (/\btier\b|verification|explore|verified seller/i.test(question)) return "tier";
  if (/credit|wallet|\bbuy\b|\bcost\b|\bprice\b|unlock/i.test(question)) return "credits";
  return "fallback";
}

export function HelpChat() {
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState<keyof typeof answers | null>(null);

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3">
      {open && (
        <section id="help-panel" aria-label="Reply48 Help" className="w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 shadow-xl">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-medium">Reply48 Help</h2>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full border px-3 py-1 text-sm">Close</button>
          </div>
          <p className="my-3 text-sm">What can I help with?</p>
          <div className="flex flex-wrap gap-2">
            {quickReplies.map(([label, key]) => (
              <button key={key} type="button" onClick={() => setAnswer(key)} className="rounded-full border border-[var(--line)] px-3 py-1 text-xs">
                {label}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            {answer && <p className="mt-3 rounded-xl bg-[var(--wash)] p-3 text-sm">{answers[answer]}</p>}
            {answer === "fallback" && (
              <div className="mt-3 flex gap-3 text-sm">
                <Link className="rounded-full border px-3 py-1" href="/buyer/post" onClick={() => setOpen(false)}>Post a Need</Link>
                <Link className="rounded-full border px-3 py-1" href="/seller/dashboard" onClick={() => setOpen(false)}>View Leads</Link>
              </div>
            )}
          </div>
          <p className="mt-3 text-xs">Contact evidence is reviewed within 24 hours. Other requests join the support queue.</p>
          <Link className="underline text-sm" href={"/support?lead=" + encodeURIComponent(typeof window === "undefined" ? "" : window.location.pathname.match(/^\/leads\/([^/]+)$/)?.[1] ?? "") + "&thread=" + encodeURIComponent(typeof window === "undefined" ? "" : window.location.pathname.match(/^\/chat\/([^/]+)$/)?.[1] ?? "")} onClick={() => setOpen(false)}>Talk to a person</Link>
          <form className="mt-3 flex gap-2" action={(form) => setAnswer(match(String(form.get("question") ?? "")))}>
            <input name="question" required aria-label="Question" placeholder="Type a question" className="min-w-0 flex-1 rounded border bg-white px-2 py-1 text-sm" />
            <button className="rounded-full bg-[var(--ink)] px-3 py-1 text-sm text-[var(--paper)]">Ask</button>
          </form>
        </section>
      )}
      <button type="button" aria-expanded={open} aria-controls="help-panel" onClick={() => setOpen(!open)}
        className="h-14 w-14 rounded-full bg-[var(--accent)] text-sm font-medium text-white shadow-lg">
        Help
      </button>
    </div>
  );
}
