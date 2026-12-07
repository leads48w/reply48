import { redirect } from "next/navigation";
import { verifyBusiness } from "@/app/actions/profile";
import { PageShell } from "@/components/page-shell";
import { getStore } from "@/lib/store";
import { requireProfile } from "@/lib/auth";

const buyerFields = [
  ["business_email", "Procurement contact email (fictional)", "company@demo.test"],
  ["website","Company website","https://buyer.demo.test"], ["tax","Tax ID","DEMO-TAX-01"], ["trade","Trade ID","DEMO-TRADE-01"], ["phone","Phone","+00 111 000 0000"],
];
const sellerFields = [
  ["pan", "PAN", "ABCDE0000A"],
  ["gstin", "GSTIN", "00ABCDE0000A0Z0"],
  ["iec", "IEC", "ABCDE0000A"],
  ["bank_account", "Bank last four", "0000"],
  ["ifsc", "IFSC", "DEMO0000000"],
];

export default async function VerifyPage() {
  const profile = await requireProfile();
  if (!profile.role) redirect("/role");
  const buyer = profile.role === "buyer";
  const checks=(await getStore()).verification_checks.filter(c=>c.profile_id===profile.id);
  const fields = buyer ? buyerFields : sellerFields;
  return (
    <PageShell>
      <h1 className="font-serif text-3xl">{buyer ? "Buyer" : "Seller"} verification</h1>
      <p className="mt-2 text-sm">Prototype verification checks formats. Production verification uses verification APIs.</p>
      <p className="mt-2 text-sm">Use fictional details only. Demo registry: {buyer ? "Buyer Desk, DEMO-BUY-01, DEMO-TAX-01, DEMO-TRADE-01" : "Demo Export Desk, DEMO-SELL-01, PAN and IEC ABCDE0000A"}.</p>
      <p className="mt-3 font-medium" role="status">Tier {profile.tier} · {profile.verified_status}</p>
      <ul>{checks.map(c=><li key={c.id}>{c.check_name}: {c.result}{c.result==="Fail" && " · "+c.detail}</li>)}</ul>
      <form action={verifyBusiness} className="mt-5 grid max-w-lg gap-3 rounded-2xl border p-5">
        <label>Company<input className="block w-full rounded border bg-white p-2" name="company" defaultValue={profile.company_name} required /></label>
        <label>Country<input className="block w-full rounded border bg-white p-2" name="country" defaultValue={profile.country} required /></label>
        {!buyer && <label>Catalog HS codes<input className="block w-full rounded border bg-white p-2" name="catalog" defaultValue={profile.seller_hs_codes.join(", ")} placeholder="151311, 151319" required /></label>}
        <label>Licence or registry ID<input className="block w-full rounded border p-2" required name="registry" placeholder={buyer?"DEMO-BUY-01":"DEMO-SELL-01"}/></label>
        {!buyer && <><label>Shipping countries<input name="countries" defaultValue={profile.ship_countries.join(", ")} required/></label><label>Accepted terms<input name="terms" defaultValue={profile.accepted_terms.join(", ")} required/></label></>}
        {fields.map(([name, label, placeholder]) => (
          <label key={name}>{label}
            <input className="block w-full rounded border bg-white p-2" name={name} placeholder={placeholder} required autoComplete="off" />
          </label>
        ))}
        <button className="rounded-full bg-[var(--ink)] px-4 py-2 text-[var(--paper)]">Run prototype check</button>
      </form>
    </PageShell>
  );
}
