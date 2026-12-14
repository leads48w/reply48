"use client";
import Link from "next/link";
import {useRef} from "react";
export function DetailDoor({id,signed,supplier=false}:{id:string;signed:boolean;supplier?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null),next="/leads/"+encodeURIComponent(id),login="/login?next="+encodeURIComponent(next);
 if(signed)return <Link className="primary card-door" href={next}>View details</Link>;
 return <><button className="primary card-door" onClick={()=>dialog.current?.showModal()}>View details</button><dialog ref={dialog} className="entry-dialog">
 <button type="button" className="mb-3 min-h-11 rounded-lg border border-slate-400 bg-slate-100 px-4 font-semibold text-slate-900" onClick={()=>dialog.current?.close()} aria-label="Close">Close</button><h2>Create your free account to view this {supplier?"supplier":"buyer"}</h2>
 <Link onClick={()=>dialog.current?.close()} href={login+"&method=google"}>Sign up with Google</Link>
 <Link onClick={()=>dialog.current?.close()} href={login+"#email-code"}>Continue with email code</Link>
</dialog></>;
}
