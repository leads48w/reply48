import {buyerCountries} from "@/lib/entry";
import {HsField,ShippingCountries} from "@/components/market-fields";
import { savePreferences } from "@/app/actions/profile";
import { PageShell } from "@/components/page-shell";
import { requireProfile } from "@/lib/auth";

export default async function ProfilePage() {
  const profile = await requireProfile();
  const details = [
    ["Role", profile.role ?? "Choose a role"],
    ["Company", profile.company_name],
    ["Country", profile.country],
    ["Verification", profile.verified_status],
    ["Stripe customer", profile.stripe_customer_id ? `cus_••••${profile.stripe_customer_id.slice(-4)}` : "None"],
  ];
  const preferences = [
    ["hs_codes", "HS codes", profile.seller_hs_codes],
    ["countries", "Ship countries", profile.ship_countries],
    ["terms", "Accepted payment terms", profile.accepted_terms],
  ] as const;
  return (
    <PageShell>
      <h1 className="font-serif text-3xl">Profile</h1>
      <a href="/onboarding?change=1">Experience: {profile.experience_level??"Choose"} · Change</a>
      <dl className="my-5 grid gap-3 sm:grid-cols-2">
        {details.map(([label, value]) => <div key={label}><dt className="text-sm text-[var(--muted)]">{label}</dt><dd>{value}</dd></div>)}
      </dl>
      {profile.role==="buyer" && <form action={savePreferences} className="wizard">
        <ShippingCountries label="Allowed supplier countries" value={profile.entry_details?.suppliers ?? buyerCountries}/>
        <button className="primary">Save preferences</button></form>}
      {profile.role === "seller" && (
        <form action={savePreferences} className="grid max-w-lg gap-3 rounded-2xl border p-5">
          <h2 className="font-medium">Matching preferences</h2>
          <p className="text-sm">Separate values with commas.</p>
          {preferences.map(([name, label, values]) => (
            name==="hs_codes"?<HsField key={name} name={name} value={values}/>:name==="countries"?<ShippingCountries key={name} value={values}/>:<label key={name}>{label}
              <input className="block w-full rounded border bg-white p-2" name={name} defaultValue={values.join(", ")} />
            </label>
          ))}
          <button className="rounded-full bg-[var(--ink)] px-4 py-2 text-[var(--paper)]">Save preferences</button>
        </form>
      )}
    </PageShell>
  );
}
