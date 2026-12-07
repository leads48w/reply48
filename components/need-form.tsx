"use client";

import { useState } from "react";
import { postNeed } from "@/app/actions/leads";
import type { NeedCheck } from "@/lib/validate-need";

export function NeedForm() {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<NeedCheck | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    const res = await postNeed(formData);
    setPending(false);
    if ("error" in res && res.error) {
      setError(res.error);
      if (res.check) setResult(res.check);
      return;
    }
    if ("check" in res && res.check) setResult(res.check);
  }

  return (
    <form action={onSubmit} className="grid gap-4 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6">
      <Field name="product" label="Product" defaultValue="Coconut oil" />
      <Field name="hs_code" label="HS code" defaultValue="151311" />
      <div className="grid grid-cols-2 gap-3">
        <Field name="quantity" label="Quantity" defaultValue="1" type="number" />
        <Field name="unit" label="Unit" defaultValue="ton" />
      </div>
      <Field name="country" label="Country" defaultValue="Australia" />
      <p className="text-sm text-[var(--muted)]">Enter delivery terms such as FOB with the port.</p>
      <Field name="port" label="Port" defaultValue="Port AUS-01" />
      <label className="text-sm">
        Payment terms
        <select
          name="payment_terms"
          defaultValue="TT"
          className="mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2"
        >
          <option value="TT">TT</option>
          <option value="LC">LC</option>
        </select>
      </label>
      <Field
        name="supplier_country_allowed"
        label="Supplier country allowed"
        defaultValue="India"
      />
      <button
        disabled={pending}
        className="rounded-full bg-[var(--ink)] px-4 py-2 text-[var(--paper)] disabled:opacity-60"
      >
        {pending ? "Checking…" : "Save lead"}
      </button>
      {error && <p className="text-sm text-red-800">{error}</p>}
      {result && (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--wash)] p-4 text-sm">
          <p className="font-medium">
            {result.verified ? "Verified · lead saved" : "Needs fix"}
          </p>
          <ul className="mt-2 space-y-1 text-[var(--muted)]">
            <li>Duplicate check: {result.duplicate ? "already posted" : result.verified ? "clear" : "publish checks incomplete"}</li>
            <li>HS format: {result.hsValid ? "valid" : "invalid"}</li>
            <li>Quantity: {result.quantityPresent ? "present" : "missing"}</li>
            <li>Terms: {result.termsPresent ? "present" : "missing"}</li>
          </ul>
        </div>
      )}
    </form>
  );
}

function Field({
  name,
  label,
  defaultValue,
  type = "text",
}: {
  name: string;
  label: string;
  defaultValue?: string;
  type?: string;
}) {
  return (
    <label className="text-sm">
      {label}
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        step={type === "number" ? "any" : undefined}
        required
        className="mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2"
      />
    </label>
  );
}
