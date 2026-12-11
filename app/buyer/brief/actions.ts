"use server";
import {redirect} from "next/navigation";
import {requireProfile} from "@/lib/auth";
import {isApproved} from "@/lib/types";
import {getStore} from "@/lib/store";
import {database} from "@/lib/supabase/admin";
import {BRIEF_CENTS,paidBrief,createReport} from "@/lib/brief";
import {stripe,type CheckoutSession} from "@/lib/stripe";
import {buyerCountries} from "@/lib/entry";

export async function buyBrief(form:FormData){
 const buyer=await requireProfile();
 if(buyer.role!=="buyer"||!isApproved(buyer))redirect("/verify");
 const id=String(form.get("lead"));
 const {leads}=await getStore();
 const need=leads.find(l=>l.id===id&&l.buyer_profile_id===buyer.id&&buyerCountries.includes(l.country));
 if(!need)redirect("/my-leads");
 const path="/buyer/brief/"+encodeURIComponent(id);
 const origin=process.env.APP_URL;
 if(!database()||!origin||!process.env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_"))redirect(path+"?status=offline");
 let target=path;
 try{
   if(!await paidBrief(id,buyer.id)&&createReport(need,leads).suppliers.length){
     const session=await stripe<CheckoutSession>("checkout/sessions",{
       method:"POST",key:"brief-v1-"+id+"-"+Math.floor(Date.now()/86400000),
       fields:{
         mode:"payment","allowed_payment_method_types[0]":"card",billing_address_collection:"required",
         client_reference_id:buyer.id,"metadata[brief_lead]":id,"metadata[buyer_market]":need.country,
         "payment_intent_data[description]":"Reply48 digital supplier sourcing report for "+need.country,
         "line_items[0][quantity]":"1","line_items[0][price_data][currency]":"usd",
         "line_items[0][price_data][unit_amount]":String(BRIEF_CENTS),
         "line_items[0][price_data][product_data][name]":"Reply48 sourcing brief · "+need.product,
         success_url:new URL(path+"?status=waiting",origin).href,cancel_url:new URL(path,origin).href
       }
     });
     if(session.livemode||!session.url)throw Error();
     target=session.url;
   }
 }catch{target=path+"?status=offline"}
 redirect(target);
}
