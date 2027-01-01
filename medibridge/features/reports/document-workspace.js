"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import Icon from "../../components/ui/icon";
import { Button, card } from "../../components/ui/primitives";
import { DOCUMENT_ACCEPT, documentFileError } from "../../lib/ai/document-upload";
import { demoExplanations } from "./demo-explanations";
import DocumentExplanation from "./document-explanation";
import styles from "./document-workspace.module.css";

const DOCUMENTS = [
  { kind: "report", title: "Medical report", description: "Understand findings and reported values.", endpoint: "/api/ai/analyze-report" },
  { kind: "prescription", title: "Prescription", description: "Understand the medicines and written directions.", endpoint: "/api/ai/explain-prescription" },
];

function validExplanation(value) {
  return value && ["summary", "medicines", "unusualValues"].every((key) => typeof value[key] === "string" && value[key].trim()) &&
    Array.isArray(value.questions) && value.questions.every((question) => typeof question === "string");
}

export function DocumentUploadPanel({ kind, endpoint, beforeUpload }) {
  const [file, setFile] = useState(null);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [signInRequired, setSignInRequired] = useState(false);
  const [result, setResult] = useState(null);
  const request = useRef(null);
  const input = useRef(null);

  useEffect(() => () => {
    request.current?.abort();
    request.current = null;
  }, []);

  function clear(resetInput = true) {
    setFile(null);
    setResult(null);
    setError("");
    setSignInRequired(false);
    setConsent(false);
    if (resetInput && input.current) input.current.value = "";
  }

  function useSample() {
    clear();
    setResult({ source: "sample", explanation: demoExplanations[kind] });
  }

  async function submit(event) {
    event.preventDefault();
    if (loading) return;
    setError("");
    setSignInRequired(false);
    const invalid = documentFileError(file);
    if (invalid) { setError(invalid); return; }
    if (!consent) { setError("Confirm that this fictional document may be sent to Google Gemini."); return; }
    if (navigator.onLine === false) { setError("You are offline. Reconnect to analyze a file, or use a fictional sample."); return; }
    if (beforeUpload && !beforeUpload()) return;

    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setResult(null);
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("consent", "true");
      const response = await fetch(endpoint, { method: "POST", credentials: "same-origin", body, signal: controller.signal });
      const payload = await response.json();
      if (request.current !== controller) return;
      if (!response.ok) {
        setSignInRequired(response.status === 401);
        throw new Error(typeof payload.error === "string" ? payload.error : "The document could not be explained. Please try again.");
      }
      if (payload.kind !== kind || payload.source !== "gemini" || !validExplanation(payload.explanation)) {
        throw new Error("The explanation was incomplete. Please try again with a clearer document.");
      }
      setResult({ source: "gemini", explanation: payload.explanation });
    } catch (failure) {
      if (request.current === controller && failure.name !== "AbortError") {
        setError(failure instanceof TypeError || failure instanceof SyntaxError ? "The AI service could not be reached. Please try again." : failure.message);
      }
    } finally {
      if (request.current === controller) { request.current = null; setLoading(false); }
    }
  }

  return (
    <div className="grid gap-5">
      {result && <DocumentExplanation kind={kind} explanation={result.explanation} source={result.source} fileName={file?.name} />}
      <details className={`${styles.uploadCard} group`} open={!result}>
        <summary className="flex min-h-16 cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-5 font-extrabold sm:px-6 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-3"><Icon name="upload" size={20} />{result ? `Analyze another ${kind}` : "Upload & sample options"}</span>
          <Icon className="transition-transform group-open:rotate-180" name="down" size={18} />
        </summary>
      <form className="grid gap-4 border-t border-line p-5 sm:p-6" onSubmit={submit}>
        <h2 className="text-lg font-extrabold">Upload a {kind}</h2>
        <p className="text-muted">Use a fictional PDF, JPG or PNG up to 10 MB. You can explore a sample without signing in.</p>
        <label className={styles.fileZone}>
          <span className={styles.uploadIcon}><Icon name="upload" size={24} /></span>
          <span className="font-bold">Choose a {kind} file</span>
          <span className="text-sm text-muted">A clear scan or photo works best.</span>
          <input
            accept={DOCUMENT_ACCEPT} className={styles.fileInput} disabled={loading} ref={input} type="file"
            onChange={(event) => {
              const selected = event.target.files?.[0];
              clear(false);
              if (!selected) return;
              const invalid = documentFileError(selected);
              if (invalid) { setError(invalid); event.target.value = ""; return; }
              setFile(selected);
            }}
          />
        </label>
        {file && <p className="break-all font-semibold" role="status">Selected: {file.name}</p>}
        <label className={styles.consent}>
          <input checked={consent} className="mt-1 shrink-0 accent-deep" disabled={loading} onChange={(event) => setConsent(event.target.checked)} type="checkbox" />
          I agree to send this fictional document to Google Gemini for an AI explanation. I have removed personal and private medical information.
        </label>
        <p className="text-sm text-muted">MediBridge does not save these uploads or explanations to your account. Report and prescription drafts stay separate while you switch between them.</p>
        {error && <div className="rounded-xl border border-line bg-alert p-3" role="alert">
          <p>{error}</p>
          {signInRequired && <Link className="mt-2 inline-block font-bold underline" href="/login">Sign in to analyze uploads</Link>}
        </div>}
        <div className="flex flex-wrap gap-2">
          <Button disabled={loading} type="submit"><Icon name="spark" size={18} />{loading ? "Analyzing…" : `Explain ${kind}`}</Button>
          <Button disabled={loading} kind="outline" onClick={useSample}>Use fictional sample</Button>
          {(file || result) && <Button disabled={loading} kind="outline" onClick={clear}>Clear {kind}</Button>}
        </div>
      </form>
      </details>
      {loading && <div className={`${card} flex flex-wrap items-center gap-4 p-5`} role="status" aria-live="polite">
        <span aria-hidden="true" className="size-6 animate-spin rounded-full border-2 border-line border-t-ink" />
        <strong>Reading your {kind} with Gemini…</strong>
        <Button kind="outline" onClick={() => { request.current?.abort(); request.current = null; setLoading(false); setError("Analysis cancelled. You can try again."); }}>Cancel analysis</Button>
      </div>}
    </div>
  );
}

