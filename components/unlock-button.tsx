"use client";

import { useState } from "react";
import { unstable_rethrow } from "next/navigation";
import { PendingButton } from "./pending-button";
import { unlockLead } from "@/app/actions/leads";

export function UnlockButton({
  leadId,
  disabled,
}: {
  leadId: string;
  disabled: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  async function onSubmit(formData: FormData) {
    setError(null);
    try {
      const result = await unlockLead(formData);
      if (result?.error) setError(result.error);
    } catch (error) {
      unstable_rethrow(error);
      setError("Could not confirm the unlock. Refresh to check its status.");
    }
  }
  return (
    <form action={onSubmit} className="mt-6">
      <input type="hidden" name="lead_id" value={leadId} />
      <PendingButton label="Unlock for 1 credit" busyLabel="Unlocking…" disabled={disabled}
        className="rounded-full bg-[var(--ink)] px-5 py-2.5 text-[var(--paper)] disabled:opacity-60"/>
      {error && <p className="mt-3 text-sm text-red-800">{error}</p>}
    </form>
  );
}
