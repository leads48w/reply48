import {database} from "./supabase/admin";
import {getStore} from "./store";
import type {CheckoutSession} from "./stripe";
import type {Lead} from "./types";
import {buyerCountries} from "./entry";

export const BRIEF_CENTS=1900;
export function createReport(need:Lead, listings:Lead[]){
 const requested=need.quantity+" "+need.unit+" of "+need.product+" (HS "+need.hs_code+")";
 const suppliers=listings.filter(s=>s.supplier_profile_id && s.status==="Open" && s.country!==need.country && need.supplier_country_allowed.split(",").some(c=>c.trim()===s.country) &&
   s.hs_code.split(/,\s*/).includes(need.hs_code) && s.port.split(/,\s*/).includes(need.country) &&
   s.payment_terms.split(/,\s*/).includes(need.payment_terms))
   .sort((a,b)=>a.id.localeCompare(b.id)).slice(0,3)
   .map(s=>({company:s.buyer_company,terms:s.payment_terms,codes:s.hs_code}));
 const rfq="Please quote "+requested+" for "+need.port+", "+need.country+". Terms requested: "+
   (need.incoterm||"Incoterm to agree")+", "+need.payment_terms+
   ". Include your price per "+need.unit+", quote currency, minimum order, packing, sample cost, dispatch date and available certificates. Please list freight separately.";
 return {suppliers,rfq};
}
export async function paidBrief(lead:string,buyer:string){
 const db=database();
 if(!db)return null;
 const result=await db.from("sourcing_briefs").select("report").eq("lead_id",lead).eq("buyer_id",buyer).maybeSingle();
 if(result.error)throw result.error;
 return result.data?.report as ReturnType<typeof createReport>|undefined;
}
export async function deliverBrief(session:CheckoutSession){
 const id=session.metadata?.brief_lead;
 const buyer=session.client_reference_id;
 if(!id || !buyer || session.livemode!==false || session.payment_status!=="paid" ||
    session.currency!=="usd" || session.amount_total!==BRIEF_CENTS || !session.id.startsWith("cs_test_"))throw Error("Invalid brief payment");
 if(await paidBrief(id,buyer))return;
 const db=database();
 const {leads}=await getStore();
 const need=leads.find(l=>l.id===id && l.buyer_profile_id===buyer && buyerCountries.includes(l.country));
 if(!db||!need)throw Error("Unknown sourcing request");
 const result=await db.from("sourcing_briefs").upsert({buyer_id:buyer,session_id:session.id,lead_id:id,report:createReport(need,leads)},{onConflict:"lead_id",ignoreDuplicates:true});
 if(result.error)throw result.error;
}
