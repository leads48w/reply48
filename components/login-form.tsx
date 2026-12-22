"use client";

import { unstable_rethrow } from "next/navigation";
import { useState } from "react";
import { sendOtp, verifyOtp } from "@/app/actions/auth";
import { DEMO_OTP } from "@/lib/config";
import { DEMO_LOGINS } from "@/lib/seed";

export function LoginForm({desks=true,next=""}:{desks?:boolean;next?:string}) {
  const [email, setEmail] = useState(desks?"seller-t1@demo.test":"");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSend(formData: FormData) {
    setPending(true);
    setError(null);
    try {
      const result = await sendOtp(formData);
      if ("error" in result) setError(result.error);
      else setSent(true);
    } catch (cause) {
      unstable_rethrow(cause);
      setError("Could not request your code. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  async function onVerify(formData: FormData) {
    setPending(true);
    setError(null);
    try {
      formData.set("next",next);
      const result = await verifyOtp(formData);
      if (result && "error" in result) setError(result.error);
    } catch (cause) {
      unstable_rethrow(cause);
      setError("Could not sign in. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 shadow-sm">
      <p className="mb-4 text-sm text-[var(--muted)]">
        {desks ? "Choose a fictional desk to try Reply48." : "We email you a one-time code. No password to remember."}
      </p>
      <div className="mb-5 flex flex-wrap gap-2">
        {desks && DEMO_LOGINS.map((login) => (
          <form key={login.email} action={onVerify}>
            <input type="hidden" name="email" value={login.email}/>
            <input type="hidden" name="token" value={DEMO_OTP}/>
            <button disabled={pending} className="rounded-full border border-[var(--line)] px-3 py-2 text-sm">
              {login.label}
            </button>
          </form>
        ))}
      </div>

      {!desks && (!sent ? (
        <form action={onSend} className="flex flex-col gap-3">
          <label className="text-sm">
            Work email
            <input
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email" inputMode="email" placeholder="you@company.com"
              className="mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2"
            />
          </label>
          <button
            disabled={pending}
            className="rounded-full bg-[var(--ink)] px-4 py-2 text-[var(--paper)] disabled:opacity-60"
          >
            {pending ? "Sending code..." : "Email me a code"}
          </button>
        </form>
      ) : (
        <form action={onVerify} className="flex flex-col gap-3">
          <input type="hidden" name="email" value={email} />
          <p className="text-sm text-[var(--muted)]">{email.endsWith("@demo.test") ? "Demo address. Use the demo code shown." : `Code sent to ${email}. Check inbox and spam.`}</p>
          <label className="text-sm">
            6 digit code
            <input
              name="token" autoComplete="one-time-code" inputMode="numeric"
              required
              defaultValue={email.endsWith("@demo.test") ? DEMO_OTP : ""}
              className="mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 tracking-widest"
            />
          </label>
          <button
            disabled={pending}
            className="rounded-full bg-[var(--ink)] px-4 py-2 text-[var(--paper)] disabled:opacity-60"
          >
            {pending ? "Checking..." : "Verify and continue"}
          </button>
          <button type="button" disabled={pending} onClick={()=>{setSent(false);setError(null)}}>Change email or resend</button>
        </form>
      ))}
      {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
    </div>
  );
}
