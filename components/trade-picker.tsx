"use client";
import {useState} from "react";
import {catalog} from "@/lib/catalog";
import {options} from "@/lib/entry";

export function TradePicker({value,onChange,single=false}:{value:string[];onChange:(v:string[])=>void;single?:boolean}){
 const [categories,setCategories]=useState<string[]>([...new Set(options.filter(o=>value.includes(o.hs)).map(o=>o.category))]);
 const [subs,setSubs]=useState<string[]>(value);
 function toggle(list:string[],id:string){return list.includes(id)?list.filter(x=>x!==id):single?[id]:[...list,id]}
 return <div className="trade-picker"><fieldset><legend>Categories</legend>{catalog.map(c=><button type="button" key={c.hs} aria-pressed={categories.includes(c.hs)} onClick={()=>{
 const next=toggle(categories,c.hs);setCategories(next);const allowed=options.filter(o=>next.includes(o.category)).map(o=>o.hs);
 setSubs(subs.filter(h=>allowed.includes(h)));onChange(value.filter(h=>allowed.includes(h)));
 }}>{c.name}</button>)}</fieldset>
 {categories.length>0&&<fieldset><legend>Subcategories</legend>{options.filter(o=>categories.includes(o.category)).map(o=><button type="button" key={o.hs} aria-pressed={subs.includes(o.hs)} onClick={()=>{const next=toggle(subs,o.hs);setSubs(next);onChange(value.filter(h=>next.includes(h)))}}>{o.name}</button>)}</fieldset>}
 {subs.length>0&&<fieldset><legend>HS codes</legend>{options.filter(o=>subs.includes(o.hs)).map(o=><button type="button" key={o.hs} aria-pressed={value.includes(o.hs)} onClick={()=>onChange(toggle(value,o.hs))}>{o.hs} · {o.name}</button>)}</fieldset>}
 <button type="button" onClick={()=>{setSubs([]);setCategories([]);onChange([])}}>Not sure yet, skip for now</button>{value.length>0&&<p className="funnel-note">{value.length} selected. You can change this in Profile.</p>}</div>;
}
