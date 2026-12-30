"use client";
import {RoleCountry} from "./market-fields";
import {useActionState} from "react";
import {joinWaitlist} from "@/app/actions/waitlist";

export function BetaWaitlist(){
 const [result,action,pending]=useActionState(joinWaitlist,"");
 return <section className="mt-12 border-t pt-8" id="beta"><h2 className="font-serif text-3xl">Register interest</h2>
 <p className="my-3">Beta founding cohort. Use your real business details. Invitations follow queue order within each role so sellers have buyer needs to match.</p>
 <form action={action} className="grid max-w-2xl gap-4 sm:grid-cols-2"><RoleCountry allMarkets/>
 {([["email","Work email","you@company.com"],["company","Company",""],["products","Category or HS codes",""],["volume","Monthly volume","e.g. 4 tons"]] as const).map(([name,label,hint])=><label key={name}>{label}<input className="block w-full rounded border p-2" required type={name==="email"?"email":"text"} name={name} maxLength={160} placeholder={hint}/></label>)}
 <button disabled={pending} className="rounded-full bg-[var(--ink)] px-5 py-2 text-white">{pending?"Submitting…":"Join waitlist"}</button></form>
 <p role="status" className="mt-3">{result}</p></section>;
}
