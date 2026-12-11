"use server";
import {getSessionProfile,setSession} from "@/lib/auth";
import {upsertProfile} from "@/lib/store";
import {businessTypes,buyerCountries,launchCountries,validHs} from "@/lib/entry";

export async function completeEntry(form:FormData){
 const profile=await getSessionProfile();
 if(!profile && form.get("trial")!=="yes")return {error:"Your session expired. Sign in again."};
 if(profile?.role)return {error:"This account already has a role."};
 const field=(k:string)=>String(form.get(k)??"").trim().slice(0,120);
 const role=field("role"),country=field("country"),business=field("business");
 if((role!=="seller"&&role!=="buyer")||!launchCountries(role).includes(country)||(business&&!businessTypes(role).includes(business)))
   return {error:"Choose your role and country."};
 const codes=[...new Set(form.getAll("codes").map(String))];
 if(!codes.every(validHs))return {error:"Choose a listed HS code."};
 try{
   const id=profile?.id??crypto.randomUUID();
   await upsertProfile({...profile,id,email:profile?.email??("trial-"+id+"@session.invalid"),
    verified_status:"Unverified",tier:0,role,country,company_name:field("company")||(role==="buyer"?"Buyer Desk":"Demo Export Desk"),
    experience_level:role==="seller"?(field("level")==="trader"?"trader":"newbie"):undefined,onboarding_pending:false,
    entry_details:{name:"",city:"",phone:"",business},seller_hs_codes:codes,
    ship_countries:role==="seller"?buyerCountries:[],accepted_terms:role==="seller"?["TT","LC"]:[]});
   if(!profile)await setSession(id);
   return {ok:true};
 }catch{return {error:"Your details could not be saved. Please try again."}}
}
