import {buyerCountries,validHs,launchCountries} from "./entry";
import type { Profile, VerificationCheck } from "./types";

// Only screen syntax. Operations confirms identity and registration.
const registryFormats:Record<string,RegExp>={
 India:/^[A-Z0-9-]{4,30}$/, USA:/^[A-Z0-9-]{3,30}$/,
 UK:/^(?:[A-Z]{2}|[0-9]{2})[0-9]{6}$/, Netherlands:/^[0-9]{8}$/,
 UAE:/^[A-Z0-9/-]{3,30}$/, Singapore:/^[A-Z0-9]{8,9}[A-Z]$/,
 Bangladesh:/^[A-Z0-9/-]{3,30}$/, "Sri Lanka":/^[A-Z0-9/-]{3,30}$/, Nepal:/^[A-Z0-9/-]{3,30}$/, "Saudi Arabia":/^[A-Z0-9/-]{3,30}$/, Malaysia:/^[A-Z0-9/-]{3,30}$/, Indonesia:/^[A-Z0-9/-]{3,30}$/, Vietnam:/^[A-Z0-9/-]{3,30}$/
};
const tradeFormats:Record<string,RegExp>={
 India:/^[A-Z0-9]{10}$/, UK:/^(GB|XI)[0-9]{12}$/, Netherlands:/^NL[A-Z0-9]{9,15}$/, UAE:/^[A-Z0-9/-]{4,30}$/, Bangladesh:/^[A-Z0-9/-]{3,30}$/, "Sri Lanka":/^[A-Z0-9/-]{3,30}$/, Nepal:/^[A-Z0-9/-]{3,30}$/, "Saudi Arabia":/^[A-Z0-9/-]{3,30}$/, Malaysia:/^[A-Z0-9/-]{3,30}$/, Indonesia:/^[A-Z0-9/-]{3,30}$/, Vietnam:/^[A-Z0-9/-]{3,30}$/
};
const TAX_FORMATS: Record<string, RegExp> = {
  USA: /^\d{2}-?\d{7}$/,
  UK: /^(GB)?\d{9}(\d{3})?$/,
  Netherlands: /^NL\d{9}B\d{2}$/,
  Singapore: /^[A-Z0-9]{9,10}$/,
  UAE: /^\d{15}$/,
  India: /^[A-Z]{5}\d{4}[A-Z]$/,
  Bangladesh: /^[A-Z0-9/-]{3,30}$/, "Sri Lanka": /^[A-Z0-9/-]{3,30}$/, Nepal: /^[A-Z0-9/-]{3,30}$/, "Saudi Arabia": /^[A-Z0-9/-]{3,30}$/, Malaysia: /^[A-Z0-9/-]{3,30}$/, Indonesia: /^[A-Z0-9/-]{3,30}$/, Vietnam: /^[A-Z0-9/-]{3,30}$/,
};

