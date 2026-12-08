import {ExperienceChoice} from "@/components/experience-choice";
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
        Simple check: HS format, quantity present, terms present. Then save as a lead.
      </p>
      {profile.onboarding_pending && !profile.experience_level ? <section><h2>Choose your experience</h2><ExperienceChoice /></section> : profile.tier===1?<NeedForm />:<p>Tier 1 verification is required to post a live need. <a href="/verify">Verify now</a></p>}
    </PageShell>
  );
}
