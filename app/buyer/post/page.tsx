import {SEED_PROFILE_IDS} from "@/lib/seed";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NeedForm } from "@/components/need-form";
import { PageShell } from "@/components/page-shell";
import { getSessionProfile } from "@/lib/auth";

export const instant = false;
export const metadata: Metadata = { title: "Post a Need" };

export default async function PostNeedPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?required=1");
  if (!profile.role) redirect("/role");
  if (profile.role !== "buyer") redirect("/seller/dashboard");

  return (
    <PageShell>
      <h1 className="mb-2 font-serif text-3xl">Post a Need</h1>
      <p className="mb-6 text-[var(--muted)]">
        {profile.tier===1?"Choose your product and terms. Posting is free.":<>Explore the form freely. <a className="underline" href="/verify">Verify before publishing</a>. This browser saves your draft as you type.</>}
      </p>
      <NeedForm suppliers={profile.entry_details?.suppliers} key={profile.id} profileId={profile.id} approved={profile.tier===1} country={profile.country} demo={profile.id===SEED_PROFILE_IDS.buyer}/>
    </PageShell>
  );
}
