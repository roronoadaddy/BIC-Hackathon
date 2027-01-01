"use client";

import { useEffect, useId, useRef, useState } from "react";
import Icon from "../../components/ui/icon";
import { Badge } from "../../components/ui/primitives";
import styles from "./document-explanation.module.css";

// Preserve the supplied explanation: spacing changes, clinical wording does not.
function ReadableText({ text, fallback }) {
  const paragraphs = typeof text === "string" ? text.split(/\n\s*\n/).filter((paragraph) => paragraph.trim()) : [];
  return (
    <div className={styles.prose}>
      {paragraphs.length ? paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>) : <p>{fallback}</p>}
    </div>
  );
}

export function summaryPoints(text) {
  if (typeof text !== "string" || !text.trim()) return [];
  // Change presentation only: keep every sentence, number and qualification.
  const lines = text.split(/\n+/).map((line) => line.replace(/^\s*[-*•]\s+/, "").trim()).filter(Boolean);
  if (typeof Intl.Segmenter !== "function") return lines;
  const sentences = new Intl.Segmenter("en", { granularity: "sentence" });
  return lines.flatMap((line) => [...sentences.segment(line)].map(({ segment }) => segment.trim()).filter(Boolean));
}

export default function DocumentExplanation({ kind, explanation = {}, source, fileName }) {
  const id = useId();
  const heading = useRef(null);
  const [largerText, setLargerText] = useState(false);
  const isReport = kind === "report";
  const isSample = source === "sample";
  const questions = Array.isArray(explanation.questions) ? explanation.questions : [];
  const points = summaryPoints(explanation.summary);
  const details = [
    { key: "findings", title: isReport ? "Values & findings" : "Other document notes", icon: "pulse", text: explanation.unusualValues, description: isReport ? "What the explanation says about the reported results." : "Additional information mentioned in the explanation." },
    { key: "medicines", title: isReport ? "Medicines mentioned" : "Medicines & written directions", icon: "plus", text: explanation.medicines, description: "Read alongside the original document and confirm anything unclear with your pharmacist or clinician." },
  ];
  const orderedDetails = isReport ? details : [...details].reverse();

  useEffect(() => {
    // Announce and reveal a new result without pulling focus from the other
    // document type if this panel finished its request while hidden.
    if (!heading.current || heading.current.closest("[hidden]")) return;
    heading.current.focus({ preventScroll: true });
    heading.current.scrollIntoView({ block: "start", behavior: "auto" });
  }, [explanation]);

  return (
    <section aria-labelledby={`${id}-title`} className={`${styles.explanation} ${largerText ? styles.largerText : ""}`}>
      <header className={styles.header}>
        <div className={styles.titleRow}>
          <div>
            <p className={styles.eyebrow}>Your document, in plain language</p>
            <h2 className={styles.title} id={`${id}-title`} ref={heading} tabIndex={-1}>{isReport ? "Your report explained" : "Your prescription explained"}</h2>
          </div>
          <Badge tone="blue">{isSample ? "Fictional sample" : "AI-generated explanation"}</Badge>
        </div>
        <p className={styles.source}>
          {isSample ? "An example to explore. No uploaded file was analyzed." : "Based on your uploaded document. AI can misread text, so check important details with your care team."}
        </p>
        {!isSample && fileName && <p className={styles.fileName}><Icon name="file" size={16} /><span>{fileName}</span></p>}
        <div className={styles.readingTools}>
          <nav aria-label={`${isReport ? "Report" : "Prescription"} explanation sections`} className={styles.sectionLinks}>
            <a href={`#${id}-summary`}>Summary</a>
            {orderedDetails.map((detail) => <a href={`#${id}-${detail.key}`} key={detail.key}>{detail.key === "medicines" ? "Medicines" : isReport ? "Findings" : "Notes"}</a>)}
            <a href={`#${id}-questions`}>Questions</a>
          </nav>
          <button aria-pressed={largerText} className={styles.textSizeButton} onClick={() => setLargerText((value) => !value)} type="button">
            <span aria-hidden="true">Aa</span> Larger text
          </button>
        </div>
      </header>

      <section aria-labelledby={`${id}-summary`} className={styles.summary}>
        <div className={styles.sectionHeading}>
          <span aria-hidden="true" className={styles.sectionIcon}><Icon name="spark" size={20} /></span>
          <h3 id={`${id}-summary`} tabIndex={-1}>The short version</h3>
        </div>
        {points.length ? <ul className={styles.summaryPoints}>{points.map((point, index) => <li key={index}>{point}</li>)}</ul> : <p className={styles.prose}>No summary was returned. Please try again with a clearer document.</p>}
      </section>

      <div className={styles.readingLayout}>
        <div className={styles.details}>
          {orderedDetails.map((detail) => <section aria-labelledby={`${id}-${detail.key}`} className={styles.detailCard} key={detail.key}>
            <div className={styles.sectionHeading}>
              <span aria-hidden="true" className={styles.sectionIcon}><Icon name={detail.icon} size={20} /></span>
              <h3 id={`${id}-${detail.key}`} tabIndex={-1}>{detail.title}</h3>
            </div>
            <p className={styles.sectionDescription}>{detail.description}</p>
            <ReadableText text={detail.text} fallback="No explanation was returned for this section. Check the original document with your care team." />
          </section>)}
        </div>

        <aside aria-labelledby={`${id}-questions`} className={styles.questions}>
          <div className={styles.sectionHeading}>
            <span aria-hidden="true" className={styles.sectionIcon}><Icon name="help" size={20} /></span>
            <h3 id={`${id}-questions`} tabIndex={-1}>Ask your care team</h3>
          </div>
          <p className={styles.sectionDescription}>Keep these questions handy for your next conversation.</p>
          {questions.length ? <ol className={styles.questionList}>
            {questions.map((question, index) => <li key={index}>
              <span aria-hidden="true" className={styles.questionNumber}>{index + 1}</span>
              <p>{question}</p>
            </li>)}
          </ol> : <p className={styles.emptyQuestions}>No questions were returned. You can ask your care team to clarify any part of the document.</p>}
        </aside>
      </div>

      <div className={styles.safetyNote}>
        <Icon className={styles.safetyIcon} name="shield" size={20} />
        <p><strong>An explanation, not a diagnosis.</strong> {isSample ? "This is a fixed fictional example. " : "AI explanations may contain mistakes. "}Confirm results and medicine directions with your clinician or pharmacist. Do not change treatment based on this explanation.</p>
      </div>
    </section>
  );
}
