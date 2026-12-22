"use server";
import {getSessionProfile} from "@/lib/auth";
import {upsertProfile} from "@/lib/store";
import {businessTypes,buyerCountries,launchCountries,validHs} from "@/lib/entry";

export async function completeEntry(form:FormData){
 const profile=await getSessionProfile();
 if(!profile)return {error:"Your session expired. Sign in again."};
 if(profile?.role)return {error:"This account already has a role."};
 const field=(k:string)=>String(form.get(k)??"").trim().slice(0,120);
 const role=field("role"),country=field("country"),business=field("business");
 if((role!=="seller"&&role!=="buyer")||!launchCountries(role).includes(country)||(business&&!businessTypes(role).includes(business)))
   return {error:"Choose your role and country."};
 const markets=buyerCountries.filter(c=>form.getAll("markets").includes(c));
 if(!markets.length)return {error:"Select at least one trading country."};
 const terms=field("terms").toUpperCase().split(",").map(t=>t.trim()).filter(Boolean);
 if(role==="seller"&&(!terms.length||terms.some(t=>!["TT","LC","DP","DA"].includes(t))))return {error:"Choose TT, LC, DP or DA, separated by commas."};
 const codes=[...new Set(form.getAll("codes").map(String))];
 if(!codes.every(validHs))return {error:"Choose a listed HS code."};
 try{
   const id=profile?.id??crypto.randomUUID();
   await upsertProfile({...profile,id,email:profile.email,
    verified_status:"Unverified",tier:0,role,country,company_name:field("company")||(role==="buyer"?"Importer desk":"Exporter desk"),
    experience_level:role==="seller"?(field("level")==="trader"?"trader":"newbie"):undefined,onboarding_pending:false,
    entry_details:{name:field("name"),city:"",phone:"",business,suppliers:role==="buyer"?markets:undefined},seller_hs_codes:codes,
    ship_countries:role==="seller"?markets:[],accepted_terms:role==="seller"?terms:[],monthly_volume:field("volume")});

   return {ok:true};
 }catch{return {error:"Your details could not be saved. Please try again."}}
}
