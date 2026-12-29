import {policies} from "@/lib/catalog";
import {BetaWaitlist} from "@/components/beta-waitlist";
import Link from "next/link";
import {getSessionProfile} from "@/lib/auth";
import {Header} from "@/components/header";
import {Brand} from "@/components/brand";
import {GsapMotion} from "@/components/gsap-motion";
export const instant=false;
const cues=[
["01","Reply, fast","Built for traders who need the reply as soon as possible. That is the whole promise."],
["02","Not generic","Not a generic chat, not a generic portal. A trader, a product, a country route, a reply clock."],
["03","Verified first","Trusted badge only after beta verification review. Signing up alone earns nothing."],
["04","Maximum 3","Maximum 3 unlocks per need. Quotes, not spam. No membership."],
["05","Credit back","No reply in 48 hours, your credit returns. Pay for replies, not promises."]];
const problems=[
["Masked leads","You pay first, then see half a name and no way to judge the buyer."],
["Silent buyers","The lead was old, wrong, or never serious. Nobody owes you a reply."],
["Broker fog","A broker poses as a buyer, takes your quote, and disappears with your price."],
["Money gone","Membership paid, contacts unlocked, silence delivered. No refund for no reply."]];
const diff=[
["Verified both sides","Buyer portal and seller portal. Tier 1 review before a need goes live or a contact unlocks."],
["Knows your trade","Product, HS code, quantity, country route and payment terms shape every match."],
["Shows the clock","Unlock starts a visible 48 hour reply window. Reply stops it. Silence refunds it."],
["Capped at 3","Only three traders can unlock one need, so your quote is read, not buried."],
["Escalates to human","Trade Buddy answers first. A real human steps in when judgment matters."],
["Cross-border only","Seller country and buyer country cannot match. Built for export and import, not domestic noise."]];
const scope=[
["LIVE BETA","Near India","India, Bangladesh, Sri Lanka, Nepal. Short routes, fast first trades."],
["LIVE BETA","Gulf and Asia","UAE, Saudi Arabia, Singapore, Malaysia, Indonesia, Vietnam."],
["LIVE BETA","West corridors","USA, UK, Netherlands. Importer supply and exporter demand, both ways."],
["COMING SOON","China","Waitlist only. Matching opens after verification review is ready there."],
["LIVE BETA","Agri and food first","Rice, spices, edible oils, pulses, tea, coffee and packaged foods lead the beta."],
["COMING SOON","More categories","Textiles, handicrafts and ayurveda widen after reply proof in food trade."]];
const tutorial=[
["1","Sign up","Google first, email code second. Basic details only."],
["2","Pick your side","Buyer portal to post a need. Seller portal to list supply."],
["3","Browse masked","See matches without contact details. Spam stays out."],
["4","Verify at the gate","Documents only when you publish or unlock. Review in 24 to 48 hours."],
["5","Unlock and chat","One credit opens the conversation and starts the reply clock."],
["6","Reply or refund","Reply in 48 hours, or your credit comes back."]];
const faqs=[
["I have stock ready. Where do I find a buyer I can trust?","List supply free in the seller portal, or unlock a verified buyer need matching your product and route. Needs go live only after Tier 1 beta verification."],
["Why do buyers on other portals never reply?","Many portals sell masked or old leads with no reply duty. Here unlocks are capped at 3 and silence returns your credit."],
["Who pays, buyer or seller?","Whoever unlocks. Posting a need and listing supply are free. The side that wants the contact pays per replied lead."],
["What if there is no reply in 48 hours?","Your credit returns automatically. First 3 welcome credits are free after approval, so the first test costs time, not money."],
["How is a trader verified?","Beta verification is format checks on country documents, then operations manual review. Trusted badge only after review."],
["I am a first-time importer. Can I join?","Yes. One reference, a short ops call, trial quantity first. New status is shown honestly until reply history exists."],
["Can a broker join?","Yes, labelled as broker, verified harder, capped until reply history exists. Posing as buyer or seller loses the account."],
["Which countries can trade?","India, USA, UAE, Netherlands, UK, Singapore, Bangladesh, Sri Lanka, Nepal, Saudi Arabia, Malaysia, Indonesia and Vietnam. China waitlist only. Cross-border only."],
["Does Reply48 hold my trade payment?","No escrow, no held funds. Use bank confirmed terms like TT or LC with your counterparty."]];
export default async function LandingPage(){
 const profile=await getSessionProfile();
 const postHref=profile?"/buyer/post":"/login?next=%2Fbuyer%2Fpost";
 const joinHref=profile?"/needs":"/login";
 return(<div className="showcase-wrap"><Header profile={profile}/><GsapMotion/>
 <main className="showcase">
  <section className="sc-hero">
   <div className="sc-hero-copy">
    <p className="sc-eyebrow"><span>Beta Version</span> Reply48 for cross-border traders</p>
    <h1 className="kinetic-headline" aria-label="Trust is the most expensive thing in trade."><span className="word-swap" aria-hidden="true"><span>Trust</span><span>Reply</span><span>Verified</span></span><span aria-hidden="true"> is the most expensive thing in trade.</span></h1>
    <p className="sc-lede">Trade Buddy picks your verified match. Importers post needs free. Sellers list supply free. Whoever unlocks pays only when the other side replies.</p>
    <div className="sc-cta"><Link href={joinHref} className="beta-big-button">Beta Version. Join free</Link><a href="#difference" className="sc-ghost">See the difference</a></div>
    <ul className="sc-proofline"><li>3 free welcome credits</li><li>Maximum 3 per need</li><li>48h or credit back</li></ul>
   </div>
   <div className="trade-pick" aria-label="Pick your trade side">
    <div className="emblem-wrap" aria-hidden="true">
     <svg className="reply-emblem" viewBox="0 0 160 160" role="img" aria-label="Reply48 emblem"><rect x="18" y="24" width="124" height="96" rx="28" fill="#f28c28" stroke="#070d2e" strokeWidth="7"/><path d="M48 118 L42 146 L82 120" fill="#f28c28" stroke="#070d2e" strokeWidth="7" strokeLinejoin="round"/><circle cx="80" cy="72" r="34" fill="white" stroke="#070d2e" strokeWidth="7"/><path d="M80 50 V72 L98 84" fill="none" stroke="#101a3b" strokeWidth="9" strokeLinecap="round"/><path d="M118 38 A48 48 0 0 1 132 78" fill="none" stroke="#f28c28" strokeWidth="9" strokeLinecap="round"/><path d="M132 60 L133 82 L112 72" fill="#f28c28" stroke="#070d2e" strokeWidth="4" strokeLinejoin="round"/></svg>
     <span className="sticker sticker-verified">Verified after review</span><span className="sticker sticker-48">48h or credit back</span>
    </div>
    <p className="pick-title">Pick your trade side.</p>
    <p className="pick-niche">Trade Buddy picks your verified match. Spices, oils, rice and agri trade first.</p>
    <div className="pick-cards">
     <Link href={postHref} className="pick-card pick-buyer"><strong>I am a Buyer</strong><span>Post a need free. Get verified seller picks.</span><b>Pick Buyer</b></Link>
     <Link href="/needs?view=suppliers" className="pick-card pick-seller"><strong>I am a Seller</strong><span>List supply free. Get verified buyer picks.</span><b>Pick Seller</b></Link>
    </div>
   </div>
  </section>

  <section id="difference" className="sc-section">
   <p className="sc-kicker">Why traders trust Reply48</p>
   <h2>See the difference.</h2>
   <p className="sc-sub">One question. Two completely different answers. Example chat, beta founding cohort.</p>
   <p className="sc-question">I have stock ready. Is this buyer trustable? Confirm quantity and payment terms?</p>
   <div className="chat-compare">
    <article className="chat-box chat-old"><header><strong>Traditional website</strong><span>General lead portal</span></header>
     <p className="chat-meta">30 December 2026</p><p className="bubble bubble-me">I have stock ready. Is this buyer trustable? Confirm quantity and payment terms?</p>
     <p className="chat-meta">31 December 2026</p><p className="chat-silence">No response. Lead paid, buyer silent, money gone.</p></article>
    <article className="chat-box chat-reply48"><header><strong>Trade Buddy</strong><span>Personalised. Verified. Reply committed.</span></header>
     <p><span className="verified-badge">Verified Buyer</span> <span className="verified-badge badge-soft">Example</span></p>
     <p className="chat-buyer">Spices importer, UAE route. Profile and traded volume shown after verification review.</p>
     <p className="chat-meta">30 December 2026</p><p className="bubble bubble-me">I have stock ready. Is this buyer trustable? Confirm quantity and payment terms?</p>
     <p className="chat-meta">31 December 2026</p><p className="bubble bubble-them">Yes, verified on Reply48. Quantity and TT terms confirmed. Share your CIF quote and lead time.</p></article>
   </div>
   <div className="sc-wait"><p>Beta waitlist is open. Register and get <b>3 free welcome credits</b> after approval.</p><div><Link className="primary" href={joinHref}>Register free</Link><a className="sc-ghost dark" href="#waitlist">Join waitlist</a></div></div>
  </section>

  <section className="sc-section"><p className="sc-kicker">The promise</p><h2>Built for traders who need the reply as soon as possible.</h2>
   <div className="sc-grid sc-grid-5">{cues.map(([n,t,d])=><article className="sc-card block-card" key={n}><span className="sc-num">{n}</span><h3>{t}</h3><p>{d}</p></article>)}</div></section>

  <section className="sc-section sc-dark"><p className="sc-kicker light">The problem with generic portals</p><h2>Leads are easy to sell. Replies are not.</h2>
   <div className="sc-grid">{problems.map(([t,d],i)=><article className="sc-card dark-card block-card" key={t}><span className="sc-num">{String(i+1).padStart(2,"0")}</span><h3>{t}</h3><p>{d}</p></article>)}</div></section>

  <section className="sc-section"><p className="sc-kicker">What is actually different</p><h2>Built for one purpose. Your next replied trade.</h2>
   <div className="sc-grid">{diff.map(([t,d],i)=><article className="sc-card block-card" key={t}><span className="sc-num">{String(i+1).padStart(2,"0")}</span><h3>{t}</h3><p>{d}</p></article>)}</div></section>

  <section className="sc-section"><p className="sc-kicker">Total addressable scope</p><h2>One portal, every corridor we can verify.</h2><p className="sc-sub">Live means beta onboarding open. Coming soon means waitlist, honestly labelled.</p>
   <div className="sc-grid">{scope.map(([s,t,d])=><article className="sc-card block-card" key={t}><span className={s==="LIVE BETA"?"sc-tag live":"sc-tag soon"}>{s}</span><h3>{t}</h3><p>{d}</p></article>)}</div></section>

  <section className="sc-section sc-split"><div><p className="sc-kicker">Try it with signup</p><h2>Basic details first. Documents only at the gate.</h2>
   <p className="sc-sub">Why we ask first: your side, country and product decide every match. Verification waits until you publish or unlock, so joining takes a minute.</p>
   <Link className="primary" href={joinHref}>Sign Up free</Link></div>
   <ol className="tutorial-list">{tutorial.map(([n,t,d])=><li key={n}><span className="sc-num">{n}</span><strong>{t}</strong><span>{d}</span></li>)}</ol></section>

  <section className="sc-section sc-dark"><p className="sc-kicker light">When Trade Buddy is not enough</p><h2>Escalates to a real human.</h2>
   <p className="sc-sub light">Founder led beta onboarding. Verification judgment, a stuck reply, a disputed contact: a person reviews it, not a script. Pilot traders test 3 free unlocks and give feedback on a quick call.</p>
   <Link className="beta-big-button" href="/talk-to-founder">Talk to the founder</Link></section>

  <section className="sc-section"><p className="sc-kicker">Questions</p><h2>Frequent trader questions</h2>
   <div className="faq-list">{faqs.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
   <p className="sc-sub">Still stuck? <Link href="/support">Ask Trade Buddy in Help</Link>.</p></section>

  <div id="waitlist" className="sc-waitlist"><BetaWaitlist/></div>

  <footer id="footer-contact" className="site-footer"><div className="footer-grid">
   <div><Brand/><p>Pay for replies, not promises.</p><p>Verified buyer and seller portal for cross-border trade.</p>
    <div className="social-row" aria-label="Social links coming soon">{["Facebook","Instagram","LinkedIn","X","WhatsApp"].map(s=><a key={s} href="#footer-contact" aria-label={`${s} coming soon`}>{s}<small> soon</small></a>)}</div></div>
   <nav aria-label="Important links"><h3>Important links</h3><Link href="/">Home</Link><Link href="/needs">Needs</Link><Link href="/needs?view=suppliers">Suppliers</Link><Link href="/login">Sign Up</Link></nav>
   <nav aria-label="Resources"><h3>Resources</h3><Link href="/support">Help and Trade Buddy</Link><Link href="/policy/verification">Verification</Link><Link href="/talk-to-founder">Business relations</Link></nav>
   <nav aria-label="Company"><h3>Company</h3><Link href="/talk-to-founder">About us</Link><Link href="/talk-to-founder">Contact us</Link><span>Address shared on onboarding call in beta.</span></nav>
   <nav aria-label="Policies"><h3>Policies</h3>{Object.entries(policies).map(([slug,[title]])=><Link key={slug} href={`/policy/${slug}`}>{title}</Link>)}<Link href="/policy/refund">Cancellation and refund</Link></nav>
  </div><p className="footer-copy">Copyright 2026 Reply48. Trade for trade, reply for reply.</p></footer>
 </main></div>);
}
