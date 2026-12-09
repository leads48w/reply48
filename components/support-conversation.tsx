import { useEffect, useRef, useState } from "react";
import type { WidgetMessage, WidgetTicket } from "@/lib/support-widget-types";
import { EmptyConversation, SupportIcon } from "./support-icons";

export type HelpThread = {
  id:string;
  messages:WidgetMessage[];
  ticket?:WidgetTicket;
  read:string[];
  unread?:boolean;
};

const chips = ["How do credits work?", "48-hour refund", "Verification help", "Post a need"];

export function SupportConversation({threads, active, busy, error, onStart, onChoose, onSend, onHandoff}: {
  threads:HelpThread[];active?:HelpThread;busy:boolean;error:string;
  onStart:()=>void;onChoose:(id:string)=>void;onSend:(text:string)=>void;onHandoff:()=>void;
}) {
  const [question,setQuestion] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const messageCount = active?.messages.length ?? 0;
  const replyCount = active?.ticket?.replies.length ?? 0;
  useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[messageCount,replyCount,busy]);

  if (!active) return <div className="support-empty">
    <EmptyConversation/>
    <h2>No ongoing conversation</h2>
    <button className="primary" type="button" onClick={onStart}>New conversation</button>
  </div>;

  const messages = [...active.messages, ...(active.ticket?.replies.map(reply=>({
    role:"support" as const,content:reply.content,time:reply.time,
  }))??[])].sort((left,right)=>left.time.localeCompare(right.time));
  return <div className="support-conversation">
    <div className="support-conversation-tools">
      {threads.length>1 ? <details><summary>Past threads</summary>
        {threads.map(thread=><button type="button" key={thread.id} aria-current={thread.id===active.id} onClick={event=>{
          event.currentTarget.closest("details")?.removeAttribute("open");
          onChoose(thread.id);
        }}><span>{thread.messages.find(message=>message.role==="user")?.content.slice(0,60) ?? "New conversation"}</span>
          <small>{thread.ticket?.status ?? (thread.messages.at(-1)?.role==="user"?"Waiting":"Answered")}</small>
        </button>)}
      </details> : <h2>Conversation</h2>}
      <button type="button" className="support-icon-button" aria-label="New conversation" onClick={onStart}><SupportIcon name="edit"/></button>
    </div>
    <div ref={log} role="log" aria-label="Conversation messages" className="support-log">
      {messages.map((message,index)=><div className={"support-message "+message.role} key={index}>
        <small>{message.role==="user"?"You":message.role==="support"?"Reply48 Support":"Reply48 Assistant"}</small>
        <p>{message.content}</p>
        <time dateTime={message.time}>{new Date(message.time).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})}</time>
      </div>)}
      {busy && <p className="support-typing" role="status">Typing…</p>}
    </div>
    {messageCount<=1 && <div className="support-chips">
      {chips.map(chip=><button type="button" key={chip} disabled={busy} onClick={()=>onSend(chip)}>{chip}</button>)}
    </div>}
    <div className="support-composer">
      {error && <p role="alert">{error}</p>}
      <form onSubmit={event=>{
        event.preventDefault();
        if (!question.trim() || busy) return;
        onSend(question);
        setQuestion("");
      }}>
        <input aria-label="Message" placeholder="Ask about Reply48" value={question} maxLength={1200} onChange={event=>setQuestion(event.target.value)}/>
        <button className="primary" disabled={busy||!question.trim()}>Send</button>
      </form>
      {active.ticket ? <p className="support-handoff" role="status">
        {active.ticket.status==="Answered"?"A person replied in this thread.":"A person will reply here within 24 hours"}
      </p> : <button type="button" className="support-human" disabled={busy} onClick={onHandoff}>Talk to a person</button>}
    </div>
  </div>;
}