export default function DocumentWorkspace({ initialKind = "report", beforeUpload }) {
  const [selected, setSelected] = useState(initialKind);
  const id = useId();
  return (
    <div className={styles.workspace}>
      <header className={styles.intro}>
        <p className={styles.eyebrow}>Document explainer</p>
        <h1>Reports & prescriptions</h1>
        <p>Upload a document or explore a fictional example. Switch types any time.</p>
      </header>
      <fieldset className={styles.selector}>
        <legend>What would you like to understand?</legend>
        <div className={styles.choices}>
          {DOCUMENTS.map((document) => <label className={styles.choice} key={document.kind}>
            <span aria-hidden="true" className={styles.choiceIcon}><Icon name={document.kind === "report" ? "pulse" : "file"} size={22} /></span>
            <span className={styles.choiceText}><span className="block font-extrabold" id={`${id}-${document.kind}`}>{document.title}</span><span className="mt-1 block text-sm text-muted">{document.description}</span></span>
            <input className={styles.choiceRadio} checked={selected === document.kind} name={`${id}-document-type`} onChange={() => setSelected(document.kind)} type="radio" value={document.kind} />
          </label>)}
        </div>
      </fieldset>
      {DOCUMENTS.map((document) => <section aria-labelledby={`${id}-${document.kind}`} hidden={selected !== document.kind} key={document.kind}>
        <DocumentUploadPanel beforeUpload={beforeUpload} kind={document.kind} endpoint={document.endpoint} />
      </section>)}
    </div>
  );
}
