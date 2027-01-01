"use client";

import { useState, useSyncExternalStore } from "react";
import { Button, card, field } from "../../components/ui/primitives";

const fields = [
  ["nickname", "Preferred name", "text"],
  ["language", "Preferred language", "text"],
  ["blood", "Blood group", "select"],
  ["birth", "Date of birth", "date"],
  ["age", "Age", "number", "years"],
  ["height", "Height", "number", "cm"],
  ["weight", "Weight", "number", "kg"],
];

function readDetails(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return Object.fromEntries(fields.filter(([id]) => typeof saved?.[id] === "string")
      .map(([id]) => [id, saved[id]]));
  } catch {
    return {};
  }
}

function localDate() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function subscribeDate(refresh) {
  window.addEventListener("focus", refresh);
  return () => window.removeEventListener("focus", refresh);
}

function ageFromBirth(birth, today) {
  if (!birth || birth > today) return "";
  return String(Number(today.slice(0, 4)) - Number(birth.slice(0, 4)) -
    Number(today.slice(5) < birth.slice(5)));
}

export default function ProfileDetails({ userId, demo = false }) {
  const key = "medibridge-profile-details:" + userId;
  const [values, setValues] = useState(() => demo ? { language: "Nepali", blood: "O+", height: "165" } : readDetails(key));
  const [included, setIncluded] = useState([]);
  const [message, setMessage] = useState("");
  const today = useSyncExternalStore(subscribeDate, localDate, () => "");
  const details = values.birth ? { ...values, age: ageFromBirth(values.birth, today) } : values;
  const selected = fields.filter(([id]) => included.includes(id) && details[id]?.trim());
  const preview = selected.map(([id, label, , unit]) =>
    label + ": " + details[id].trim() + (unit ? " " + unit : "")).join("\n");

  function save(event) {
    event.preventDefault();
    try {
      localStorage.setItem(key, JSON.stringify(values));
      setMessage("Saved in this browser for this account.");
    } catch {
      setMessage("Could not save details. Check your browser storage settings.");
    }
  }

  function clear() {
    try {
      if (!demo) localStorage.removeItem(key);
      setValues({});
      setIncluded([]);
      setMessage("Details cleared.");
    } catch {
      setMessage("Could not remove the saved details from this browser.");
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(preview);
      setMessage("Selected details copied.");
    } catch {
      setMessage("Select the preview text to copy it manually.");
    }
  }

  return (
    <form className={card + " my-4 grid gap-5 p-5"} onSubmit={demo ? (event) => event.preventDefault() : save}>
      <div>
        <h2 className="text-lg font-extrabold">Personal details <span className="text-sm font-medium text-muted">(optional)</span></h2>
        <p className="mt-1 text-sm text-muted">{demo
          ? "Fictional example. Changes last only while this page is open."
          : "Private by default. Save only on a personal device. These details stay in this browser and are separate from your account profile."}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map(([id, label, type, unit]) => {
          const derived = id === "age" && Boolean(values.birth);
          const props = {
            className: field,
            value: details[id] ?? "",
            onChange: (event) => {
              const value = event.target.value;
              setValues({ ...values, [id]: value, ...(id === "birth" ? { age: "" } : {}) });
              if (!value.trim()) setIncluded(included.filter(item => item !== id));
              setMessage("");
            },
          };
          return (
            <label key={id} className="grid content-start gap-2 font-bold">
              {label}{unit && id !== "age" ? " (" + unit + ")" : ""}
              {type === "select" ? (
                <select {...props}>
                  <option value="">Prefer not to say</option>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(group => <option key={group}>{group}</option>)}
                </select>
              ) : (
                <input {...props} type={type} readOnly={derived} maxLength={60}
                  min={type === "number" ? (id === "age" ? 0 : 0.01) : undefined}
                  max={id === "birth" ? today : undefined}
                  step={unit && id !== "age" ? "any" : undefined} />
              )}
              {id === "age" && <span className="text-xs font-medium text-muted">{derived ? "Calculated from date of birth" : "You can enter age without a birth date."}</span>}
            </label>
          );
        })}
      </div>
      <details className="rounded-xl bg-paper p-4">
        <summary className="cursor-pointer font-bold">Choose details to share</summary>
        <p className="mt-2 text-sm text-muted">Only checked details appear in the preview. Nothing is posted publicly.</p>
        <div className="flex flex-wrap gap-x-5">
          {fields.map(([id, label]) => (
            <label key={id} className="flex min-h-11 items-center gap-2 text-sm font-bold">
              <input type="checkbox" disabled={!details[id]?.trim()} checked={Boolean(details[id]?.trim()) && included.includes(id)}
                onChange={event => {
                  setIncluded(event.target.checked ? [...included, id] : included.filter(item => item !== id));
                  setMessage("");
                }} />
              {label}
            </label>
          ))}
        </div>
        <p className="my-3 rounded-xl bg-white p-3 whitespace-pre-line break-words">{preview || "Select a filled field to preview it here."}</p>
        {!demo && <Button kind="outline" disabled={!preview} onClick={copy}>Copy selected details</Button>}
      </details>
      <div className="flex flex-wrap items-center gap-3">
        {!demo && <Button type="submit">Save on this device</Button>}
        <Button kind="outline" onClick={clear}>Clear details</Button>
        <span role="status" className="text-sm text-muted">{message}</span>
      </div>
    </form>
  );
}
