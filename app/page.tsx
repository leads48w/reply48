import {ProductPhoto} from "@/components/product-photo";
import {OpeningMarket} from "@/components/opening-market";
import {getStore} from "@/lib/store";
import {liveNeeds,policies,countryListText} from "@/lib/catalog";
import { BetaWaitlist } from "@/components/beta-waitlist";
import Link from "next/link";
import { getSessionProfile } from "@/lib/auth";
import { Header } from "@/components/header";
import { Brand } from "@/components/brand";
import { GsapMotion } from "@/components/gsap-motion";

export const instant = false;

const cueCards=[
 ["Reply as soon as possible","Built for traders who need the reply as soon as possible. In fact, below our data, that is our promise."],
 ["Not a generic platform","Not a generic chat and not a generic platform. Every match is a trader, a product, a country route and a reply clock."],
 ["Verified counterparty","Trusted badge only after beta verification review. No badge for just signing up."],
 ["Maximum 3 per need","Maximum 3 unlocks per need or listing. Quotes, not spam. No membership."],
 ["Credit back","No reply in 48 hours, your credit returns. Pay for replies, not promises."],
];
const scopeCards=[
 ["13 beta countries","India, USA, UAE, Netherlands, UK, Singapore, Bangladesh, Sri Lanka, Nepal, Saudi Arabia, Malaysia, Indonesia and Vietnam. China waitlist only."],
 ["Cross-border only","Seller country and buyer country cannot be the same. No domestic marketplace drift."],
 ["13 categories","Rice, spices, edible oils, tea, coffee, pulses, flour, sugar, dry fruits, packaged foods, textiles, ayurveda and handicrafts, with HS codes."],
 ["Near India corridors","Bangladesh, Sri Lanka and Nepal for near trade. Saudi Arabia, Malaysia, Indonesia and Vietnam for high India trade routes."],
 ["Global corridors","USA, UK, Netherlands, UAE and Singapore for importer supply and exporter demand both ways."],
 ["Importer supply first","Verified importer needs open first, then paying unlocks at scale. Supply before seller push."],
 ["Both sides can pay","Whoever unlocks a match pays per replied lead, buyer side or seller side."],
 ["Broker labelled","Brokers are allowed, labelled as brokers, verified harder and capped until reply history exists."],
];
const faqs=[
 ["I have stock in my godown. Where do I find a buyer I can trust?","Post your supply free in the seller portal, or unlock a verified buyer need that matches your product, HS code and country route. The buyer is beta verified before the need goes live."],
 ["Why do buyers on other portals never reply?","Many portals sell masked or old leads with no reply duty. On Reply48 the counterparty commits to reply, unlocks are capped at 3, and your credit returns if there is no reply in 48 hours."],
 ["Who pays, buyer or seller?","Whoever unlocks pays. Importers post needs free and sellers list supply free. The side that wants the contact and conversation pays per replied lead."],
 ["What if the buyer does not reply in 48 hours?","Your credit returns automatically. Your first 3 welcome credits are free after Tier 1 approval, so the first test costs time, not money."],
 ["How is a buyer or seller verified?","Tier 0 can browse masked listings. Tier 1 is needed to publish or unlock. Beta verification is format checks on your country documents, then operations manual review. Trusted badge comes only after review."],
 ["I am a first-time importer. Can I join?","Yes. Add one reference, take a short ops call, and start with a trial quantity need. New importer status is shown honestly until reply history exists."],
 ["Can a broker join?","Yes, but labelled as a broker, verified harder, and capped until reply history exists. A broker posing as a buyer or seller loses the account and the unlock credit returns to the other side."],
 ["Which countries can trade?","Beta countries are India, USA, UAE, Netherlands, UK, Singapore, Bangladesh, Sri Lanka, Nepal, Saudi Arabia, Malaysia, Indonesia and Vietnam. China is waitlist only. Matches are cross-border only."],
 ["What does it cost in beta?","India prototype pricing is Rs 149 per replied lead and Rs 1,490 for 10 credits in Stripe test mode, so no real money moves. Other currency prices are proposed and confirmed at onboarding."],
 ["Does Reply48 hold my trade payment?","No. Reply48 does not hold buyer or seller funds and does not provide escrow. Use bank confirmed payment terms like TT or LC with your counterparty."],
];
const tutorial=[
 ["1. Sign up","Tap Sign Up. Google first, email code second. Basic details only, no documents now."],
 ["2. Pick your portal","Sell to the world for the seller portal, Buy from the world for the buyer portal. Pick your country and trade markets."],
 ["3. Browse matches","Needs button shows buyer needs. Suppliers button shows seller listings. Masked contacts keep spam out."],
 ["4. Verify when it matters","Verify button opens Tier 1 checks only when you publish or unlock. Trusted badge after ops review."],
 ["5. Unlock and chat","Unlock uses 1 credit and opens chat. Reply stops the 48 hour clock. No reply, credit returns."],
 ["6. Wallet and help","Wallet shows credits and refunds. Help button and Trade Buddy answer questions any time."],
];

