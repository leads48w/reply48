import {confirmedUnlock} from "@/lib/types";
import { ProductPhoto } from "@/components/product-photo";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { requireProfile } from "@/lib/auth";
import { getStore } from "@/lib/store";

export default async function MyLeadsPage() {
  const profile = await requireProfile();
  if (!profile.role) redirect("/role");
  const { leads, unlocks, contacts } = await getStore();
  const saved = unlocks.filter(row => confirmedUnlock(row) && (row.seller_id === profile.id || leads.some(lead=>lead.id===row.lead_id && lead.buyer_profile_id===profile.id)));
  return <PageShell>
    <h1 className="font-serif text-3xl">My leads</h1>
    {profile.role==="buyer"&&<section className="my-4 space-y-3"><h2>My posted needs</h2>
      {leads.filter(l=>l.buyer_profile_id===profile.id).map(l=><article className="rounded-xl border p-4" key={l.id}>
        <Link href={"/leads/"+l.id}>{l.product} · {l.country} · {l.status}</Link>
        <Link className="block underline" href={"/buyer/brief/"+l.id}>Optional sourcing brief · USD 19 test</Link>
      </article>)}<Link className="primary" href="/buyer/post">Post a need free</Link><h2>Conversations</h2>
      {!saved.length&&<p>Your conversations will appear when a seller unlocks a need.</p>}</section>}
    {profile.role==="seller"&&saved.length === 0 && <p className="my-4">Your unlocked contacts will appear here. <Link className="underline" href="/seller/dashboard">Browse matches</Link></p>}
    <ul className="mt-5 grid gap-4">{saved.map(unlock => {
      const lead = leads.find(item => item.id === unlock.lead_id);
      const contact = contacts.find(item => item.lead_id === unlock.lead_id);
      return lead && <li key={unlock.id} className="rounded-xl border p-4">
        <ProductPhoto hs={lead.hs_code}/>
        <Link className="font-medium underline" href={`/leads/${lead.id}`}>{lead.buyer_company} · {lead.product}</Link>
        <p>{lead.country} · {contact?.email}</p>
        <p>{unlock.state}</p><Link className="underline" href={`/chat/${unlock.id}`}>Open chat</Link>
      </li>;
    })}</ul>
  </PageShell>;
}
