import { getStore,mutate } from "./store";
import { grantCredits,CREDIT_PRICE } from "./stripe";
import type { Profile,SupportTicket } from "./types";
export async function fileDemoTicket(profile:Profile,topic:string,body:string,lead:string) {
 return mutate(store=>{
  const unlock=store.unlocks.find(u=>u.lead_id===lead && u.seller_id===profile.id && u.stripe_meter_event_id);
  if(topic==="Invalid contact"){
   if(!unlock || Date.now()-Date.parse(unlock.unlocked_at)>48*3600000) return "window";
   if(store.support_tickets.some(t=>t.topic===topic && t.unlock_id===unlock.id)) return "duplicate";
  }
  store.support_tickets.push({id:crypto.randomUUID(),profile_id:profile.id,tier:String(profile.tier),topic,body,lead_id:lead||null,unlock_id:unlock?.id,transaction_id:unlock?.stripe_meter_event_id ?? profile.stripe_customer_id,status:"Open",created_at:new Date().toISOString()});
  return "";
 });
}
export async function reviewDemoTicket(id:string,confirm:boolean,message:string){
 const store=await getStore(),ticket=store.support_tickets.find(t=>t.id===id);
 if(!ticket || ticket.status==="Resolved") return;
 if(confirm){
  const unlock=store.unlocks.find(u=>u.id===ticket.unlock_id && u.stripe_meter_event_id);
  const seller=store.profiles.find(p=>p.id===unlock?.seller_id);
  if(ticket.topic!=="Invalid contact" || !seller?.stripe_customer_id || !unlock) throw new Error("Unknown billing transaction");
  await mutate(s=>{
    const lead=s.leads.find(l=>l.id===ticket.lead_id);
    if(lead){lead.status="Closed";const buyer=s.profiles.find(p=>p.id===lead.buyer_profile_id);if(buyer){buyer.verified_status="Needs fix";buyer.tier=0;}}
    const t=s.support_tickets.find(t=>t.id===id)!;t.status="In review";
  });
  const grant=await grantCredits(seller.stripe_customer_id,`refund-${unlock.id}`,CREDIT_PRICE);
  await mutate(s=>Object.assign(s.unlocks.find(u=>u.id===unlock.id)!,{state:"Refunded invalid",reply_status:"refunded",refund_grant_id:grant,refunded_at:new Date().toISOString()}));
 }
 await mutate(s=>{const t=s.support_tickets.find(t=>t.id===id) as SupportTicket;t.status="Resolved";t.ops_replied_at=new Date().toISOString();t.ops_reply=confirm?"Invalid contact confirmed. One credit returned.":message;});
}
