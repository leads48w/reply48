import {returnUnanswered,replyWindowExpired} from "@/lib/thread";
import { confirmedUnlock, isApproved } from "@/lib/types";
import { sellerCreditActivity } from "@/lib/beta-metrics";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { buyCredits,claimWelcome } from "@/app/actions/billing";
import { PageShell } from "@/components/page-shell";
import { requireProfile } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { availableLots } from "@/lib/ledger";
import { stripe } from "@/lib/stripe";

type InvoicePreview = {
  subtotal: number;
  amount_due: number;
  total_pretax_credit_amounts?: { amount: number; type: string }[];
};

const rupees = (amount: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR",
}).format(amount / 100);

async function preview(customer: string): Promise<InvoicePreview | null> {
  const subscriptions = await stripe<{ data: { id: string; metadata: { reply48?: string } }[] }>("subscriptions", {
    fields: { customer, status: "active" },
  });
  const subscription = subscriptions.data.find((item) => item.metadata.reply48 === "true");
  if (!subscription) return null;
  return stripe("invoices/create_preview", { method: "POST", fields: { customer, subscription: subscription.id } });
}

export default async function WalletPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  await connection();
  const profile = await requireProfile();
  if (profile.role !== 'seller') redirect('/seller/dashboard');
  let store = await getStore();
  const due=store.unlocks.filter(u=>u.seller_id===profile.id && confirmedUnlock(u) && u.reply_status==="none" && replyWindowExpired(u));
  if(due.length){
    await Promise.allSettled(due.map(u=>returnUnanswered(u)));
    store=await getStore();
  }
  const { history, used, refunds } = sellerCreditActivity(profile.id, store.unlocks);
  const lots=store.credit_lots.filter(l=>l.profile_id===profile.id);
  const grants=lots.filter(lot=>!lot.demo_credit).reduce((sum,l)=>sum+l.credits_total,0);
  const balance=availableLots(lots,profile.id).reduce((sum,l)=>sum+l.credits_remaining,0);
  const invoice=profile.stripe_customer_id ? await preview(profile.stripe_customer_id).catch(()=>null) : null;
  const checkout = (await searchParams).checkout;
  const title = (id: string) => {
    const lead = store.leads.find((item) => item.id === id);
    return lead ? `${lead.product} · HS ${lead.hs_code}` : "Lead";
  };
  const invoiceCredits = invoice?.total_pretax_credit_amounts
    ?.filter((entry) => entry.type === "credit_balance_transaction")
    .reduce((total, entry) => total + entry.amount, 0) ?? 0;

  return (
    <PageShell>
      <h1 className="font-serif text-3xl">Wallet</h1>
      {!process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") && <p role="status" className="mt-3">Stripe test payments need setup. The Tier 1 demo desk can unlock and get a credit back with demo credits. Purchases require Stripe test billing.</p>}
      {balance <= 2 && <p className="mt-3">Low credit balance. Top up before your next unlock.</p>}
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <section className="rounded-2xl border p-5">
          <h2 className="font-medium">Credits left</h2>
          <p className="my-2 text-3xl">{balance}</p>
          <p className="mb-3 text-sm">Credits used · {used.length}<br />Credits refunded · {refunds.length}<br />Stripe Billing grants including returns · {grants ?? "Unavailable"}</p>
          {isApproved(profile) ? (
            <form action={buyCredits}><button className="billing-action">Buy 10 credits · ₹1,490</button></form>
          ) : <Link className="underline" href="/verify">Verify to buy credits and unlock</Link>}
          <p className="mt-2">Welcome: 3 credits on Tier 1 approval, valid for 30 days.</p>
          <p>{lots.find(l=>l.source==="welcome")?.expires_at ? "Welcome expiry: " + lots.find(l=>l.source==="welcome")!.expires_at!.slice(0,10) : "Welcome grant awaiting Stripe confirmation."}</p>
          {isApproved(profile) && !lots.some(l=>l.source==="welcome" && !l.demo_credit) && process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") && process.env.STRIPE_METERED_PRICE_ID && <form action={claimWelcome}><button className="mt-2 rounded border p-2">Claim welcome credits</button></form>}
          {checkout === "welcome-pending" && <p>Stripe has not confirmed your welcome credits. <Link href="/verify" className="underline">Retry verification</Link></p>}
          {checkout === "paid" && <p className="mt-3 text-sm">Checkout complete. Refresh to check for the verified Stripe grant.</p>}
          {checkout === "unavailable" && <p className="mt-3 text-sm" role="alert">Test Checkout is unavailable. Check billing setup and retry.</p>}
        </section>
        <section className="rounded-2xl border p-5">
          <h2 className="font-medium">Stripe invoice preview</h2>
          {invoice ? <dl className="mt-3 grid grid-cols-2 gap-2">
            <dt>Metered usage</dt><dd>{rupees(invoice.subtotal)}</dd>
            <dt>Billing credits applied</dt><dd>−{rupees(invoiceCredits)}</dd>
            <dt>Amount due</dt><dd>{rupees(invoice.amount_due)}</dd>
          </dl> : <p className="mt-3 text-sm">Preview unavailable. Stripe may still be processing billing updates.</p>}
        </section>
        <section className="rounded-2xl border p-5">
          <h2 className="font-medium">Transactions</h2>
          {lots.map(l=><p key={l.id}>{l.created_at.slice(0,10)} · {l.source}{l.demo_credit ? " (demo credit)" : ""} · +{l.credits_total} credits{!l.demo_credit && ` · Rs ${l.credits_total*149}`}</p>)}
          <h2 className="mt-3 font-medium">Unlock history</h2>
          {history.length ? <ul className="mt-3 space-y-2">{history.map((unlock) => (
            <li key={unlock.id}><Link className="underline" href={`/leads/${unlock.lead_id}`}>{title(unlock.lead_id)}</Link>
              {unlock.unlocked_at.slice(0,10)} · 1 credit · Rs 149{" · "}{!confirmedUnlock(unlock) ? "Payment pending" : unlock.refund_pending ? "Credit return pending" : unlock.reply_status === "none" ? "Awaiting reply" : unlock.state}{unlock.demo_credit && " · Demo credit"}
            </li>
          ))}</ul> : <p className="mt-3 text-sm">No unlocks yet.</p>}
        </section>
        <section className="rounded-2xl border p-5">
          <h2 className="font-medium">Refunds</h2>
          {refunds.length > 0
            ? <ul className="mt-3 space-y-2">{refunds.map((unlock) => <li key={unlock.id}>{title(unlock.lead_id)} · 1 credit returned</li>)}</ul>
            : <p className="mt-3 text-sm">No credits returned yet.</p>}
        </section>
      </div>
    </PageShell>
  );
}
