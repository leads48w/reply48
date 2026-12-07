import {afterLogin} from "@/lib/onboarding";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountEntry } from "@/components/account-entry";
import { PageShell } from "@/components/page-shell";
import { getSessionProfile } from "@/lib/auth";

export const instant = false;
export const metadata: Metadata = { title: "Login" };

export default async function LoginPage({searchParams}:{searchParams:Promise<{required?:string}>}) {
  const profile = await getSessionProfile();
  if(profile)redirect(afterLogin(profile));
  return (
    <PageShell>
      {(await searchParams).required && <p>Please sign in to continue</p>}<AccountEntry />
    </PageShell>
  );
}
