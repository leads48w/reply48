import {Brand} from "@/components/brand";
import {SignupWizard} from "@/components/signup-wizard";
import {destination,validHs} from "@/lib/entry";
import {afterLogin} from "@/lib/onboarding";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountEntry } from "@/components/account-entry";
import { PageShell } from "@/components/page-shell";
import { getSessionProfile } from "@/lib/auth";

export const instant = false;
export const metadata: Metadata = { title: "Login" };

export default async function LoginPage({searchParams}:{searchParams:Promise<{required?:string;next?:string;error?:string;method?:string;trial?:string;hs?:string;view?:string}>}) {
  const profile = await getSessionProfile();
  const q=await searchParams,next=destination(q.next);
  if(!profile && q.method==="google" && process.env.GOOGLE_AUTH_ENABLED==="true")redirect("/api/auth/google?next="+encodeURIComponent(next));
  if(profile?.role)redirect(next||afterLogin(profile));
  if(!profile && q.trial==="1"){
    const initialCodes=typeof q.hs==="string"?q.hs.split(",").filter(validHs):[];
    return <PageShell><Brand/><SignupWizard trial initialCodes={initialCodes}
      buyer={q.view ? q.view==="suppliers" : next==="/buyer/post"} next={next}/></PageShell>;
  }
  if(profile)return <PageShell><Brand/><SignupWizard trial={false} buyer={next==="/buyer/post"} next={next}/></PageShell>;
  return (
    <PageShell><Brand/>
      {(await searchParams).required && <p>Please sign in to continue</p>}{q.method==="google" && <p role="status">Google sign-in opens with beta invites, use email code</p>}{q.error&&<p role="alert">Google sign-in could not finish. Use email code.</p>}<AccountEntry next={next} google={process.env.GOOGLE_AUTH_ENABLED==="true"}/>
    </PageShell>
  );
}
