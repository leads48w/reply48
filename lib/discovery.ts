import {inCountry} from "./catalog";
import type {Lead} from "./types";
export type Filters={country?:string;hs?:string;min?:string;max?:string;terms?:string;sort?:string;view?:string};
export function filterListings<T extends Lead>(rows:T[],query:Filters){
 const codes=query.hs?.split(",").filter(Boolean)??[];
 return rows.filter(l=>{
 const kg=l.quantity*(l.unit.startsWith("ton")?1000:1);
 return (!query.country||(l.supplier_profile_id?query.country===l.country:inCountry(l,query.country))) &&
 (!codes.length||codes.some(code=>l.hs_code.split(",").some(h=>h.trim().startsWith(code)))) &&
 (!query.terms||l.payment_terms.split(",").some(t=>t.trim()===query.terms))&&
 (!query.min||kg>=Number(query.min))&&(!query.max||kg<=Number(query.max));
 }).sort((a,b)=>query.sort==="newest"?b.created_at.localeCompare(a.created_at):0);
}
