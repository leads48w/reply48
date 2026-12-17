"use client";
import {useState} from "react";
import Link from "next/link";
import {markets,sample} from "@/lib/markets";
import {launchCountries} from "@/lib/entry";

export function DocumentFields({initial,buyer,sandbox}:{initial:string;buyer:boolean;sandbox:boolean}){
 const [country,setCountry]=useState(initial);
 const m=markets[country],demo=sample(country);
 const india=country==="India";

 const fields=[
   ["company","Registered name",demo.company],
   ["registry",m.registry,demo.registry],
   ["bank_name","Business bank account name",demo.company],
   ...(india?[
     ["pan","PAN",demo.tax],["gstin","GSTIN","00ABCDE0000A0Z0"],["iec","IEC",demo.trade],
     ["bank_account","Bank last four","0000"],["ifsc","IFSC","DEMO0000000"]
   ]:[["tax",m.tax,demo.tax],...(["USA","Singapore"].includes(country)?[]:[["trade",m.trade,demo.trade]])]),
   ...(buyer?[
     ["business_email","Business email","company@demo.test"],["website","Company website","https://buyer.demo.test"],["phone","Phone","+00 111 000 0000"]
   ]:[])
 ];
 return <>
   <label>Business country<select name="country" value={country} onChange={e=>setCountry(e.target.value)}>
     {launchCountries("seller").map(c=><option key={c}>{c}</option>)}
   </select></label>
   <fieldset key={country}><legend className="font-semibold">{country} · {buyer?"Importer":"Exporter"} documents</legend>
     {fields.map(([name,label,value])=><label key={name}>{label}<input name={name} defaultValue={sandbox?value:""} required={name!=="tax"||country!=="Singapore"} autoComplete="off"/></label>)}
     {india&&<label><input name="consent" type="checkbox" required/> I consent to processing these details for business verification. <Link href="/policy/privacy" target="_blank" className="underline">Privacy policy</Link></label>}
   </fieldset>
 </>;
}
