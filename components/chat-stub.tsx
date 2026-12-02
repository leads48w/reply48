import { sendBuyerReply } from "@/app/actions/leads";
import type { ChatMessage } from "@/lib/types";

export function ChatStub({
  leadId,
  messages,
}: {
  leadId: string;
  messages: ChatMessage[];
}) {
  return (
    <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5">
      <h2 className="font-medium">Chat stub</h2>
      <div className="mt-3 min-h-24 space-y-2">
        {messages.length === 0 && (
          <p className="text-sm text-[var(--muted)]">No messages yet. Use the buyer reply control for the demo.</p>
        )}
        {messages.map((m) => (
          <p
            key={m.id}
            className={`rounded-xl px-3 py-2 text-sm ${
              m.sender === "buyer" ? "bg-[var(--accent-soft)]" : "bg-[var(--wash)]"
            }`}
          >
            <span className="mr-2 text-xs uppercase tracking-wide text-[var(--muted)]">
              {m.sender}
            </span>
            {m.body}
          </p>
        ))}
      </div>
      <form action={sendBuyerReply} className="mt-4">
        <input type="hidden" name="lead_id" value={leadId} />
        <button className="rounded-full border border-[var(--line)] px-4 py-2 text-sm">
          Simulate buyer reply
        </button>
      </form>
    </section>
  );
}
