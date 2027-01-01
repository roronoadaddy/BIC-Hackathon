"use client";

import { useEffect, useState } from "react";
import SignOutButton, { SessionButton } from "../../components/shared/sign-out-button";
import { Button, Heading, card, field } from "../../components/ui/primitives";

const sessionStyle = "inline-flex min-h-12 items-center gap-2 rounded-xl border border-line px-4 font-bold hover:bg-rose-soft";
const panel = card + " grid gap-4 p-5 sm:p-6";

export default function Settings() {
  return (
    <SettingsPage>
      <SignOutButton className={sessionStyle} />
    </SettingsPage>
  );
}

export function DemoSettings() {
  return <SettingsPage demo><SessionButton className={sessionStyle} /></SettingsPage>;
}

function SettingsPage({ children, demo }) {
  return (
    <>
      <Heading title="Settings" />
      <div className="grid max-w-3xl gap-5">
        <section className={panel}>
          <h2 className="text-lg font-extrabold">{demo ? "Demo session" : "Session"}</h2>
          <div className="flex flex-wrap gap-3">{children}</div>
        </section>
        <BrowserData />
        <Permissions />
        <CopyrightClaim />
      </div>
    </>
  );
}

function BrowserData() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function clear(action) {
    const cookies = action === "cookies";
    if (cookies && !window.confirm("Clear this site's cookies? This signs you out of any active MediBridge account in this browser.")) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/site-data", {
        method: "POST",
        headers: { "X-MediBridge-Clear": action },
      });
      if (response.status !== 204) throw new Error();
      if (cookies) {
        window.location.replace("/");
        return;
      }
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(key => caches.delete(key)));
      }
      setMessage("Site caches cleared. Browser cache clearing depends on browser support.");
    } catch {
      setMessage(`Could not finish clearing ${action}. Check your connection or use your browser’s site settings.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={panel}>
      <h2 className="text-lg font-extrabold">Browser data</h2>
      <p className="text-muted">Clear cached files for this site or remove its cookies. Clearing cookies signs you out on this browser.</p>
      <div className="flex flex-wrap gap-3">
        <Button kind="outline" disabled={busy} onClick={() => clear("cache")}>Clear cache</Button>
        <Button kind="outline" disabled={busy} onClick={() => clear("cookies")}>Clear cookies</Button>
      </div>
      {message && <p role="status">{message}</p>}
    </section>
  );
}

const permissions = [
  ["geolocation", "Location"],
  ["camera", "Camera"],
  ["microphone", "Microphone"],
  ["notifications", "Notifications"],
];

function Permissions() {
  const [states, setStates] = useState({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    for (const [name] of permissions) {
      const update = value => {
        if (!signal.aborted) setStates(previous => ({ ...previous, [name]: value }));
      };
      async function observe() {
        try {
          const status = await navigator.permissions.query({ name });
          update(status.state);
          status.addEventListener("change", () => update(status.state), { signal });
        } catch {
          update("browser settings");
        }
      }
      observe();
    }
    return () => controller.abort();
  }, []);

  async function request(name, label) {
    setPending(name);
    setMessage("");
    try {
      if (name === "geolocation") {
        await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(
          () => resolve(), reject, { timeout: 10000 },
        ));
      } else if (name === "notifications") {
        if (await Notification.requestPermission() !== "granted") throw new Error();
      } else {
        const stream = await navigator.mediaDevices.getUserMedia({ video: name === "camera", audio: name === "microphone" });
        stream.getTracks().forEach(track => track.stop());
      }
      setMessage(`${label} access granted.`);
    } catch {
      setMessage(`Could not enable ${label.toLowerCase()}. Check this site's browser permissions.`);
    } finally {
      setPending("");
    }
  }

  return (
    <section className={panel}>
      <h2 className="text-lg font-extrabold">Manage permissions</h2>
      <p className="text-muted">To block or reset access, open the site controls beside the address bar and choose Permissions. Requesting camera or microphone access briefly activates the device.</p>
      {permissions.map(([name, label]) => (
        <div className="flex items-center justify-between gap-2 border-t border-line pt-3" key={name}>
          <span className="font-bold">{label}</span>
          {states[name] === "prompt" ? (
            <Button kind="outline" disabled={!!pending} onClick={() => request(name, label)} aria-label={`Request ${label} access`}>
              {pending === name ? "Waiting…" : "Request access"}
            </Button>
          ) : <span className="capitalize text-muted">{states[name] ?? "Checking…"}</span>}
        </div>
      ))}
      {message && <p role="status">{message}</p>}
    </section>
  );
}

function CopyrightClaim() {
  const recipient = process.env.NEXT_PUBLIC_COPYRIGHT_EMAIL || "";
  function prepare(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body = Array.from(data, ([label, value]) => `${label}: ${value.trim()}`).join("\n\n");
    if (event.nativeEvent.submitter?.value === "email") {
      window.location.href = `mailto:${recipient}?subject=MediBridge%20copyright%20claim&body=${encodeURIComponent(body)}`;
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([body], { type: "text/plain;charset=utf-8" }));
    link.download = "medibridge-copyright-claim.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <details className={card + " p-5 sm:p-6"}>
      <summary className="cursor-pointer text-lg font-extrabold">Copyright claims</summary>
      <form className="mt-4 grid gap-4" onSubmit={prepare}>
        <p className="text-muted">Prepare a claim to share with the site administrator. Downloads stay on your device. Leave out patient information.</p>
        <label className="grid gap-2 font-bold">Your email<input className={field} name="Contact" type="email" required /></label>
        <label className="grid gap-2 font-bold">Page containing the material<input className={field} name="Page" type="url" required /></label>
        <label className="grid gap-2 font-bold">Describe the original work and your rights<textarea className={field} name="Description" rows={4} required /></label>
        <div className="flex flex-wrap gap-3">
          <Button type="submit">Download claim</Button>
          <Button type="submit" kind="outline" value="email">Open email draft</Button>
        </div>
        {!recipient && <p className="text-sm text-muted">Add the site administrator’s address in your email app before sending.</p>}
      </form>
    </details>
  );
}
