"use client";

import Link from "next/link";
import {useSyncExternalStore, useState, type FormEvent} from "react";
import {postNeed} from "@/app/actions/leads";
import {catalog} from "@/lib/catalog";
import {buyerCountries, options, ports} from "@/lib/entry";
import {incoterms} from "@/lib/quote";

type Draft = {
  step: number; description: string; country: string; category: string; subcategory: string;
  hs: string; unsure: boolean; quantity: string; unit: string; port: string;
  incoterm: string; terms: string; suppliers: string[];
};

function emptyDraft(country: string, suppliers: string[]): Draft {
  return {step: 1, description: "", country, category: "", subcategory: "", hs: "", unsure: false,
    quantity: "", unit: "kg", port: ports[country]?.[0] ?? "", incoterm: "FOB", terms: "TT", suppliers};
}

function restore(key: string, country: string, demo: boolean, suppliers: string[]): Draft {
  const initial = emptyDraft(demo && !buyerCountries.includes(country) ? buyerCountries[0] : country, suppliers);
  const raw: unknown = JSON.parse(localStorage.getItem(key) || "null");
  if (!raw || typeof raw !== "object") return initial;
  const saved = raw as Record<string,unknown>;
  const draft = {...initial};
  for (const name of Object.keys(initial) as (keyof Draft)[]) {
    if (typeof saved[name] === typeof initial[name]) Object.assign(draft,{[name]: saved[name]});
  }
  draft.suppliers = Array.isArray(saved.suppliers) ? buyerCountries.filter(c => (saved.suppliers as unknown[]).includes(c)) : saved.indiaAllowed===true ? ["India"] : suppliers;
  if (!demo || !buyerCountries.includes(draft.country)) draft.country = country;
  if (!ports[draft.country]?.includes(draft.port)) draft.port = ports[draft.country]?.[0] ?? "";
  if (![1,2,3].includes(draft.step)) draft.step = 1;
  return draft;
}

type NeedFormProps = {country: string; profileId: string; approved: boolean; suppliers?: string[]; demo?: boolean};

const subscribe = () => () => {};
const inBrowser = () => true;
const onServer = () => false;

export function NeedForm(props: NeedFormProps) {
  const mounted = useSyncExternalStore(subscribe, inBrowser, onServer);
  return mounted ? <DraftForm key={props.profileId} {...props}/> : <p role="status">Opening your draft…</p>;
}

