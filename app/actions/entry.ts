"use server";
import {requireProfile} from "@/lib/auth";
import {upsertProfile} from "@/lib/store";
import {businessTypes,buyerCountries,launchCountries,validHs} from "@/lib/entry";
export async function completeEntry(form:FormData){
 const profile=await requireProfile();
 if(profile.role)return {error:"This account already has a role."};
 const field=(k:string)=>String(form.get(k)??"").trim().slice(0,120);
 const role=field("role"),level=field("level"),country=field("country"),business=field("business");
 if((role!=="seller"&&role!=="buyer")||!launchCountries(role).includes(country)||!businessTypes(role).includes(business)||
 (level!=="newbie"&&level!=="trader")||!field("name")||!field("company"))return {error:"Check your name, company, country and role."};
 if(field("phone")&&!/^\+00[\d -]{3,24}$/.test(field("phone")))return {error:"Use a fictional +00 number or leave phone blank."};
 const codes=form.getAll("codes").map(String);
 if(!codes.every(validHs))return {error:"Choose a listed HS code."};
 try{await upsertProfile({...profile,role,country,company_name:field("company"),experience_level:level,onboarding_pending:false,
 entry_details:{name:field("name"),city:field("city"),phone:field("phone"),business},seller_hs_codes:codes,
 ship_countries:role==="seller"?buyerCountries:[],accepted_terms:role==="seller"?["TT","LC"]:[]});return {ok:true};}
 catch{return {error:"Your details could not be saved. Please try again."}}
}
