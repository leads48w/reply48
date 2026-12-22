import {Brand} from "@/components/brand";
import {ProductPhoto} from "@/components/product-photo";
import {OpeningMarket} from "@/components/opening-market";
import {getStore} from "@/lib/store";
import {liveNeeds,policies} from "@/lib/catalog";
import { BetaWaitlist } from "@/components/beta-waitlist";
import Link from "next/link";
import { getSessionProfile } from "@/lib/auth";
import { Header } from "@/components/header";

export const instant = false;

export default async function LandingPage() {
  const [profile,store]=await Promise.all([getSessionProfile(),getStore()]);
  const postHref = profile ? "/buyer/post" : "/login?next=%2Fbuyer%2Fpost";
  const leadsHref = profile?.role === "seller" ? "/seller/dashboard" : "/needs";

  return (
    <div className="flex min-h-full flex-col">
      <Header profile={profile} />
      <main className="opening mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-16">
        <div className="market-hero"><div><h1 className="mt-4 max-w-3xl font-serif text-4xl leading-tight tracking-tight sm:text-6xl">
          Pay only for a verified counterparty who replies.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-[var(--muted)]">
          Importers post sourcing needs free. Exporters list supply free. Whoever unlocks a match pays per replied lead, in either direction. No reply in 48 hours, your credit returns.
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
            Find Buyers
          </Link>
        </div>
        </div><div className="hero-photo"><ProductPhoto hs="0910"/></div>
        <ul className="trust-strip mt-10 flex flex-wrap gap-4 text-sm">{["AI HS-code suggestions","AI need checks before publish","48-hour reply window","Credit returns if no reply"].map(item => <li key={item}>{item}</li>)}</ul><div className="hero-stats"><small>Demo marketplace</small><span><b>{liveNeeds(store.leads, new Date().getTime()).length}</b><span>demo needs open</span></span></div></div>
        <OpeningMarket store={store} profile={profile}/>
        <section><h2>How it works</h2><ol className="grid gap-4 sm:grid-cols-4">{["Join free, no documents","Post a need or list supply free","Unlock a cross-border match for one credit","Get a reply in 48 hours or your credit returns"].map((step,i)=><li key={step}>{i+1}. {step}</li>)}</ol></section>
        <section id="pricing" className="mt-8 space-y-2">
          <h2 className="font-serif text-3xl">Pricing</h2>
          <p>Importers post sourcing needs free. Exporters list supply free. Maximum 3 unlocks per need or listing, no spam, no membership.</p>
          <p>Lead purchasers pay per replied lead only, whichever side unlocks. India prototype pricing: Rs 149 per replied lead, 10-credit pack Rs 1,490 in Stripe test mode, no real money moves. Prices in USD, GBP, EUR, AED and SGD are proposed and will be confirmed at onboarding. No amount is set yet.</p>
          <p>No reply in 48 hours, the credit returns. A confirmed invalid contact also returns the credit.</p>
          <p>Tier 1 lead purchasers get 3 welcome credits, valid 30 days.</p>
        </section>
        <section className="mt-8"><h2 className="font-serif text-3xl">Who the beta is for</h2><p>Importers and exporters in the USA, UAE, UK, Netherlands, Singapore and India. Matches are cross-border only. Both businesses must accept the trade route.</p>
        <p className="mt-2">Importer supply opens first, then paying unlocks at scale. Importer supply opens first, then paying unlocks at scale. Importer supply opens first, then paying unlocks at scale. Participants get founder-led onboarding and direct support. Lead purchasers try three unlocks. Importers post one need with priority matching and aim to reply within 48 hours. Both join a 15-minute feedback call.</p>
</section>
        <BetaWaitlist />
        <footer aria-label="Policies" className="mt-10 flex flex-wrap gap-4 border-t pt-5"><Brand/>{Object.entries(policies).map(([slug,[title]])=><Link key={slug} href={`/policy/${slug}`}>{title}</Link>)}</footer>
      </main>
    </div>
  );
}