function DraftForm({country, profileId, approved, suppliers = buyerCountries, demo = false}: NeedFormProps) {
  const key = "reply48:need-draft:v1:" + profileId;
  const [initial] = useState(() => {
    try { return {draft: restore(key, country, demo, suppliers), storageIssue: false}; }
    catch { return {draft: emptyDraft(country, suppliers), storageIssue: true}; }
  });
  const [draft, setDraft] = useState(initial.draft);
  const current = {...draft, suppliers: draft.suppliers.filter(c=>c!==draft.country)};
  const [storageIssue, setStorageIssue] = useState(initial.storageIssue);
  const [error, setError] = useState("");
  const [savedId, setSavedId] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [checking, setChecking] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const [check, setCheck] = useState<{verdict: string; issues: string[]} | null>(null);
  const busy = publishing || checking;

  if (savedId) return <p role="status">Your need is live. <Link href={"/leads/" + savedId}>View details</Link></p>;
  const choices = options.filter(option => option.category === current.category);
  const product = choices.find(option => option.hs === current.subcategory);
  const confirmed = Boolean(product && current.hs === product.hs && !current.unsure);

  function update(values: Partial<Draft>) {
    const next = {...current, ...values};
    setDraft(next);
    setCheck(null);
    if ("description" in values || "category" in values || "hs" in values) setSuggestion("");
    setError("");
    try { localStorage.setItem(key, JSON.stringify(next)); setStorageIssue(false); }
    catch { setStorageIssue(true); }
  }

  async function runCheck(kind: "hs-suggest" | "need-check") {
    if (busy) return;
    setChecking(true);
    setError("");
    setCheck(null);
    setSuggestion("");
    const suggest = kind === "hs-suggest";
    const body = suggest ? {product: current.description} : {
      product: product?.name, hs_code: current.hs, quantity: current.quantity, unit: current.unit,
      country: current.country, port: current.port, payment_terms: current.terms, incoterm: current.incoterm,
    };
    try {
      const response = await fetch("/api/ai/" + kind, {
        method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify(body), signal: AbortSignal.timeout(16000),
      });
      const data = await response.json();
      if (!response.ok) throw new Error();
      if (suggest) {
        const hit = options.find(o => o.hs === data.hs);
        if (!hit) throw new Error();
        update({category: hit.category, subcategory: hit.hs, hs: hit.hs, unsure: false});
        setSuggestion(`Suggested HS ${hit.hs} · ${hit.name}. ${data.why || ""}`);
      } else {
        setCheck(data);
      }
    } catch {
      setError(suggest ? "No suggestion available. Choose a product or Not sure." : "Check unavailable. Review your details below.");
    } finally { setChecking(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (current.step === 1 && !confirmed && !current.unsure) {
      setError("Pick an HS code or choose Not sure to continue.");
      return;
    }
    if (current.step >= 2 && (current.suppliers.length < 2 || !ports[current.country]?.includes(current.port))) {
      setError("Select a destination port and at least two foreign supplier countries.");
      return;
    }
    if (current.step < 3) { update({step: current.step + 1}); return; }
    if (!approved || !product || !confirmed) return;
    const form = new FormData();
    const fields = {product: product.name, hs_code: current.hs, quantity: current.quantity, unit: current.unit,
      country: current.country, port: current.port, incoterm: current.incoterm,
      payment_terms: current.terms, supplier_country_allowed: current.suppliers.join(",")};
    for (const [name,value] of Object.entries(fields)) form.set(name,value);
    setPublishing(true);
    setError("");
    try {
      const result = await postNeed(form);
      if (result.leadId) {
        setSavedId(result.leadId);
        try { localStorage.removeItem(key); } catch { /* Storage may be disabled. */ }
      } else setError(result.error || "Could not publish your need. Please retry.");
    } catch { setError("Could not publish your need. Please retry."); }
    finally { setPublishing(false); }
  }

  return <form className="wizard" onSubmit={submit}>
    <p>Posting as a buyer in {current.country}</p>
    {storageIssue && <p role="alert">This browser could not save your draft. Keep this page open.</p>}
    <fieldset disabled={busy} className="min-w-0">
    {demo && current.step < 3 && <label>Demo buyer country
      <select value={current.country} onChange={e => update({country: e.target.value, port: ports[e.target.value][0]})}>
        {buyerCountries.map(name => <option key={name}>{name}</option>)}
      </select></label>}
    <h2>Step {current.step} of 3 · {["What","Terms","Review"][current.step - 1]}</h2>
    {current.step === 1 && <>
      <label>Describe your product<input value={current.description} maxLength={200}
        placeholder="e.g. turmeric powder, crude coconut oil" onChange={e => update({description: e.target.value})}/></label>
      <button type="button" disabled={!current.description.trim()} onClick={() => runCheck("hs-suggest")}>
        {checking ? "Checking…" : "AI suggest HS code"}
      </button>
      {suggestion && <p role="status">{suggestion}</p>}
      <div className="trade-picker">
        <fieldset><legend>Category</legend>{catalog.map(item =>
          <button key={item.hs} type="button" aria-pressed={current.category === item.hs}
            onClick={() => update({category: item.hs, subcategory: "", hs: "", unsure: false})}>{item.name}</button>)}</fieldset>
        {choices.length > 0 && <fieldset><legend>Subcategory</legend>{choices.map(option =>
          <button key={option.hs} type="button" aria-pressed={current.subcategory === option.hs}
            onClick={() => update({subcategory: option.hs, hs: option.hs, unsure: false})}>{option.name}</button>)}</fieldset>}
        <fieldset><legend>HS code</legend>
          <p className="w-full">HS code is the product code customs uses. Pick a subcategory and we suggest codes, or choose Not sure.</p>
          {product && <button type="button" aria-pressed={confirmed}
            onClick={() => update({hs: product.hs, unsure: false})}>{product.hs} · {product.name}</button>}
          <button type="button" aria-pressed={current.unsure} onClick={() => update({hs: "", unsure: true})}>Not sure</button>
        </fieldset>
      </div>
      <label>Quantity<input type="number" required min="0.001" step="any" value={current.quantity}
        onChange={e => update({quantity: e.target.value})}/></label>
      <label>Unit<select value={current.unit} onChange={e => update({unit: e.target.value})}><option>kg</option><option>ton</option></select></label>
    </>}
    {current.step === 2 && <>
      <label>Destination port<select value={current.port} onChange={e => update({port: e.target.value})}>
        {ports[current.country]?.map(name => <option key={name}>{name}</option>)}</select></label>
      <label>Incoterm<select value={current.incoterm} onChange={e => update({incoterm: e.target.value})}>
        {incoterms.map(term => <option key={term}>{term}</option>)}</select></label>
      <label>Payment terms<select value={current.terms} aria-describedby="payment-terms-help" onChange={e => update({terms: e.target.value})}>
        {["TT","LC","DP","DA"].map(term => <option key={term}>{term}</option>)}</select></label>
      <p id="payment-terms-help">TT = bank transfer, LC = letter of credit, DP = documents against payment, DA = documents against acceptance.</p>
      <label>Allowed supplier countries (choose at least two)<select multiple required size={5} value={current.suppliers}
        onChange={e => update({suppliers: Array.from(e.target.selectedOptions, o=>o.value)})}>{buyerCountries.filter(c=>c!==current.country).map(c=><option key={c}>{c}</option>)}</select></label>
    </>}
    {current.step === 3 && <>
      <p>{product?.name || catalog.find(item => item.hs === current.category)?.name || "Product pending"} · HS {confirmed ? current.hs : "to confirm"} · {current.quantity} {current.unit}</p>
      <p>{current.country} · {current.port} · {current.incoterm} · {current.terms} · Suppliers from {current.suppliers.join(", ")}</p>
      <p>Check the quantity, destination and payment terms so suppliers can quote accurately.</p>
      <button type="button" onClick={() => runCheck("need-check")}>{checking ? "Checking…" : "AI check this need"}</button>
      {check && <div role="status"><p>{check.verdict}</p>
        {check.issues.length > 0 && <ul>{check.issues.map(issue => <li key={issue}>{issue}</li>)}</ul>}</div>}
      {!confirmed && <p>Confirm an HS code before publishing so exporters can match your need. <button type="button" onClick={() => update({step: 1})}>Choose HS code</button></p>}
      {!approved && <p>Verify your business to publish for free. <Link href="/verify">Verify now</Link></p>}
    </>}
    </fieldset>
    {error && <p role="alert">{error}</p>}
    {current.step > 1 && <button type="button" disabled={busy} onClick={() => update({step: current.step - 1})}>Back</button>}
    {(current.step < 3 || (approved && confirmed)) && <button className="primary" disabled={busy}>
      {current.step < 3 ? "Continue" : publishing ? "Publishing…" : "Publish free"}
    </button>}
  </form>;
}
