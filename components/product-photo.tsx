"use client";
import {useState} from "react";
import {category} from "@/lib/catalog";
export function ProductPhoto({hs}:{hs:string}){
 const c=category(hs),[failed,setFailed]=useState("");
 return <div className="product-photo">{c && failed!==c.url ?
 // The supplied remote images use the browser's native error fallback.
 // eslint-disable-next-line @next/next/no-img-element
 <img loading="lazy" alt={c.name} src={c.url} onError={()=>setFailed(c.url)}/> : <span>{c?.name??"Trade goods"}</span>}{c && failed!==c.url && <small>{c.name}</small>}</div>;
}