const marqueeItems=["India","USA","UAE","Netherlands","UK","Singapore","Bangladesh","Sri Lanka","Nepal","Saudi Arabia","Malaysia","Indonesia","Vietnam","Rice","Spices","Edible oils","Tea","Coffee","Pulses","Textiles","Handicrafts"];

export default async function LandingPage() {
  const [profile,store]=await Promise.all([getSessionProfile(),getStore()]);
  const postHref = profile ? "/buyer/post" : "/login?next=%2Fbuyer%2Fpost";
  const leadsHref = profile?.role === "seller" ? "/seller/dashboard" : "/needs";
  const joinHref = profile ? leadsHref : "/login";

  return (
    <div className="flex min-h-full flex-col">
      <Header profile={profile} /><GsapMotion/>
      <main className="opening mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-16">
        <div className="market-hero hero-animated"><div>
        <p className="hero-kicker">Reply48 Beta Version</p>
        <h1 className="kinetic-headline mt-4 max-w-3xl font-serif text-4xl leading-tight tracking-tight sm:text-6xl" aria-label="Trust is the most expensive thing in trade.">
          <span className="word-swap" aria-hidden="true"><span>Trust</span><span>Reply</span><span>Verified</span></span>
          <span aria-hidden="true"> is the most expensive thing in trade.</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg">
          The master portal for buyer and seller. Pay only for a verified counterparty who replies. Importers post sourcing needs free. Exporters list supply free. Whoever unlocks a match pays per replied lead, in either direction. No reply in 48 hours, your credit returns.
        </p>
        <p className="hero-buddy">Pick your trade side. Trade Buddy picks your verified match. Buyer need or seller supply, one pick, one reply clock.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={joinHref} className="beta-big-button">Beta Version. Join free</Link>
          <Link href={postHref} className="rounded-full border border-[var(--line)] px-5 py-2.5">Post a Need</Link>
          <Link href={leadsHref} className="rounded-full border border-[var(--line)] px-5 py-2.5">Find Buyers</Link>
        </div>
        </div><div className="trade-pick" aria-label="Pick your trade side">
          <div className="emblem-wrap" aria-hidden="true">
            <svg className="reply-emblem" viewBox="0 0 160 160" role="img" aria-label="Reply48 emblem">
              <rect x="18" y="24" width="124" height="96" rx="28" fill="#ffd166" stroke="#070d2e" strokeWidth="7"/>
              <path d="M48 118 L42 146 L82 120" fill="#ffd166" stroke="#070d2e" strokeWidth="7" strokeLinejoin="round"/>
              <circle cx="80" cy="72" r="34" fill="white" stroke="#070d2e" strokeWidth="7"/>
              <path d="M80 50 V72 L98 84" fill="none" stroke="#ff6b00" strokeWidth="9" strokeLinecap="round"/>
              <path d="M118 38 A48 48 0 0 1 132 78" fill="none" stroke="#0e9f6e" strokeWidth="9" strokeLinecap="round"/>
              <path d="M132 60 L133 82 L112 72" fill="#0e9f6e" stroke="#070d2e" strokeWidth="4" strokeLinejoin="round"/>
            </svg>
            <span className="sticker sticker-verified">Verified after review</span>
            <span className="sticker sticker-48">48h or credit back</span>
          </div>
          <p className="pick-title">Trade Buddy pick</p>
          <p className="pick-niche">Spices, oils, rice and agri trade. Cross-border only. Maximum 3 picks per need.</p>
          <div className="pick-cards">
            <Link href={postHref} className="pick-card pick-buyer"><strong>I am a Buyer</strong><span>Post a need free. Get verified seller picks.</span><b>Pick Buyer</b></Link>
            <Link href="/needs?view=suppliers" className="pick-card pick-seller"><strong>I am a Seller</strong><span>List supply free. Get verified buyer picks.</span><b>Pick Seller</b></Link>
          </div>
        </div>
        <ul className="trust-strip mt-10 flex flex-wrap gap-4 text-sm">{["Verified buyer portal","Verified seller portal","48-hour reply window","Credit returns if no reply","Maximum 3 per need"].map(item => <li key={item}>{item}</li>)}</ul>
        <div className="hero-stats"><small>Beta founding cohort</small><span><b>{liveNeeds(store.leads.filter(l=>!/^demo\b/i.test(l.buyer_company)&&!/\(demo\)/i.test(l.product)&&!store.profiles.some(p=>p.id===l.buyer_profile_id&&p.email.endsWith("@demo.test"))), new Date().getTime()).length}</b><span>founding cohort needs open</span></span><span><b>13</b><span>beta countries, China waitlist</span></span></div></div>

        <div className="trade-marquee" aria-label="Beta countries and categories"><div className="trade-marquee-track">{[...marqueeItems,...marqueeItems].map((item,i)=><span key={item+i}>{item}<b aria-hidden="true"> * </b></span>)}</div></div>
        <section className="reveal" aria-labelledby="trust-heading">
          <h2 id="trust-heading">Why should traders trust Reply48?</h2>
          <p className="section-note">Same question, two very different answers. Example chat.</p>
          <div className="chat-compare">
            <article className="chat-box chat-old">
              <header><strong>Traditional website</strong><span>General lead portal</span></header>
              <p className="chat-meta">30 December 2026</p>
              <p className="bubble bubble-me">I have stock ready. Is this buyer trustable? Can you confirm quantity and payment terms?</p>
              <p className="chat-meta">31 December 2026</p>
              <p className="chat-silence">No response. Lead paid, buyer silent, money gone.</p>
            </article>
            <article className="chat-box chat-reply48">
              <header><strong>Trade Buddy</strong><span>Reply48 verified match</span></header>
              <p><span className="verified-badge">Verified Buyer</span> <span className="verified-badge badge-soft">Example</span></p>
              <p className="chat-buyer">Example buyer profile: spices importer, UAE route, example traded volume shown only after verification review. Personalised, trustable, reply committed.</p>
              <p className="chat-meta">30 December 2026</p>
              <p className="bubble bubble-me">I have stock ready. Is this buyer trustable? Can you confirm quantity and payment terms?</p>
              <p className="chat-meta">31 December 2026</p>
              <p className="bubble bubble-them">Yes, verified on Reply48. Quantity and TT terms confirmed. Please share your CIF quote and lead time.</p>
            </article>
          </div>
          <p className="waitlist-line">Beta is live for waitlist onboarding. Register and get 3 free welcome credits after Tier 1 approval.</p>
          <div className="mt-4 flex flex-wrap gap-3"><Link className="primary" href={joinHref}>Register free</Link><a className="market-action" href="#waitlist">Join waitlist</a></div>
        </section>

        <section className="reveal" aria-labelledby="portal-heading">
          <h2 id="portal-heading">Verified seller portal and verified buyer portal</h2>
          <div className="market-grid portal-grid">
            <article className="cue-card block-card"><h3>Verified Buyer Portal</h3><p>Importers post sourcing needs free. Need goes live only after Tier 1 beta verification. Maximum 3 unlocks, no spam, reply commitment in 48 hours.</p><Link href={postHref}>Post a need</Link></article>
            <article className="cue-card block-card"><h3>Verified Seller Portal</h3><p>Exporters list supply free with HS codes, ship countries and payment terms. Unlock verified buyer needs, pay only when the buyer replies.</p><Link href="/needs?view=suppliers">See suppliers</Link></article>
            <article className="cue-card block-card"><h3>Trust verification workflow</h3><p>Tier 0 browse masked listings. Tier 1 publish or unlock: format checks on country documents, then operations manual review in 24 to 48 hours. Trusted badge only after review. Beta truth: not yet a full live registry check in every country.</p><Link href="/policy/verification">Verification policy</Link></article>
          </div>
        </section>

        <section className="reveal" aria-labelledby="cue-heading">
          <h2 id="cue-heading">Built for traders who need the reply</h2>
          <div className="market-grid cue-grid">{cueCards.map(([t,d])=><article className="cue-card block-card" key={t}><h3>{t}</h3><p>{d}</p></article>)}</div>
        </section>

        <section className="reveal" aria-labelledby="scope-heading">
          <h2 id="scope-heading">Total addressable scope</h2>
          <p className="section-note">Scope we serve in beta. No invented market size numbers.</p>
          <div className="market-grid cue-grid">{scopeCards.map(([t,d])=><article className="cue-card block-card" key={t}><h3>{t}</h3><p>{d}</p></article>)}</div>
        </section>

        <OpeningMarket store={store} profile={profile}/>

        <section><h2>How it works</h2><ol className="grid gap-4 sm:grid-cols-4">{["Join free, no documents","Post a need or list supply free","Unlock a cross-border match for one credit","Get a reply in 48 hours or your credit returns"].map((step,i)=><li key={step}>{i+1}. {step}</li>)}</ol></section>

        <section className="reveal" aria-labelledby="try-heading">
          <h2 id="try-heading">Try it with signup</h2>
          <p>Basic details first: name, company, role, country, markets, category. Documents later, only at publish or unlock.</p>
          <ol className="tutorial-list">{tutorial.map(([t,d])=><li key={t}><strong>{t}</strong><span>{d}</span></li>)}</ol>
          <Link className="primary" href={joinHref}>Sign Up free</Link>
        </section>

        <section className="reveal" aria-labelledby="traders-heading">
          <h2 id="traders-heading">Real traders, beta first</h2>
          <p>Reply48 is in beta with founder led onboarding. Founding cohort listings go live only after verification review. Pilot traders test 3 free unlocks and give feedback on a quick call. No fake testimonials, no invented customer numbers.</p>
          <p className="mt-2">Importer supply opens first, then paying unlocks at scale. Participants get direct support and priority matching on the first live need.</p>
        </section>

        <section id="pricing" className="mt-8 space-y-2">
          <h2 className="font-serif text-3xl">Pricing</h2>
          <p>Importers post sourcing needs free. Exporters list supply free. Maximum 3 unlocks per need or listing, no spam, no membership.</p>
          <p>Lead purchasers pay per replied lead only, whichever side unlocks. India prototype pricing: Rs 149 per replied lead, 10-credit pack Rs 1,490 in Stripe test mode, no real money moves. Prices in other currencies are proposed and will be confirmed at onboarding. No amount is set yet.</p>
          <p>No reply in 48 hours, the credit returns. A confirmed invalid contact also returns the credit.</p>
          <p>Tier 1 lead purchasers get 3 welcome credits, valid 30 days.</p>
        </section>

        <section className="mt-8"><h2 className="font-serif text-3xl">Who the beta is for</h2>
          <p>Importers and exporters in {countryListText}. China is waitlist only. Matches are cross-border only. Both businesses must accept the trade route.</p>
        </section>

        <section aria-labelledby="faq-heading">
          <h2 id="faq-heading">Frequent trader questions</h2>
          <div className="faq-list">{faqs.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
          <p className="mt-4">Still have a question? <Link href="/support">Ask Trade Buddy in Help</Link> or <Link href="/talk-to-founder">talk to the founder</Link>.</p>
        </section>

        <div id="waitlist"><BetaWaitlist /></div>

        <footer id="footer-contact" className="site-footer">
          <div className="footer-grid">
            <div><Brand/><p>Pay for replies, not promises.</p><p>Verified buyer and seller portal for cross-border trade.</p>
              <div className="social-row" aria-label="Social links coming soon">
                {["Facebook","Instagram","LinkedIn","X","WhatsApp"].map(s=><a key={s} href="#footer-contact" aria-label={`${s} coming soon`} title={`${s} coming soon`}>{s}<small> soon</small></a>)}
              </div>
            </div>
            <nav aria-label="Important links"><h3>Important links</h3><Link href="/">Home</Link><Link href="/needs">Needs</Link><Link href="/needs?view=suppliers">Suppliers</Link><Link href="/#pricing">Pricing</Link><Link href="/login">Sign Up</Link></nav>
            <nav aria-label="Resources"><h3>Resources</h3><Link href="/support">Help and Trade Buddy</Link><Link href="/#categories">Categories</Link><Link href="/policy/verification">Verification</Link><Link href="/talk-to-founder">Business relations</Link></nav>
            <nav aria-label="Company"><h3>Company</h3><Link href="/talk-to-founder">About us</Link><Link href="/talk-to-founder">Contact us</Link><Link href="/support">Reach out</Link><span>Address shared on onboarding call in beta.</span></nav>
            <nav aria-label="Policies"><h3>Policies</h3>{Object.entries(policies).map(([slug,[title]])=><Link key={slug} href={`/policy/${slug}`}>{title}</Link>)}<Link href="/policy/refund">Cancellation and refund</Link></nav>
          </div>
          <p className="footer-copy">Copyright 2026 Reply48. Trade for trade, reply for reply.</p>
        </footer>
      </main>
    </div>
  );
}
