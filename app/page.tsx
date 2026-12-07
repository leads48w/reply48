import { BetaWaitlist } from "@/components/beta-waitlist";
import Link from "next/link";
import { getSessionProfile } from "@/lib/auth";
import { Header } from "@/components/header";

export const instant = false;

export default async function LandingPage() {
  const profile = await getSessionProfile();
  const postHref = profile ? "/buyer/post" : "/login";
  const leadsHref = profile?.role === "seller" ? "/seller/dashboard" : "/login";

  return (
    <div className="flex min-h-full flex-col">
      <Header profile={profile} />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-16">
        <h1 className="mt-4 max-w-3xl font-serif text-4xl leading-tight tracking-tight sm:text-6xl">
          Pay only for a verified buyer who replies.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-[var(--muted)]">
          Rs 149 per replied lead. One credit per unlock. Buy a 10-credit pack for Rs 1,490.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={postHref}
            className="rounded-full bg-[var(--ink)] px-5 py-2.5 text-[var(--paper)]"
          >
            Post a Need
          </Link>
          <Link
            href={leadsHref}
            className="rounded-full border border-[var(--line)] px-5 py-2.5"
          >
            View Leads
          </Link>
        </div>
        <ul className="mt-10 flex flex-wrap gap-4 text-sm">{["Verified buyers","HS and document checks","48-hour reply window","Credit returns if no reply"].map(item => <li key={item}>{item}</li>)}</ul>
        <p className="mt-6 max-w-lg text-sm text-[var(--muted)]">
          Prototype verification, fictional data, and Stripe test payments.
        </p>
        <section className="mt-10"><h2 className="font-serif text-3xl">How it works</h2><p>Buyers post a sourcing need for free. Matched sellers see the details, unlock one of three spots and send a quote in chat.</p></section>
        <section className="mt-8"><h2 className="font-serif text-3xl">Verification</h2><p>Browse at Tier 0. Complete the prototype business checks to publish a need or unlock a contact at Tier 1.</p></section>
        <section className="mt-8"><h2 className="font-serif text-3xl">Pricing</h2><p>Rs 149 per replied lead. Tier 1 sellers qualify for three welcome credits, valid for 30 days. A confirmed invalid contact or an unanswered unlock qualifies for a credit return.</p></section>
        <section className="mt-8"><h2 className="font-serif text-3xl">Who the beta is for</h2><p>Indian agri-food exporters with IEC and GST who have tried paid leads and can ship to the USA, UAE, Netherlands, UK or Singapore. Buyers are importers or distributors in those markets with an active registry and tax ID.</p>
        <p className="mt-2">Participants get founder-led onboarding and direct support. Sellers try three unlocks. Buyers post one need with priority matching and aim to reply within 48 hours. Both join a 15-minute feedback call.</p>
        <p className="mt-2">Beta targets: 50 sellers and 20 buyers on the waitlist, 10 sellers onboarded, over 40% replies within 48 hours and under 20% refunds.</p></section>
        <BetaWaitlist />
      </main>
    </div>
  );
}
