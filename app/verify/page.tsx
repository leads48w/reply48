import { redirect } from "next/navigation";
import { verifyBusiness } from "@/app/actions/profile";
import { PageShell } from "@/components/page-shell";
import { requireProfile } from "@/lib/auth";

const buyerFields = [
  ["business_email", "Procurement contact email (fictional)", "company@demo.test"],
  ["licence", "Trade licence filename (upload placeholder)", "fictional-licence.pdf"],
];
const sellerFields = [
  ["pan", "PAN", "ABCDE0000A"],
  ["gstin", "GSTIN", "00ABCDE0000A0Z0"],
  ["iec", "IEC", "ABCDE0000A"],
  ["bank_account", "Bank account", "000000000"],
  ["ifsc", "IFSC", "DEMO0000000"],
];

export default async function VerifyPage() {
  const profile = await requireProfile();
  if (!profile.role) redirect("/role");
  const buyer = profile.role === "buyer";
  const fields = buyer ? buyerFields : sellerFields;
  return (
    <PageShell>
      <h1 className="font-serif text-3xl">{buyer ? "Buyer" : "Seller"} verification</h1>
      <p className="mt-2 text-sm">Prototype verification checks formats. Production verification uses verification APIs.</p>
      <p className="mt-2 text-sm">Use fictional details only. Document and bank fields are discarded after the check.</p>
      <p className="mt-3 font-medium" role="status">{profile.verified_status}</p>
      <form action={verifyBusiness} className="mt-5 grid max-w-lg gap-3 rounded-2xl border p-5">
        <label>Company<input className="block w-full rounded border bg-white p-2" name="company" defaultValue={profile.company_name} required /></label>
        <label>Country<input className="block w-full rounded border bg-white p-2" name="country" defaultValue={profile.country} required /></label>
        {!buyer && <label>Catalog HS codes<input className="block w-full rounded border bg-white p-2" name="catalog" defaultValue={profile.seller_hs_codes.join(", ")} placeholder="151311, 151319" required /></label>}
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
