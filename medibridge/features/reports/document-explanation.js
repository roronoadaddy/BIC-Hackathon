"use client";

import { useEffect, useId, useRef, useState } from "react";
import Icon from "../../components/ui/icon";
import { Badge } from "../../components/ui/primitives";
import { DOCUMENT_DISCLAIMER, UNREADABLE } from "../../lib/ai/document-upload";
import { documentLabels } from "./document-labels";
import styles from "./document-explanation.module.css";

function Section({ id, title, icon = "pulse", children, summary }) {
  return (
    <section aria-labelledby={id} className={summary ? styles.summary : styles.detailCard}>
      <div className={styles.sectionHeading}>
        <span aria-hidden="true" className={styles.sectionIcon}><Icon name={icon} size={20} /></span>
        <h3 id={id} tabIndex={-1}>{title}</h3>
      </div>
      {children}
    </section>
  );
}

function Table({ name, columns, rows }) {
  return (
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label={name}>
      <table aria-label={name}>
        <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>{rows.map(([first, ...rest], index) => (
          <tr key={index}>
            <th scope="row">{first}</th>
            {rest.map((cell, i) => <td key={i}>{cell}</td>)}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Report({ id, data, t }) {
  return (
    <>
      <Section id={id + "-results"} title={t.results}>
        <Table name={t.results} columns={t.columns} rows={data.results.map((row) => [
          row.test, row.value,
          <span key="range">{row.range}{row.rangeSource === "typical" && <small className="mt-1 block font-semibold">{t.typical}</small>}</span>,
          <strong key="status">{t[row.status]}</strong>,
        ])} />
        {data.results.map((row, i) => row.measures && (
          <div className={styles.item} key={i}>
            <h4>{row.test} · {t[row.status]}</h4>
            <p>{row.measures}</p><p>{row.distance}</p><p>{row.links}</p>
          </div>
        ))}
      </Section>
      <div className="grid min-w-0 items-start gap-5 md:grid-cols-2">
        <Section id={id + "-connections"} title={t.connections}>
          <p className={styles.prose}>{data.connections}</p>
        </Section>
        <Section id={id + "-next"} title={t.next} icon="plus">
          <div className={styles.prose}><p>{data.followUp}</p><p>{data.lifestyle}</p></div>
        </Section>
      </div>
    </>
  );
}

function medicineName(row) {
  return [row.brand, row.generic].filter(Boolean).join(" / ");
}

function Facts({ t, items }) {
  return (
    <dl className={styles.facts}>
      {Object.entries(items).map(([key, value]) => (
        <div key={key}><dt>{t[key]}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}

function Prescription({ id, data, t }) {
  const { medicines, safety } = data;
  const schedule = Object.fromEntries(["morning", "afternoon", "evening", "night"].map((time) => [
    time, medicines.filter((row) => row.slots.includes(time)).map(medicineName).join(", ") || t.none,
  ]));
  return (
    <>
      <Section id={id + "-medicines"} title={t.medicines} icon="plus">
        <Table name={t.medicines} columns={t.rxColumns} rows={medicines.map((row) => [
          medicineName(row),
          row.unreadable ? UNREADABLE : <span key="purpose">
            <strong className="block">{row.statedReason ? t.written : t.common}</strong>
            {row.statedReason || row.commonUses}
          </span>,
          row.dose || UNREADABLE, row.directions || UNREADABLE, row.duration || UNREADABLE,
        ])} />
        {medicines.map((row, i) => !row.unreadable && (
          <div className={styles.item} key={i}>
            <h4>{medicineName(row)}</h4>
            <Facts t={t} items={{
              howItHelps: row.howItHelps, sideEffects: row.sideEffects,
              warningSigns: row.warningSigns, interactions: row.interactions,
            }} />
          </div>
        ))}
      </Section>
      <div className={styles.readingLayout}>
        <Section id={id + "-schedule"} title={t.schedule} icon="file">
          <p className={styles.sectionDescription}>{t.explicit}</p>
          <Facts t={t} items={schedule} />
        </Section>
        <Section id={id + "-safety"} title={t.safety} icon="shield">
          <Facts t={t} items={safety} />
        </Section>
      </div>
    </>
  );
}

export default function DocumentExplanation({ kind, explanation: data, source, fileName }) {
  const id = useId();
  const heading = useRef(null);
  const [largerText, setLargerText] = useState(false);
  const t = documentLabels(data.language);
  const isSample = source === "sample";
  const links = [
    "summary", ...(data.results ? ["results", "next"] : []),
    ...(data.medicines ? ["medicines", "schedule", "safety"] : []), "questions",
  ];
  const unclear = !data.readable || data.results?.some((row) => Object.values(row).includes(UNREADABLE)) ||
    data.medicines?.some((row) => Object.values(row).includes(UNREADABLE));

  useEffect(() => {
    if (!heading.current || heading.current.closest("[hidden]")) return;
    heading.current.focus({ preventScroll: true });
    heading.current.scrollIntoView({ block: "start", behavior: "auto" });
  }, [data]);

  return (
    <section aria-labelledby={id + "-title"} lang={data.language === "roman" ? "ne-Latn" : data.language}
      className={styles.explanation + (largerText ? " " + styles.largerText : "")}>
      <header className={styles.header}>
        <div className={styles.titleRow}>
          <h2 className={styles.title} id={id + "-title"} ref={heading} tabIndex={-1}>{t[kind]}</h2>
          <Badge tone="blue">{isSample ? t.sample : t.ai}</Badge>
        </div>
        {data.urgentWarning && <div role="alert" className={styles.warning}>
          <strong>{t.urgent}</strong><p>{data.urgentWarning}</p>
        </div>}
        {unclear && <div className={styles.notice} role="status"><strong lang="en">{UNREADABLE}</strong><p>{t.confirm}</p></div>}
        <p className={styles.source}>{isSample ? t.demo : t.check}</p>
        {!isSample && fileName && <p className={styles.fileName}><Icon name="file" size={16} /><span>{fileName}</span></p>}
        {data.readable && <div className={styles.readingTools}>
          <nav aria-label={t[kind]} className={styles.sectionLinks}>
            {links.map((key) => <a href={"#" + id + "-" + key} key={key}>{t[key]}</a>)}
          </nav>
          <button aria-pressed={largerText} className={styles.textSizeButton} onClick={() => setLargerText(!largerText)} type="button">
            <span aria-hidden="true">Aa</span> {t.larger}
          </button>
        </div>}
      </header>
      {data.readable && <>
        <Section id={id + "-summary"} title={t.summary} icon="spark" summary>
          <ul className={styles.summaryPoints}>
            {data.summary.map((point, i) => <li key={i}>{point}</li>)}
          </ul>
        </Section>
        {data.results && <Report id={id} data={data} t={t} />}
        {data.medicines && <Prescription id={id} data={data} t={t} />}
        {data.missing.length > 0 && <div className={styles.notice}>
          <strong>{t.missing}</strong><p>{data.missing.map((key) => t[key]).join(", ")}</p>
        </div>}
        <Section id={id + "-questions"} title={t.questions} icon="help">
          <ol className={styles.questionList}>
            {data.questions.map((question, i) => <li key={i}>
              <span aria-hidden="true" className={styles.questionNumber}>{i + 1}</span><p>{question}</p>
            </li>)}
          </ol>
        </Section>
      </>}
      <div className={styles.safetyNote}>
        <Icon className={styles.safetyIcon} name="shield" size={20} />
        <div>{t.note && <p>{t.note}</p>}<p lang="en">{DOCUMENT_DISCLAIMER}</p></div>
      </div>
    </section>
  );
}
