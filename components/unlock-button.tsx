"use client";

import { useState } from "react";
import { unlockLead } from "@/app/actions/leads";

export function UnlockButton({
  leadId,
  disabled,
}: {
  leadId: string;
  disabled: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    const result = await unlockLead(formData);
    if (result && "error" in result) {
      setPending(false);
      setError(result.error);
    }
  }

  return (
    <form action={onSubmit} className="mt-6">
      <input type="hidden" name="lead_id" value={leadId} />
      <button
        disabled={disabled || pending}
        className="rounded-full bg-[var(--ink)] px-5 py-2.5 text-[var(--paper)] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {pending ? "Unlocking…" : "Unlock for 1 credit"}
      </button>
      {error && <p className="mt-3 text-sm text-red-800">{error}</p>}
    </form>
  );
}
