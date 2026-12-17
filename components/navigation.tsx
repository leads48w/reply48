"use client";
import Link from "next/link";
import {useState,useEffect} from "react";
import {Brand} from "./brand";
import {signOut} from "@/app/actions/auth";
export function Navigation({role,tier,balance,company}:{role:string|null;tier:number;balance:string;company:string}){
 const [small,S]=useState(false);
 useEffect(()=>{const f=()=>S(window.scrollY>35);f();window.addEventListener("scroll",f,{passive:true});return()=>window.removeEventListener("scroll",f)},[]);
 const links=[["Find Buyers","/needs"],["Find Sellers","/needs?view=suppliers"],["Categories","/#categories"],["Pricing","/#pricing"]];
 return <><header className={"topbar "+(small?"compact":"")}><div><Link href="/" aria-label="Reply48 home"><Brand/></Link><nav aria-label="Main">{links.map(([s,h])=>h.startsWith("/#")?<a key={s} href={h}>{s}</a>:<Link key={s} href={h}>{s}</Link>)}</nav>
 <div className="account-nav">{role==="seller"&&<Link className="wallet-chip" href="/wallet">{balance} credits</Link>}{company?<><span className="tier-chip">Tier {tier}</span><details><summary aria-label="Account menu" className="avatar">{company.slice(0,1).toUpperCase()}</summary><div className="account-menu"><strong>{company}</strong><span>{role??"Choose a role"}</span>{[["Dashboard","/seller/dashboard"],["Profile","/profile"],["My leads","/my-leads"],["Verify","/verify"],...(role==="buyer"?[["Post a Need","/buyer/post"]]:[])].map(([s,h])=><Link key={s} href={h}>{s}</Link>)}<form action={signOut}><button>Sign out</button></form></div></details></>:<Link className="primary" href="/login">Sign up / Login</Link>}</div></div></header>
 <nav className="bottom-nav" aria-label="Mobile navigation">{[["Home","/"],["Buyers","/needs"],["Sellers","/needs?view=suppliers"],["Wallet","/wallet"],["Profile","/profile"]].map(([s,h])=><Link key={s} href={h}>{s}</Link>)}</nav></>;
}