export function checkBusiness(p:Profile,form:FormData) {
 const field=(name:string)=>String(form.get(name) ?? "").trim().slice(0,300);
 const list=(name:string)=>field(name).split(",").map(x=>x.trim()).filter(Boolean);
 const country=field("country");
 if(!p.role||!launchCountries(p.role).includes(country))throw new Error("Unsupported business country");
 const standalone=country==="USA"||country==="Singapore";
 const india=country==="India",buyer=p.role==="buyer", tax=field(india?"pan":"tax").toUpperCase().replace(/\s/g,""),trade=standalone?"":field(india?"iec":"trade").toUpperCase().replace(/\s/g,"");
 const checks:VerificationCheck[]=[];
 const check=(name:string,result:"Pass"|"Fail"|"Pending",detail:string)=>checks.push({id:crypto.randomUUID(),profile_id:p.id,check_name:name,result,detail,created_at:new Date().toISOString()});
 const taxFmt = TAX_FORMATS[country];
 const taxOk = Boolean(taxFmt?.test(tax));
 check("Registered name",field("company")?"Pass":"Fail","Enter a registered business name.");
 check("Active registry", registryFormats[country].test(field("registry").toUpperCase())?"Pending":"Fail","Check the registration number format. Operations confirms the registry record.");
 check("Tax ID and registered name", !tax && country==="Singapore"?"Pending":taxOk?"Pending":"Fail", !tax && country==="Singapore"?"Review GST applicability.":taxOk?"Ops matches the tax ID to the registered name.":"Enter the tax ID in the format your country issues.");
 check("Trade ID", standalone||tradeFormats[country].test(trade)?"Pending":"Fail",standalone?"Operations reviews trading authority with the registration.":"Check the trade code format. Operations confirms ownership.");
 check("Country","Pass","Selected launch market.");
 const bankName=field("bank_name");
 check("Bank name match", bankName && bankName.toLowerCase()===field("company").toLowerCase()?"Pending":"Fail","Bank account name must match the registered business. Ops verifies ownership.");
 check("Operator authority",field("authority")==="on"?"Pending":"Fail","Confirm authority to represent the business.");
 if(buyer) {
   const email=field("business_email").toLowerCase();
   const freeMail=/^[^@\s]+@(?:gmail\.com|outlook\.com|hotmail\.com|yahoo\.com|freemail\.demo\.test)$/.test(email);
   const emailOk=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
   check("Business email", !emailOk?"Fail":freeMail?"Pending":"Pass", freeMail?"Free-mail address. Manual review takes 24 to 48 hours.":"Enter a working business email.");
   check("Website", /^https?:\/\/[^\s]+\.[^\s]+$/.test(field("website"))?"Pass":"Fail","Enter your company website.");
   check("Phone", /^\+?[\d -]{7,20}$/.test(field("phone"))?"Pass":"Fail","Enter a reachable phone or WhatsApp number.");
   if(field("first_time")==="yes") {
     check("First-time buyer", field("reference").length>=3?"Pending":"Fail", "First-time importers add one reference (bank, supplier, or freight forwarder) and take a 15-minute ops call. First need is capped at a trial quantity agreed on the call.");
   }
 }
 if(india) {
   check("Data consent",field("consent")==="on"?"Pass":"Fail","Consent is required for verification.");
   check("IEC",/^[A-Z0-9]{10}$/.test(trade)?"Pass":"Fail","Enter the ten-character IEC.");
   const gst=field("gstin").toUpperCase().replace(/\s/g,"");
   check("PAN",/^[A-Z]{5}\d{4}[A-Z]$/.test(tax)?"Pass":"Fail","Enter a ten-character PAN.");
   check("GSTIN",/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(gst) && gst.slice(2,12)===tax?"Pass":"Fail","Enter a GSTIN containing the same PAN.");

   check("Bank last four",/^\d{4}$/.test(field("bank_account"))?"Pass":"Fail","Enter the last four digits of the business bank account.");
   check("IFSC",/^[A-Z]{4}0[A-Z0-9]{6}$/.test(field("ifsc").toUpperCase())?"Pass":"Fail","Enter an eleven-character IFSC.");
 }
 if(!buyer){
   check("Catalog",list("catalog").length>0 && list("catalog").every(validHs)?"Pass":"Fail","Enter catalog HS codes separated by commas.");
   check("Destinations",list("countries").length>0 && list("countries").every(c=>buyerCountries.includes(c))?"Pass":"Fail","Enter at least one shipping country.");
   check("Payment terms",list("terms").length>0 && list("terms").every(t=>["TT","LC","DP","DA"].includes(t.toUpperCase()))?"Pass":"Fail","Choose TT, LC, DP or DA.");
 }
 const failed=checks.some(c=>c.result==="Fail");
 const profile:Profile={...p,country,entry_details:{name:"",city:"",phone:"",business:"",...p.entry_details,bankName,reference:field("reference")},company_name:field("company"),registry_id:field("registry")||null,tax_id:tax||null,trade_id:trade||null,
  verified_status:failed?"Needs fix":"Manual Review",tier:0,
  seller_hs_codes:buyer?p.seller_hs_codes:list("catalog"),ship_countries:buyer?p.ship_countries:list("countries"),accepted_terms:buyer?p.accepted_terms:list("terms").map(t=>t.toUpperCase())};
 return {profile,checks,passed:false};
}
