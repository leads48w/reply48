"use client";

import { useState } from "react";
import { LoginForm } from "./login-form";

export function AccountEntry({next = "", google = false}: {next?: string; google?: boolean}) {
  const [message, setMessage] = useState("");

  return <div className="mx-auto w-full max-w-md">
    <h1 className="mb-4 font-serif text-3xl">Sign in or join free</h1>
    <p>Step 1 of 2 · No documents needed</p>
    <a className="primary google" href={"/login?trial=1&next="+encodeURIComponent(next)}>Try instantly without email</a>
    <p className="text-sm">Temporary demo. Use fictional business details only.</p>
    <a className={google?"primary google":"google inline-block underline"} href={"/api/auth/google?next="+encodeURIComponent(next)} onClick={event=>{
      if (!google) {
        event.preventDefault();
        setMessage("Google sign-in opens with beta invites, use email code");
      }
    }}>Sign up with Google</a>
    {message && <p role="status">{message}</p>}
    <details id="email-code" open className="mb-3">
      <summary>Email code login</summary>
      <LoginForm desks={false} next={next}/>
    </details>
    <details id="demo-desks" open className="mb-3">
      <summary>Demo desks</summary>
      <LoginForm next={next}/>
    </details>
  </div>;
}
