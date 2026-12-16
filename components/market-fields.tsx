"use client";
import {useState} from "react";
import {buyerCountries,launchCountries} from "@/lib/entry";
import {countries} from "@/lib/catalog";
import {TradePicker} from "./trade-picker";
export function RoleCountry({role="buyer",country="",allMarkets=false}:{role?:string;country?:string;allMarkets?:boolean}){
 const [r,R]=useState(role);
 return <><label>Role<select name="role" value={r} onChange={e=>R(e.target.value)}><option value="buyer">Buyer</option><option value="seller">Seller</option></select></label>
 <label>Country<select key={r} name="country" defaultValue={allMarkets?(r==="seller"?"India":buyerCountries[0]):country}>{(allMarkets?countries:launchCountries(r)).map(c=><option key={c}>{c}</option>)}</select></label></>;
}
export function ShippingCountries({value=[],label="Shipping countries"}:{value?:string[];label?:string}){
 const [v,V]=useState(value.filter(c=>buyerCountries.includes(c)));
 return <label>{label}<select multiple required value={v} onChange={e=>V(Array.from(e.target.selectedOptions,o=>o.value))}>{buyerCountries.map(c=><option key={c}>{c}</option>)}</select><input type="hidden" name="countries" value={v.join(",")}/></label>
}
export function HsField({name,value=[]}:{name:string;value?:string[]}){
 const [v,V]=useState(value);return <><TradePicker value={v} onChange={V}/><input type="hidden" name={name} value={v.join(",")}/></>;
}
