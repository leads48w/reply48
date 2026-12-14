"use client";

import {useFormStatus} from "react-dom";

export function PendingButton({label, busyLabel, className, disabled = false}: {
  label: string; busyLabel: string; className: string; disabled?: boolean;
}) {
  const {pending} = useFormStatus();
  return <button type="submit" className={className} disabled={disabled || pending} aria-busy={pending}>
    {pending ? busyLabel : label}
  </button>;
}
