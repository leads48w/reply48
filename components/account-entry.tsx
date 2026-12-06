"use client";

import { useState } from "react";
import { passwordAccount } from "@/app/actions/auth";
import { LoginForm } from "./login-form";

export function AccountEntry() {
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  return <div className="mx-auto w-full max-w-md">
    <h1 className="mb-4 font-serif text-3xl">{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
    <form className="grid gap-4 rounded-2xl border p-6" action={async form => {
      setPending(true);
      try { setMessage((await passwordAccount(form)).message); }
      finally { setPending(false); }
    }}>
      <input type="hidden" name="mode" value={mode} />
      {mode === "signup" && <fieldset><legend className="mb-2">Sign up as</legend>
        <label className="mr-6"><input type="radio" name="role" value="buyer" required /> Buyer</label>
        <label><input type="radio" name="role" value="seller" required /> Seller</label>
      </fieldset>}
      <label>Work email<input className="block w-full rounded border bg-white p-2" name="email" autoComplete="email" type="email" required /></label>
      <label>Password<input className="block w-full rounded border bg-white p-2" name="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={mode === "signup" ? 8 : undefined} required /></label>
      <button disabled={pending} className="rounded-full bg-[var(--ink)] px-4 py-2 text-white">{pending ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}</button>
    </form>
    {message && <p className="mt-3" role="status">{message}</p>}
    <button className="my-4 underline" onClick={() => {setMessage(""); setMode(mode === "signup" ? "signin" : "signup");}}>
      {mode === "signup" ? "Already registered? Sign in" : "Create an account"}
    </button>
    <details className="mb-3"><summary className="cursor-pointer">Enter email confirmation code</summary>
      <form className="grid gap-3 p-3" action={async form => setMessage((await passwordAccount(form)).message)}>
        <input type="hidden" name="mode" value="confirm" />
        <label>Work email<input type="email" name="email" required className="block border p-2" /></label>
        <label>Confirmation code<input name="token" required autoComplete="one-time-code" className="block border p-2" /></label>
        <button className="rounded border p-2">Confirm email</button>
      </form>
    </details>
    <details><summary className="cursor-pointer">Explore with a fictional demo account</summary><LoginForm /></details>
  </div>;
}
