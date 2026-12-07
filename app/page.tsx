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
      </main>
    </div>
  );
}
