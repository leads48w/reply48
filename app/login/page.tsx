import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountEntry } from "@/components/account-entry";
import { PageShell } from "@/components/page-shell";
import { getSessionProfile } from "@/lib/auth";

export const instant = false;
export const metadata: Metadata = { title: "Login" };

export default async function LoginPage() {
  const profile = await getSessionProfile();
  if (profile?.role === "seller") redirect("/seller/dashboard");
  if (profile?.role === "buyer") redirect("/seller/dashboard");
  if (profile) redirect("/role");

  return (
    <PageShell>
      <AccountEntry />
    </PageShell>
  );
}
