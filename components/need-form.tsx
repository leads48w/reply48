"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {TradePicker} from "./trade-picker";
import {buyerCountries,options,ports} from "@/lib/entry";
import {incoterms} from "@/lib/quote";
import {postNeed} from "@/app/actions/leads";
export function NeedForm({country:accountCountry,approved,demo=false}:{country:string;approved:boolean;demo?:boolean}){
 const [country,setCountry]=useState(demo&&!ports[accountCountry]?buyerCountries[0]:accountCountry);
 const [step,S]=useState(1),[codes,C]=useState<string[]>([]),[qty,Q]=useState(""),[unit,U]=useState("kg"),[port,P]=useState(ports[country]?.[0]??""),[term,T]=useState("TT"),[inc,I]=useState("FOB"),[allowed,A]=useState(true),[error,E]=useState(""),[saved,L]=useState(""),[busy,B]=useState(false);
 const sub=options.find(o=>o.hs===codes[0]);
 useEffect(()=>{try{const d=JSON.parse(localStorage.getItem("r48-need-draft")??"null");if(d){C(d.codes??[]);Q(d.qty??"");U(d.unit??"kg");T(d.term??"TT");I(d.inc??"FOB");if(d.port)P(d.port);if(d.country)setCountry(d.country)}}catch{}},[]);
 useEffect(()=>{try{localStorage.setItem("r48-need-draft",JSON.stringify({codes,qty,unit,term,inc,port,country}))}catch{}},[codes,qty,unit,term,inc,port,country]);
 if(saved)return <p role="status">Your need is live. <Link href={"/leads/"+saved}>View details</Link></p>;
 return <form className="wizard" onSubmit={async e=>{e.preventDefault();E("");if(step===1&&!sub){E("Pick a product category first. The HS code is the product code customs uses; pick a subcategory and we suggest codes, or open Help if you are unsure.");return}if(step===2&&(!allowed||!port)){E("Select a port and supplier country.");return}if(step<3){S(step+1);return}
 const f=new FormData();for(const [k,v] of Object.entries({product:sub?.name??"",hs_code:codes[0],quantity:qty,unit,country,port,payment_terms:term,incoterm:inc,supplier_country_allowed:"India"}))f.set(k,v);
 B(true);try{const r=await postNeed(f);if(r.error)E(r.error);else if(r.leadId){try{localStorage.removeItem("r48-need-draft")}catch{}L(r.leadId)}}catch{E("Please try again.")}finally{B(false)}}}>
 <p>Posting as a buyer in {country}</p>
 {demo&&step<3&&<label>Demo buyer country<select value={country} onChange={event=>{const choice=event.target.value;setCountry(choice);P(ports[choice][0])}}>{buyerCountries.map(c=><option key={c}>{c}</option>)}</select></label>}
 <h2>Step {step} of 3 · {["What","Terms","Review"][step-1]}</h2>
 {step===1&&<><p>HS code is the product code customs uses. Pick a category and subcategory; we suggest the codes.</p><TradePicker value={codes} onChange={C} single/><label>Quantity<input required type="number" min="0.001" step="any" value={qty} onChange={e=>Q(e.target.value)}/></label><label>Unit<select value={unit} onChange={e=>U(e.target.value)}><option>kg</option><option>ton</option></select></label></>}
 {step===2&&<><label>Destination port<select value={port} onChange={e=>P(e.target.value)}>{ports[country]?.map(p=><option key={p}>{p}</option>)}</select></label>
 <label>Incoterm<select value={inc} onChange={e=>I(e.target.value)}>{incoterms.map(i=><option key={i}>{i}</option>)}</select></label><label>Payment terms<select value={term} onChange={e=>T(e.target.value)}><option>TT</option><option>LC</option></select></label><p>TT means bank transfer. LC means letter of credit, a bank guarantee of payment.</p><label>Allowed suppliers<select multiple value={allowed?["India"]:[]} onChange={e=>A(e.target.selectedOptions.length>0)}><option>India</option></select></label></>}
 {step===3&&<><p>{sub?.name} · HS {codes[0]} · {qty} {unit}</p><p>{country} · {port} · {inc} · {term} · Suppliers from India</p><p>Check your quantity, destination and payment terms so sellers can quote accurately.</p></>}
 {error&&<p role="alert">{error}</p>}{step>1&&<button type="button" onClick={()=>S(step-1)}>Back</button>} {step===3&&!approved?<p>Verify your business to publish this need for free. <Link href="/verify">Verify now</Link></p>:<button className="primary" disabled={busy}>{step===3?"Publish free":"Continue"}</button>}</form>;
}
