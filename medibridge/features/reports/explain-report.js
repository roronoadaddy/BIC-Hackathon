"use client";

import { useEffect, useState } from "react";
import Icon from "../../components/ui/icon";
import { Badge, Button, Heading, Tile, card, field } from "../../components/ui/primitives";
import { usePortal } from "../../components/providers/portal-store";
import { fieldValue, formSubmit } from "../../lib/forms";

const explanations = {
  "Lab report": {
    Summary:
      "This fictional blood test includes a hemoglobin result marked below the sample lab’s reference range.",
    Medicines: "No medicines are listed in this sample report.",
    "Unusual values":
      "Sample hemoglobin: 10.8 g/dL, flagged low by the fictional lab. Reference ranges and interpretation vary.",
    "Questions for your doctor":
      "What could affect this result? Should it be repeated or reviewed alongside other tests?",
  },
  Prescription: {
    Summary:
      "This fictional prescription lists one medicine and asks the patient to review the directions with a pharmacist.",
    Medicines:
      "The sample lists paracetamol. Follow your own clinician’s directions; this example does not recommend a dose.",
    "Unusual values": "This example prescription does not contain any lab values.",
    "Questions for your doctor":
      "What is this medicine for? What should I do if I miss a dose or have side effects?",
  },
};

const cardIcons = {
  Summary: "file",
  Medicines: "plus",
  "Unusual values": "pulse",
  "Questions for your doctor": "help",
};

export default function ExplainReport({ kind = "report" }) {
  const { requireOnline, setError } = usePortal();
  const isReport = kind === "report";
  const [reportType, setReportType] = useState(isReport ? "Lab report" : "Prescription");
  const [report, setReport] = useState("");
  const [state, setState] = useState("upload");

  useEffect(() => {
    if (state !== "loading") return;
    const id = window.setTimeout(() => setState("ready"), 950);
    return () => window.clearTimeout(id);
  }, [state]);

  const rows = explanations[reportType];

  if (state === "loading") {
    return (
      <>
        <Heading title={isReport ? "Explain a report" : "Explain a prescription"}>
          See how a plain-language explanation can help you prepare for a conversation
          with your doctor.
        </Heading>
        <div
          className={`${card} flex min-h-48 items-center gap-4 p-6`}
          role="status"
        >
          <span className="size-7 animate-spin rounded-full border-2 border-line border-t-ink" />
          <strong>Preparing your sample explanation…</strong>
        </div>
      </>
    );
  }

  if (state === "ready") {
    return (
      <>
        <Heading title={isReport ? "Explain a report" : "Explain a prescription"}>
          See how a plain-language explanation can help you prepare for a conversation
          with your doctor.
        </Heading>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Badge>Sample {reportType.toLowerCase()} · Not based on your file</Badge>
          <Button
            kind="outline"
            onClick={() => {
              setReport("");
              setState("upload");
            }}
          >
            Upload another
          </Button>
        </div>
        <div className="mb-4 rounded-xl bg-[#d6faf2] p-4">
          <strong>This is not a diagnosis.</strong> This simulated explanation does not
          analyze uploaded files. Ask your care team about your own results or medicines.
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {Object.entries(rows).map(([label, description]) => (
            <section className={`${card} p-5`} key={label}>
              <Tile icon={cardIcons[label]} />
              <h2 className="mt-3 text-lg font-extrabold">{label}</h2>
              <p className="mt-2 leading-relaxed text-muted">{description}</p>
            </section>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <Heading title={isReport ? "Explain a report" : "Explain a prescription"}>
        See how a plain-language explanation can help you prepare for a conversation
        with your doctor.
      </Heading>
      <form
        className={`${card} grid max-w-2xl gap-4 p-5 sm:p-6`}
        onSubmit={formSubmit(() => {
          if (!requireOnline()) return;
          if (!report) {
            setError("Choose a sample report or select a file first.");
            return;
          }
          setState("loading");
        })}
      >
        <Tile icon="upload" tone="bg-[#d6faf2]" />
        <h2 className="text-lg font-extrabold">
          Upload a {isReport ? "report" : "prescription"}
        </h2>
        <p className="text-muted">
          PDF, JPG or PNG, up to 10 MB. Use a fictional document; files are not sent or
          analyzed.
        </p>
        <label className="grid gap-2 font-bold">
          Document type
          <select
            className={field}
            onChange={(event) => {
              setReportType(event.target.value);
              setReport("");
              setError("");
            }}
            value={reportType}
          >
            <option>Lab report</option>
            <option>Prescription</option>
          </select>
        </label>
        <label className="grid gap-2 font-bold">
          Choose a file
          <input
            accept=".pdf,.jpg,.jpeg,.png"
            className={field}
            onChange={(event) => {
              const file = event.target.files?.[0];
              setReport("");
              setError("");
              if (!file) return;
              if (!/\.(pdf|jpe?g|png)$/i.test(file.name) || file.size > 10 * 1024 * 1024) {
                setError("Choose a PDF, JPG or PNG up to 10 MB.");
                event.target.value = "";
                return;
              }
              setReport(file.name);
            }}
            type="file"
          />
        </label>
        {report && (
          <p className="font-semibold break-all" role="status">
            Selected: {report}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit">
            <Icon name="spark" size={18} /> Generate demo explanation
          </Button>
          <Button
            kind="outline"
            onClick={() => {
              setError("");
              setReport("MediBridge sample document");
            }}
          >
            Use sample document
          </Button>
        </div>
      </form>
    </>
  );
}
