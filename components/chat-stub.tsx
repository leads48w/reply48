import { advance48Hours, sendBuyerReply } from "@/app/actions/leads";
import type { Unlock } from "@/lib/types";

export function ChatStub({ unlock, refundError }: { unlock: Unlock; refundError: boolean }) {
  return (
    <section className="rounded-2xl border border-[var(--line)] p-5">
      <h2 className="font-medium">Demo buyer chat</h2>
      <p className="mt-2" aria-live="polite">
        {unlock.reply_status === "replied"
          ? "Replied · Buyer desk confirmed quantity and payment terms."
          : unlock.reply_status === "refunded"
            ? "Refunded · One Stripe Billing credit returned."
            : unlock.refund_pending ? "Billing credit pending." : "Waiting for a reply."}
      </p>
      {refundError && <p role="alert">Stripe could not confirm the credit. Try again.</p>}
      {unlock.reply_status === "none" && (
        <div className="mt-4 flex flex-wrap gap-3">
          {!unlock.refund_pending && <form action={sendBuyerReply}>
            <input type="hidden" name="lead_id" value={unlock.lead_id} />
            <button className="rounded-full border px-4 py-2 text-sm">Buyer replies</button>
          </form>}
          <form action={advance48Hours}>
            <input type="hidden" name="lead_id" value={unlock.lead_id} />
            <button className="rounded-full border px-4 py-2 text-sm">
              {unlock.refund_pending ? "Retry credit return" : "Advance 48 hours"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
