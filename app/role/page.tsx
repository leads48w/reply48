import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { chooseRole } from "@/app/actions/role";
import { PageShell } from "@/components/page-shell";
import { getSessionProfile } from "@/lib/auth";

export const instant = false;
export const metadata: Metadata = { title: "Choose role" };

export default async function RolePage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?required=1");
  if (profile.role === "seller") redirect("/seller/dashboard");
  if (profile.role === "buyer") redirect("/buyer/post");

  return (
    <PageShell>
      <h1 className="mb-2 font-serif text-3xl">Choose a role</h1>
      <p className="mb-6 text-[var(--muted)]">Pick Buyer or Seller after login.</p>
      <form action={chooseRole} className="flex flex-wrap gap-3">
        <button
          name="role"
          value="buyer"
          className="rounded-full bg-[var(--ink)] px-5 py-2.5 text-[var(--paper)]"
        >
          I am a Buyer
        </button>
        <button
          name="role"
          value="seller"
          className="rounded-full border border-[var(--line)] px-5 py-2.5"
        >
          I am a Seller
        </button>
      </form>
    </PageShell>
  );
}
