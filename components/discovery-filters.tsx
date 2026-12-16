"use client";
import {useState} from "react";
import {TradePicker} from "./trade-picker";
import type {Filters} from "@/lib/discovery";
import {buyerCountries} from "@/lib/entry";
export function DiscoveryFilters({query,suppliers=false}:{query:Filters;suppliers?:boolean}){
 const [codes,C]=useState(query.hs?.split(",")??[]),[open,O]=useState(false);
 return <div className="filter-wrap"><button className="mobile-filter" onClick={()=>O(!open)}>Filter and sort</button>
 <form className={"filters "+(open?"expanded":"")}><button type="button" className="mobile-filter" onClick={()=>O(false)}>Close filters</button>
 {suppliers&&<input type="hidden" name="view" value="suppliers"/>}<input type="hidden" name="hs" value={codes.join(",")}/>
 <details><summary>Category, subcategory and HS</summary><TradePicker value={codes} onChange={C}/></details>
 <label>Country<select name="country" defaultValue={query.country}><option value="">All countries</option>{buyerCountries.map(c=><option key={c}>{c}</option>)}</select></label>
 <label>Min kg<input type="number" name="min" min="0" defaultValue={query.min}/></label><label>Max kg<input type="number" name="max" min="0" defaultValue={query.max}/></label>
 <label>Payment terms<select name="terms" defaultValue={query.terms}><option value="">All</option><option>TT</option><option>LC</option><option>DP</option><option>DA</option></select></label>
 <label>Sort<select name="sort" defaultValue={query.sort}><option value="match">Match score</option><option value="newest">Newest</option></select></label><button className="primary">Apply filters</button></form></div>;
}
