import type {Lead} from "./types";
export const catalog=[
 ["Rice and grains","1006","1586201375761-83865001e31c"],["Spices","0910","1596040033229-a9821ebd058d"],["Edible oils","1513","1474979266404-7eaacbcd87c5"],
 ["Tea","0902","1564890369478-c89ca6d9cde9"],["Coffee","0901","1447933601403-0c6688de566e"],["Pulses and lentils","0713","1515543904379-3d757afe72e4"],
 ["Flour and milled products","1101","1509440159596-0249088772ff"],["Sugar and sweeteners","1701","1685967836908-7d3b4921a670"],["Dry fruits and nuts","0802","1596591606975-97ee5cef3a1e"],
 ["Packaged foods","2106","1542838132-92c53300491e"],["Textiles","5208","1558769132-cb1aea458c5e"],["Ayurveda and wellness","3304","1512069772995-ec65ed45afd6"],["Handicrafts","4420","1452860606245-08befc0ff44b"]
].map(([name,hs,id])=>({name,hs,url:`https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=80`}));
export const category=(code:string)=>catalog.find(c=>code.startsWith(c.hs));
export const countries=["USA","UAE","Netherlands","UK","Singapore","India"];
export function liveNeeds(leads:Lead[],now:number){
 return leads.filter(l=>!!l.buyer_profile_id && !l.supplier_profile_id && l.status==="Open" && (!l.expires_at || Date.parse(l.expires_at)>now) && (l.unlock_count??0)<3).sort((a,b)=>b.created_at.localeCompare(a.created_at));
}
export function marketName(input:string){
 const name=input.trim().toLowerCase();
 const aliases:Record<string,string>={"united states":"USA","united states of america":"USA","us":"USA","united kingdom":"UK","united arab emirates":"UAE","the netherlands":"Netherlands"};
 return aliases[name]??countries.find(c=>c.toLowerCase()===name)??input.trim();
}
export function inCountry(l:Lead,c:string){return c==="India"?l.supplier_country_allowed.split(",").some(v=>v.trim().toLowerCase()==="india"):marketName(l.country)===marketName(c);}
export const policies={
 verification:["Verification policy","Tier 0 can browse masked needs. Tier 1 requires business checks. This prototype uses fictional records. Failed checks appear on Verify for correction."],
 refund:["Refund policy","One credit unlocks a lead. If the buyer does not reply within 48 hours, one credit returns through Stripe Billing. Report an invalid contact with evidence within the same window. Confirmed cases qualify for one credit return per unlock."],
 privacy:["Privacy","Use fictional details only. Profiles, needs, chat messages and support requests are stored to run the prototype. AI help can send redacted question text to Google when configured. Contact support about your data."],
 terms:["Terms","Buyers post free. Sellers spend one credit per unlock. At most three sellers can unlock a need. Billing runs in Stripe test mode. Use demo accounts and fictional contacts."]
};
