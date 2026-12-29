"use client";

import { useState } from "react";
import { LoginForm } from "./login-form";

export function AccountEntry({next = "", google = false}: {next?: string; google?: boolean}) {
  const [message, setMessage] = useState("");

  return <div className="mx-auto w-full max-w-md funnel-card">
    <ol className="funnel-steps" aria-label="Signup progress">
      <li aria-current="step"><span>1</span> Sign in</li>
      <li><span>2</span> Basic details</li>
      <li><span>3</span> Browse matches</li>
    </ol>
    <h1 className="mb-2 font-serif text-3xl">Sign in or join free</h1>
    <p className="funnel-note">Step 1 of 2. Basic details only. No documents needed now. Verification comes later, only when you publish or unlock.</p>
    {next && <p className="funnel-note">After signup you land back on the listing you opened.</p>}
    <a className={google?"primary google":"google inline-block underline"} href={"/api/auth/google?next="+encodeURIComponent(next)} onClick={event=>{
      if (!google) {
        event.preventDefault();
        setMessage("Google sign-in is not open here yet. Use the email code below.");
      }
    }}>Continue with Google</a>
    {message && <p role="status">{message}</p>}
    <div className="funnel-divider" aria-hidden="true"><span>or</span></div>
    <details id="email-code" open className="mb-3">
      <summary>Email code login</summary>
      <LoginForm desks={false} next={next}/>
    </details>
    <p className="funnel-note">Importers and exporters in India, USA, UAE, Netherlands, UK, Singapore, Bangladesh, Sri Lanka, Nepal, Saudi Arabia, Malaysia, Indonesia and Vietnam. China waitlist only. Matches are cross-border only.</p>
  </div>;
}
