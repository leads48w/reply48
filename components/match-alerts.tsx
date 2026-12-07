"use client";
import Link from "next/link";
import {useState} from "react";

export function MatchAlerts({seller, leads}:{seller:string; leads:{id:string;product:string}[]}) {
  const key="reply48.match-alerts."+seller;
  const [hidden,setHidden]=useState<string[]>([]);
  const [ready,setReady]=useState(false);
  function load(element: HTMLElement|null) {
    if (!element || ready) return;
    try { const ids:unknown=JSON.parse(localStorage.getItem(key) || "[]");if(Array.isArray(ids))setHidden(ids); } catch {}
    setReady(true);
  }
  const unread=leads.filter(l=>!hidden.includes(l.id));
  function dismiss() {
    const ids=[...new Set([...hidden,...unread.map(l=>l.id)])].slice(-500);
    try { localStorage.setItem(key,JSON.stringify(ids)); } catch {}
    setHidden(ids);
  }
  return <section ref={load} aria-label="Strong match alerts" className="my-5">
    {ready && unread.length>0 && <details className="rounded-xl border p-4"><summary>New strong matches ({unread.length})</summary>
      <ul className="my-2">{unread.map(l=><li key={l.id}><Link className="underline" href={`/leads/${l.id}`}>{l.product}</Link></li>)}</ul>
      <button className="underline" onClick={dismiss}>Mark as read</button></details>}
  </section>;
}
