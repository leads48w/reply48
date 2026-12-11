"use client";
import Link from "next/link";
import {useRef} from "react";
export function DetailDoor({id,signed,supplier=false}:{id:string;signed:boolean;supplier?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null),next="/leads/"+encodeURIComponent(id),login="/login?next="+encodeURIComponent(next);
 if(signed)return <Link className="primary card-door" href={next}>View details</Link>;
 return <><button className="primary card-door" onClick={()=>dialog.current?.showModal()}>View details</button><dialog ref={dialog} className="entry-dialog">
 <button className="rounded-full border border-[var(--line)] px-3 py-1" onClick={()=>dialog.current?.close()} aria-label="Close">Close</button><h2>Create your free account to view this {supplier?"supplier":"buyer"}</h2>
 <Link className="primary google" href={login+"&trial=1"}>Try instantly without email</Link>
 <Link onClick={()=>dialog.current?.close()} href={login+"&method=google"}>Sign up with Google</Link>
 <Link onClick={()=>dialog.current?.close()} href={login+"#email-code"}>Continue with email code</Link>
 <Link onClick={()=>dialog.current?.close()} href={login+"#demo-desks"}>Demo desks for judges</Link></dialog></>;
}
