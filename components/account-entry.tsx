"use client";

import { unstable_rethrow } from "next/navigation";
import { useState } from "react";
import { passwordAccount } from "@/app/actions/auth";
import { LoginForm } from "./login-form";

export function AccountEntry({next="",google=false}:{next?:string;google?:boolean}) {
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(form: FormData) {
    setPending(true);
    setMessage("");
    form.set("next",next);
    try {
      setMessage((await passwordAccount(form)).message);
    } catch (cause) {
      unstable_rethrow(cause);
      setMessage("Could not reach account services. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }
  return <div className="mx-auto w-full max-w-md">
    <h1 className="mb-4 font-serif text-3xl">{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
    <p>Step 1 of 4 · Account</p><a className="primary google" href={"/api/auth/google?next="+encodeURIComponent(next)} onClick={e=>{if(!google){e.preventDefault();setMessage("Google sign-in opens with beta invites, use email code")}}}>Sign up with Google</a>
    <details id="email-code" open className="mb-3"><summary>Email code login</summary><LoginForm desks={false} next={next}/></details>
    <details id="demo-desks" open className="mb-3"><summary>Demo desks: Seller Tier 1, Seller Tier 0, Buyer</summary><LoginForm next={next}/></details>
    <form className="grid gap-4 rounded-2xl border p-6" action={submit}>
      <input type="hidden" name="mode" value={mode} />

      <label>Work email<input className="block w-full rounded border bg-white p-2" name="email" autoComplete="email" type="email" required /></label>
      <label>Password<input className="block w-full rounded border bg-white p-2" name="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={mode === "signup" ? 8 : undefined} required /></label>
      <button disabled={pending} className="rounded-full bg-[var(--ink)] px-4 py-2 text-white">{pending ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}</button>
    </form>
    {message && <p className="mt-3" role="status">{message}</p>}
    <button className="my-4 underline" onClick={() => {setMessage(""); setMode(mode === "signup" ? "signin" : "signup");}}>
      {mode === "signup" ? "Already registered? Sign in" : "Create an account"}
    </button>
    <details className="mb-3"><summary className="cursor-pointer">Enter email confirmation code</summary>
      <form className="grid gap-3 p-3" action={submit}>
        <input type="hidden" name="mode" value="confirm" />
        <label>Work email<input type="email" name="email" required className="block border p-2" /></label>
        <label>Confirmation code<input name="token" required autoComplete="one-time-code" className="block border p-2" /></label>
        <button className="rounded border p-2">Confirm email</button>
      </form>
    </details>

  </div>;
}
