"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { openWidgetTicket, readWidgetTickets, continueWidgetTicket } from "@/app/support/widget-actions";
import { articles } from "@/lib/help-articles";
import { redact, replies, topicOf } from "@/lib/help";
import { APP_NAME } from "@/lib/config";
import type { WidgetMessage } from "@/lib/support-widget-types";
import { QuickCallForm } from "./quick-call";
import { SupportIcon } from "./support-icons";
import { HelpArticle, HelpList, HelpResults, HelpSearch } from "./support-knowledge";
import { SupportConversation, type HelpThread } from "./support-conversation";

const tabs = [
  {id:"home",label:"Home",icon:"home"},
  {id:"conversation",label:"Conversation",icon:"chat"},
  {id:"knowledge",label:"Knowledge Base",icon:"book"},
] as const;
type Tab = typeof tabs[number]["id"];
type Session = {
  open:boolean; tab:Tab; activeId?:string; article?:string; threads:HelpThread[];
  clicks:Record<string,number>; votes:Record<string,"up"|"down">;
};
const initial: Session = {open:false,tab:"home",threads:[],clicks:{},votes:{}};
const timestamp = () => new Date().toISOString();

export function SupportWidget({account,role,tier,walletBand}: {account:string;role:string;tier:number;walletBand:string}) {
  const page = usePathname();
  const leadId = /^\/leads\/([^/]+)$/.exec(page)?.[1];
  const storage = "reply48-support:"+account;
  const dialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const [session,setSession] = useState(initial);
  const [restored,setRestored] = useState(false);
  const [search,setSearch] = useState("");
  const [call,setCall] = useState(false);
  const [busy,setBusy] = useState(false);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [showGreeting,setShowGreeting] = useState(false);

  useEffect(()=>{
    if (!restored || session.open || page !== "/" || !window.matchMedia("(max-width: 767px)").matches) return;
    let displayed = false;
    try { if (sessionStorage.getItem("reply48-support-greeted")) return; } catch {}
    const reveal = ()=>{
      if (displayed) return;
      displayed = true;
      try { sessionStorage.setItem("reply48-support-greeted","1"); } catch {}
      setShowGreeting(true);
    };
    const timer = setTimeout(reveal,20000);
    window.addEventListener("scroll",reveal,{once:true,passive:true});
    return ()=>{
      clearTimeout(timer);
      window.removeEventListener("scroll",reveal);
    };
  },[page,restored,session.open]);

  useEffect(()=>{
    if (!showGreeting) return;
    const dismissal = setTimeout(()=>setShowGreeting(false),8000);
    return ()=>clearTimeout(dismissal);
  },[showGreeting]);

  useEffect(()=>{
    const restore = window.requestAnimationFrame(()=>{
      try {
        const value = sessionStorage.getItem(storage);
        if (value) setSession({...initial,...JSON.parse(value)});
      } catch {}
      setRestored(true);
    });
    return ()=>window.cancelAnimationFrame(restore);
  },[storage]);

  useEffect(()=>{
    if (!restored) return;
    try { sessionStorage.setItem(storage,JSON.stringify(session)); } catch {}
  },[session,restored,storage]);

  useEffect(()=>{
    const panel = dialog.current;
    if (!panel) return;
    if (session.open && !panel.open) panel.showModal();
    else if (!session.open && panel.open) panel.close();
  },[session.open]);

  const ticketIds = session.threads.filter(thread=>thread.ticket).map(thread=>thread.id).join(",");
  useEffect(()=>{
    if (!ticketIds) return;
    let cancelled = false;
    async function refresh() {
      try {
        const tickets = await readWidgetTickets(ticketIds.split(","));
        if (!tickets || cancelled) return;
        setSession(previous=>({...previous,threads:previous.threads.map(thread=>{
          const ticket = tickets.find(item=>item.id===thread.id);
          if (!ticket) return thread;
          const visible = previous.open && previous.tab==="conversation" && previous.activeId===thread.id;
          return {...thread,ticket,read:visible?ticket.replies.map(reply=>reply.id):thread.read};
        })}));
      } catch {}
    }
    void refresh();
    const timer = setInterval(()=>{if(document.visibilityState==="visible")void refresh();},15000);
    window.addEventListener("focus",refresh);
    return ()=>{cancelled=true;clearInterval(timer);window.removeEventListener("focus",refresh);};
  },[ticketIds]);

  function navigate(tab:Tab, activeId = session.activeId) {
    setCall(false);
    setError("");
    setSession(previous=>({...previous, tab, activeId, threads:previous.threads.map(thread=>
      tab==="conversation" && thread.id===activeId
        ? {...thread,unread:false,read:thread.ticket?.replies.map(reply=>reply.id)??[]}
        : thread)}));
  }

  function open() {
    setShowGreeting(false);
    console.info("widget_open");
    setSession(previous=>({...previous,open:true,threads:previous.threads.map(thread=>
      previous.tab==="conversation" && thread.id===previous.activeId
        ? {...thread,unread:false,read:thread.ticket?.replies.map(reply=>reply.id)??[]}
        : thread)}));
  }
  function close() {
    setSession(previous=>({...previous,open:false}));
    setCall(false);
    launcher.current?.focus();
  }
  function start() {
    const id = crypto.randomUUID();
    const greeting:WidgetMessage = {role:"assistant",content:"Hi, I’m the Reply48 Assistant. Ask me about credits, verification, refunds or posting a need.",time:timestamp()};
    setCall(false);
    setError("");
    setSession(previous=>({...previous,tab:"conversation",activeId:id,threads:[{id,messages:[greeting],read:[]},...previous.threads].slice(0,20)}));
    console.info("chat_start");
  }

  function article(id:string) {
    setCall(false);
    setSearch("");
    setSession(previous=>({...previous,tab:"knowledge",article:id,clicks:{...previous.clicks,[id]:(previous.clicks[id]??0)+1}}));
    console.info("article_view",id);
  }

  function patch(id:string, update:(thread:HelpThread, current:Session)=>HelpThread) {
    setSession(previous=>({...previous,threads:previous.threads.map(thread=>thread.id===id?update(thread,previous):thread)}));
  }

  const active = session.threads.find(thread=>thread.id===session.activeId);
  async function send(raw:string) {
    if (!active || busy || saving) return;
    const message:WidgetMessage = {role:"user",content:redact(raw.trim()),time:timestamp()};
    if (!message.content) return;
    const id = active.id;
    setBusy(true);
    setError("");
    try {
      if (active.ticket) {
        if (!await continueWidgetTicket(id,message.content)) throw Error("Could not send");
        patch(id,thread=>({...thread,messages:[...thread.messages,message].slice(-41)}));
      } else {
        const history = [...active.messages,message].slice(-41);
        patch(id,thread=>({...thread,messages:history}));
        let answer = replies[topicOf(message.content)]+" You can also talk to a person in Support.";
        try {
          const response = await fetch("/api/chat",{
            method:"POST",signal:AbortSignal.timeout(18000),headers:{"Content-Type":"application/json"},
            body:JSON.stringify({messages:history.slice(-10),context:{page,role,tier,walletBand,leadId}}),
          });
          const data = await response.json();
          if (typeof data.answer==="string") answer=data.answer;
        } catch {}
        const reply:WidgetMessage = {role:"assistant",content:answer,time:timestamp()};
        patch(id,(thread,current)=>({...thread,messages:[...thread.messages,reply].slice(-41),
          unread:!current.open || current.tab!=="conversation" || current.activeId!==id}));
      }
    } catch {
      setError("Could not send your message. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handoff() {
    if (!active || busy || saving || active.ticket) return;
    setError("");
    setSaving(true);
    try {
      const result = await openWidgetTicket(active.id,{page,leadId},active.messages);
      if (result.error) setError(result.error);
      else if (result.id) {
        const id = result.id;
        patch(id,thread=>({...thread,ticket:{id,status:"Waiting",replies:[]}}));
        console.info("talk_to_person");
      }
    } catch {
      setError("Could not contact support. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const hasUnread = session.threads.some(thread=>thread.unread || thread.ticket?.replies.some(reply=>!thread.read.includes(reply.id)));
  const popular = [...articles].sort((a,b)=>(session.clicks[b[0]]??0)-(session.clicks[a[0]]??0)).slice(0,4);

  return <>
    {showGreeting && page==="/" && !session.open && <aside className="support-greeting" aria-label="Reply48 help invitation">
      <button type="button" onClick={open}>Questions about Reply48? Ask me</button>
      <button type="button" aria-label="Dismiss help invitation" onClick={()=>setShowGreeting(false)}><SupportIcon name="close" size={17}/></button>
    </aside>}
    <button ref={launcher} className="support-launcher" type="button" aria-label={hasUnread?"Open support, unread reply":"Open support"} aria-haspopup="dialog" onClick={open}>
      <SupportIcon name="chat" size={26}/>{hasUnread&&<span className="support-unread"/>}
    </button>
    <dialog ref={dialog} className="support-dialog" aria-label="Reply48 Support" onCancel={event=>{event.preventDefault();close();}} onClose={close}>
      <header className="support-header">
        <Image src="/reply48-mark.svg" width={34} height={34} alt=""/>
        <strong>{APP_NAME} Support</strong>
        <button className="support-icon-button" type="button" aria-label="Quick call for onboarding" onClick={()=>setCall(!call)}><SupportIcon name="phone"/></button>
        <button className="support-icon-button" type="button" aria-label="Close support" onClick={close}><SupportIcon name="close"/></button>
      </header>

      <div className={"support-body "+(!call&&session.tab==="conversation"?"support-thread-body":"")}>
        {call ? <><button className="support-inline" type="button" onClick={()=>setCall(false)}><SupportIcon name="back" size={16}/> Back to support</button>
          <QuickCallForm onRequest={()=>console.info("call_request")}/></> :
        session.tab==="home" ? <>
          <div className="support-welcome"><h2>Hi, how can we help?</h2><p>Replies within 24 hours on working days.</p></div>
          <HelpSearch value={search} onChange={setSearch}/>
          {search.trim() ? <HelpResults search={search} onOpen={article} onStart={start}/> : <>
            <div className="support-actions">
              <button type="button" onClick={()=>setCall(true)}><SupportIcon name="phone"/>Talk to the founder</button>
              <button type="button" onClick={()=>article("A2")}><SupportIcon name="clock"/>48-hour refund</button>
              <button type="button" onClick={()=>article(role==="buyer"?"A5":"A4")}><SupportIcon name="check"/>Verify my business</button>
              <button type="button" onClick={()=>article("A6")}><SupportIcon name="edit"/>Post a need</button>
            </div>
            <section className="support-group"><h3>Popular articles</h3><HelpList entries={popular} onOpen={article}/></section>
            <p className="support-market"><span/>Beta is live. Importers and exporters in India, USA, UAE, Netherlands, UK, Singapore, Bangladesh, Sri Lanka, Nepal, Saudi Arabia, Malaysia, Indonesia and Vietnam. China waitlist only.</p>
          </>}
        </> : session.tab==="conversation" ?
          <SupportConversation key={active?.id??"empty"} threads={session.threads} active={active} busy={busy||saving} error={error}
            onStart={start} onChoose={id=>navigate("conversation",id)} onSend={send} onHandoff={handoff}/> :
        session.article ? <HelpArticle id={session.article} vote={session.votes[session.article]} onOpen={article}
          onVote={vote=>setSession(previous=>({...previous,votes:{...previous.votes,[previous.article!]:vote}}))}
          onBack={()=>setSession(previous=>({...previous,article:undefined}))} onStart={start}/> :
          <><h2>Knowledge Base</h2><HelpSearch value={search} onChange={setSearch}/><HelpResults search={search} onOpen={article} onStart={start}/></>}
      </div>

      <nav className="support-tabs" aria-label="Support sections">
        {tabs.map(({id,icon,label})=><button type="button" key={id} aria-current={id===session.tab && !call?"page":undefined}
          onClick={()=>navigate(id)}><SupportIcon name={icon}/><span>{label}</span>
          {id==="conversation"&&hasUnread&&<span className="support-tab-dot"/>}
        </button>)}
      </nav>
    </dialog>
  </>;
}
