"use client";

import { authenticatedFetch } from "../../lib/supabase/client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import Icon from "../../components/ui/icon";
import { Button, card, field } from "../../components/ui/primitives";
import {
  DOCUMENT_ACCEPT, DOCUMENT_LANGUAGES, CONTEXT_FIELDS, contextLimit, documentFilesError,
} from "../../lib/ai/document-upload";
import { demoExplanations } from "./demo-explanations";
import DocumentExplanation from "./document-explanation";
import styles from "./document-workspace.module.css";

const DOCUMENTS = [
  { kind: "report", title: "Medical report", description: "Understand findings and reported values.", endpoint: "/api/ai/analyze-report" },
  { kind: "prescription", title: "Prescription", description: "Understand the medicines and written directions.", endpoint: "/api/ai/explain-prescription" },
  { kind: "both", title: "Both together", description: "Review results and medicines side by side.", endpoint: "/api/ai/analyze-report" },
];

function validExplanation(value, kind, language) {
  if (value?.language !== language) return false;
  if (value.readable === false) return true;
  return value.readable === true && Array.isArray(value.summary) && Array.isArray(value.questions) &&
    Array.isArray(value.missing) && (kind === "prescription" || Array.isArray(value.results)) &&
    (kind === "report" || (Array.isArray(value.medicines) && value.safety));
}

export function DocumentUploadPanel({ kind, endpoint, beforeUpload }) {
  const [files, setFiles] = useState([]);
  const [language, setLanguage] = useState("en");
  const both = kind === "both";
  const label = both ? "documents" : kind;
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [signInRequired, setSignInRequired] = useState(false);
  const [result, setResult] = useState(null);
  const request = useRef(null);
  const form = useRef(null);

  useEffect(() => () => {
    request.current?.abort();
    request.current = null;
  }, []);

  function clear(resetInput = true) {
    setFiles([]);
    setResult(null);
    setError("");
    setSignInRequired(false);
    setConsent(false);
    if (resetInput) {
      form.current?.reset();
    } else if (result) {
      for (const key of Object.keys(CONTEXT_FIELDS)) form.current.elements.namedItem(key).value = "";
    }
  }

  function useSample() {
    clear();
    setResult({ source: "sample", explanation: demoExplanations(kind, language) });
  }

  async function submit(event) {
    event.preventDefault();
    if (loading) return;
    setError("");
    setSignInRequired(false);
    const invalid = documentFilesError(files, kind);
    if (invalid) { setError(invalid); return; }
    if (!consent) { setError("Confirm that this fictional document may be sent to Google Gemini."); return; }
    if (navigator.onLine === false) { setError("You are offline. Reconnect to analyze a file, or use a fictional sample."); return; }
    if (beforeUpload && !beforeUpload()) return;

    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setResult(null);
    try {
      const body = new FormData(event.currentTarget);
      for (const file of files) body.append("file", file);
      body.set("language", language);
      body.set("kind", kind);
      body.set("consent", "true");
      const response = await authenticatedFetch(endpoint, { method: "POST", body, signal: controller.signal });
      const payload = await response.json();
      if (request.current !== controller) return;
      if (!response.ok) {
        setSignInRequired(response.status === 401);
        throw new Error(typeof payload.error === "string" ? payload.error : "The document could not be explained. Please try again.");
      }
      if (payload.kind !== kind || payload.source !== "gemini" || !validExplanation(payload.explanation, kind, language)) {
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
      {result && <DocumentExplanation kind={kind} explanation={result.explanation} source={result.source} fileName={files.map((file) => file.name).join(" · ")} />}
      <details className={`${styles.uploadCard} group`} open={!result}>
        <summary className="flex min-h-16 cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-5 font-extrabold sm:px-6 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-3"><Icon name="upload" size={20} />{result ? "Analyze another document" : "Upload & sample options"}</span>
          <Icon className="transition-transform group-open:rotate-180" name="down" size={18} />
        </summary>
      <form ref={form} className="grid min-w-0 gap-4 border-t border-line p-5 sm:p-6" onSubmit={submit}>
        <h2 className="text-lg font-extrabold">{both ? "Upload a report and prescription" : "Upload a " + kind}</h2>
        <p className="text-muted">Use fictional PDF, JPG or PNG files up to 10 MB in total. You can explore a sample without signing in.</p>
        <label className={styles.fileZone}>
          <span className={styles.uploadIcon}><Icon name="upload" size={24} /></span>
          <span className="font-bold">{both ? "Choose your files" : "Choose a " + kind + " file"}</span>
          <span className="text-sm text-muted">{both ? "Choose one combined document or select both files at once for the same person." : "A clear scan or photo works best."}</span>
          <input
            accept={DOCUMENT_ACCEPT} className={styles.fileInput} disabled={loading} multiple={both} type="file"
            onChange={(event) => {
              const selected = Array.from(event.target.files ?? []);
              clear(false);
              if (!selected.length) return;
              const invalid = documentFilesError(selected, kind);
              if (invalid) { setError(invalid); event.target.value = ""; return; }
              setFiles(selected);
            }}
          />
        </label>
        {files.length > 0 && <p className="break-all font-semibold" role="status">{files.map((file) => file.name).join(" · ")}</p>}
        <label className="grid gap-2 font-bold">
          Explanation language
          <select className={field} disabled={loading} value={language} onChange={(event) => setLanguage(event.target.value)}>
            {Object.entries(DOCUMENT_LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
        <details className="rounded-xl border border-line p-4">
          <summary className="cursor-pointer font-bold">Patient details (optional)</summary>
          <p className="mt-2 text-sm text-muted">Use fictional details only. Leave anything unknown blank. A sample ignores these details.</p>
          <fieldset disabled={loading} className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2">
            {Object.entries(CONTEXT_FIELDS).map(([key, title]) => (
              <label key={key} className="grid min-w-0 gap-1 text-sm font-semibold">
                {title}
                <input autoComplete="off" name={key} maxLength={contextLimit(key)} className={field} />
              </label>
            ))}
          </fieldset>
        </details>
        <label className={styles.consent}>
          <input checked={consent} className="mt-1 shrink-0 accent-deep" disabled={loading} onChange={(event) => setConsent(event.target.checked)} type="checkbox" />
          I agree to send the selected fictional files and optional details to Google Gemini for an AI explanation. I have removed personal and private medical information.
        </label>
        <p className="text-sm text-muted">MediBridge does not save these uploads or explanations to your account. Report and prescription drafts stay separate while you switch between them.</p>
        {error && <div className="rounded-xl border border-line bg-alert p-3" role="alert">
          <p>{error}</p>
          {signInRequired && <Link className="mt-2 inline-block font-bold underline" href="/login">Sign in to analyze uploads</Link>}
        </div>}
        <div className="flex flex-wrap gap-2">
          <Button disabled={loading} type="submit"><Icon name="spark" size={18} />{loading ? "Analyzing…" : `Explain ${label}`}</Button>
          <Button disabled={loading} kind="outline" onClick={useSample}>Use fictional sample</Button>
          <Button disabled={loading} kind="outline" onClick={() => clear()}>Clear {label}</Button>
        </div>
      </form>
      </details>
      {loading && <div className={`${card} flex flex-wrap items-center gap-4 p-5`} role="status" aria-live="polite">
        <span aria-hidden="true" className="size-6 animate-spin rounded-full border-2 border-line border-t-ink" />
        <strong>Reading your {label} with Gemini…</strong>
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
