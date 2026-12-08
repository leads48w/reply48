"use client";
import {useActionState} from "react";
import {joinWaitlist} from "@/app/actions/waitlist";

export function BetaWaitlist(){
 const [result,action,pending]=useActionState(joinWaitlist,"");
 return <section className="mt-12 border-t pt-8" id="beta"><h2 className="font-serif text-3xl">Register interest</h2>
 <p className="my-3">Invitations follow queue order within each role so sellers have buyer needs to match. For this prototype, use fictional details only.</p>
 <form action={action} className="grid max-w-2xl gap-4 sm:grid-cols-2"><label>Role<select required name="role" className="block border rounded p-2"><option value="">Choose a role</option><option value="buyer">Buyer</option><option value="seller">Seller</option></select></label>
 {([["email","Work email","desk@demo.test"],["company","Company",""],["country","Country",""],["products","Category or HS codes",""],["volume","Monthly volume","e.g. 4 tons"]] as const).map(([name,label,hint])=><label key={name}>{label}<input className="block w-full rounded border p-2" required type={name==="email"?"email":"text"} name={name} maxLength={160} placeholder={hint}/></label>)}
 <button disabled={pending} className="rounded-full bg-[var(--ink)] px-5 py-2 text-white">{pending?"Submitting…":"Join waitlist"}</button></form>
 <p role="status" className="mt-3">{result}</p></section>;
}
