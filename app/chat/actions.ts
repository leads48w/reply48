"use server";
import {revalidatePath} from "next/cache";
import {confirmedUnlock} from "@/lib/types";
import {readQuote} from "@/lib/quote";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { postMessage,returnUnanswered } from "@/lib/thread";
import { takeAction } from "@/lib/rate-limit";

export async function sendMessage(form:FormData) {
  const p=await requireProfile(), id=String(form.get("thread")), body=String(form.get("body") ?? "").trim().slice(0,2000);
  if(body) {
    if (!await takeAction("chat-send", 60, p.id)) redirect(`/chat/${encodeURIComponent(id)}?error=rate`);
    try { await postMessage(id,p.id,body); }
    catch { redirect(`/chat/${encodeURIComponent(id)}?error=message`); }
  }
  redirect(`/chat/${encodeURIComponent(id)}`);
}
export async function advanceClock(form:FormData) {
  const p=await requireProfile(), id=String(form.get("thread"));
  const {unlocks}=await getStore();
  const u=unlocks.find(x=>x.id===id && x.seller_id===p.id && confirmedUnlock(x));
  if(u) {
    try { await returnUnanswered(u,true); } catch { redirect(`/chat/${id}?error=billing`); }
  }
  const path = "/chat/" + encodeURIComponent(id);
  revalidatePath(path);
  redirect(path + "?updated=1");
}

export async function sendQuote(form:FormData) {
 const p=await requireProfile(),id=String(form.get("thread")??""),quote=readQuote(form);
 if(!quote || p.role!=="seller") redirect(`/chat/${encodeURIComponent(id)}?error=quote`);
 try {await postMessage(id,p.id,"Supplier quote",quote);}
 catch {redirect(`/chat/${encodeURIComponent(id)}?error=quote`);}
 redirect(`/chat/${encodeURIComponent(id)}`);
}
