import {launchCountries} from "./entry";
import type { Profile, VerificationCheck } from "./types";

// Fictional registry fixtures. Validation never contacts an external registry.
export const registryFixtures={
  "DEMO-BUY-01":{company:"Buyer Desk",role:"buyer",tax:"DEMO-TAX-01",trade:"DEMO-TRADE-01",active:true},
  "DEMO-SELL-01":{company:"Demo Export Desk",role:"seller",tax:"ABCDE0000A",trade:"ABCDE0000A",active:true},
  "DEMO-INACTIVE":{company:"Closed Desk",role:"buyer",tax:"DEMO-TAX-02",trade:"DEMO-TRADE-02",active:false},
};
export function checkBusiness(p:Profile,form:FormData) {
 const field=(name:string)=>String(form.get(name) ?? "").trim().slice(0,300);
 const list=(name:string)=>field(name).split(",").map(x=>x.trim()).filter(Boolean);
 const registry=registryFixtures[field("registry") as keyof typeof registryFixtures];
 const checks:VerificationCheck[]=[];
 const check=(name:string,pass:boolean,detail:string)=>checks.push({id:crypto.randomUUID(),profile_id:p.id,check_name:name,result:pass?"Pass":"Fail",detail:pass?"Passed":detail,created_at:new Date().toISOString()});
 const buyer=p.role==="buyer", tax=field(buyer?"tax":"pan").toUpperCase(),trade=field(buyer?"trade":"iec").toUpperCase();
 check("Active registry",Boolean(registry?.active && registry.role===p.role),"Use an active demo registry ID for this role.");
 check("Tax ID and registered name",Boolean(registry && registry.company.toLowerCase()===field("company").toLowerCase() && registry.tax===tax),"Enter the registered company name and tax ID shown in the demo fixture.");
 check("Trade ID",Boolean(registry && registry.trade===trade),"Use the trade ID registered to this business.");
 check("Country",launchCountries(p.role??"buyer").includes(field("country")),"Enter the business country.");
 if(buyer) {
   const email=field("business_email").toLowerCase();
   const freeMail=/^[^@\s]+@(?:gmail\.com|outlook\.com|hotmail\.com|yahoo\.com|freemail\.demo\.test)$/.test(email);
   if(freeMail) checks.push({id:crypto.randomUUID(),profile_id:p.id,check_name:"Business email",result:"Pending",detail:"Free-mail address. Manual review takes 24 to 48 hours.",created_at:new Date().toISOString()});
   else check("Business email",/^[\w.+-]+@(?:[a-z0-9-]+\.)*demo\.test$/i.test(email),"Enter a fictional business email ending in demo.test.");
   check("Website",/^https?:\/\/(?:[a-z0-9-]+\.)*demo\.test\/?$/i.test(field("website")),"Enter a fictional company website under demo.test.");
   check("Phone",/^\+00[\d -]{7,20}$/.test(field("phone")),"Use a fictional +00 phone number.");
 } else {
   check("PAN",/^[A-Z]{5}\d{4}[A-Z]$/.test(tax),"Enter a ten-character fictional PAN.");
   const gst=field("gstin").toUpperCase();
   check("GSTIN",/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(gst) && gst.slice(2,12)===tax,"Enter a GSTIN containing the same PAN.");
   check("Bank last four",/^\d{4}$/.test(field("bank_account")),"Enter exactly four fictional bank digits.");
   check("IFSC",/^[A-Z]{4}0[A-Z0-9]{6}$/.test(field("ifsc").toUpperCase()),"Enter an eleven-character fictional IFSC.");
   check("Catalog",list("catalog").length>0 && list("catalog").every(c=>/^\d{4,6}$/.test(c)),"Enter catalog HS codes separated by commas.");
   check("Destinations",list("countries").length>0,"Enter at least one shipping country.");
   check("Payment terms",list("terms").length>0 && list("terms").every(t=>["TT","LC"].includes(t.toUpperCase())),"Enter TT, LC or both.");
 }
 const passed=checks.every(c=>c.result==="Pass");
 const profile:Profile={...p,company_name:field("company"),country:field("country"),registry_id:registry ? field("registry"):null,tax_id:registry?.tax===tax ? tax:null,trade_id:registry?.trade===trade ? trade:null,
  welcome_approved_at:p.welcome_approved_at ?? (passed && !buyer ? new Date().toISOString() : null),verified_status:passed?"Verified":checks.some(c=>c.result==="Fail")?"Needs fix":"Manual Review",tier:passed?1:0,
  seller_hs_codes:buyer?p.seller_hs_codes:list("catalog"),ship_countries:buyer?p.ship_countries:list("countries"),accepted_terms:buyer?p.accepted_terms:list("terms").map(t=>t.toUpperCase())};
 return {profile,checks,passed};
}
