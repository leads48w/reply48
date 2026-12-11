"use client";
import { useState } from "react";
import { sendMessage } from "@/app/chat/actions";

export function AiQuoteDraft({ thread, leadId }: { thread: string; leadId: string }) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  return <div className="my-4 rounded-xl border p-4">
    <button type="button" disabled={busy} onClick={async () => {
      setBusy(true); setNote("");
      try {
        const r = await fetch("/api/ai/quote-draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lead_id: leadId }) });
        const d = await r.json();
        if (r.ok) { setDraft(d.draft); setNote(d.source === "gemini" ? "AI draft. Edit before sending." : "Template draft. Edit before sending."); }
        else setNote(d.error ?? "Draft unavailable.");
      } catch { setNote("Draft unavailable."); } finally { setBusy(false); }
    }}>{busy ? "Drafting…" : "AI draft my first message"}</button>
    {note && <p role="status">{note}</p>}
    {draft && <form action={sendMessage} className="mt-3">
      <input type="hidden" name="thread" value={thread} />
      <label>Message<textarea className="block border p-2" required maxLength={2000} name="body" value={draft} onChange={e => setDraft(e.target.value)} /></label>
      <button className="my-2 rounded border px-3 py-1">Send message</button>
    </form>}
  </div>;
}
