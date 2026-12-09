import {Brand} from "@/components/brand";
import {ProductPhoto} from "@/components/product-photo";
import {OpeningMarket} from "@/components/opening-market";
import {getStore} from "@/lib/store";
import {policies} from "@/lib/catalog";
import { BetaWaitlist } from "@/components/beta-waitlist";
import Link from "next/link";
import { getSessionProfile } from "@/lib/auth";
import { Header } from "@/components/header";

export const instant = false;

export default async function LandingPage() {
  const [profile,store]=await Promise.all([getSessionProfile(),getStore()]);
  const postHref = profile ? "/buyer/post" : "/login";
  const leadsHref = profile?.role === "seller" ? "/seller/dashboard" : "/needs";

  return (
    <div className="flex min-h-full flex-col">
      <Header profile={profile} />
      <main className="opening mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-16">
        <div className="market-hero"><div><h1 className="mt-4 max-w-3xl font-serif text-4xl leading-tight tracking-tight sm:text-6xl">
          Pay only for a verified buyer who replies.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-[var(--muted)]">
          Verified buyers. Real needs. No reply in 48 hours, your credit returns.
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
        <ul className="trust-strip mt-10 flex flex-wrap gap-4 text-sm">{["Registry-checked buyers","HS and document checks","48-hour reply window","Credit returns if no reply"].map(item => <li key={item}>{item}</li>)}</ul><div className="hero-stats"><small>Demo statistics</small><span><b>12</b><span>verified buyers</span></span><span><b>8</b><span>needs this week</span></span><span><b>18h</b><span>average reply time</span></span></div></div>
        <OpeningMarket store={store} profile={profile}/>
        <section><h2>How it works</h2><ol className="grid gap-4 sm:grid-cols-4">{["Verify your business","Post a need for free","Unlock a match for one credit","Send a quote and get a reply"].map((step,i)=><li key={step}>{i+1}. {step}</li>)}</ol></section>
        <section id="pricing" className="mt-8"><h2 className="font-serif text-3xl">Pricing</h2><p>Rs 149 per replied lead. A 10-credit pack costs Rs 1,490. Tier 1 sellers qualify for three welcome credits, valid for 30 days. A confirmed invalid contact or an unanswered unlock qualifies for a credit return.</p></section>
        <section className="mt-8"><h2 className="font-serif text-3xl">Who the beta is for</h2><p>Indian agri-food exporters with IEC and GST who have tried paid leads and can ship to the USA, UAE, Netherlands, UK or Singapore. Buyers are importers or distributors in those markets with an active registry and tax ID.</p>
        <p className="mt-2">Participants get founder-led onboarding and direct support. Sellers try three unlocks. Buyers post one need with priority matching and aim to reply within 48 hours. Both join a 15-minute feedback call.</p>
        <p className="mt-2">Beta targets: 50 sellers and 20 buyers on the waitlist, 10 sellers onboarded, over 40% replies within 48 hours and under 20% refunds.</p></section>
        <BetaWaitlist />
        <footer aria-label="Policies" className="mt-10 flex flex-wrap gap-4 border-t pt-5"><Brand/>{Object.entries(policies).map(([slug,[title]])=><Link key={slug} href={`/policy/${slug}`}>{title}</Link>)}</footer>
      </main>
    </div>
  );
}
