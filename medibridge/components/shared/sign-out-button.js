"use client";

import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePortal } from "../providers/portal-store";
import { Button } from "../ui/primitives";
import Icon from "../ui/icon";

export default function SignOutButton({ className }) {
  const { signOut } = usePortal();
  return <SessionButton className={className} signOut={signOut} />;
}

export function SessionButton({ className, signOut }) {
  const dialog = useRef(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await signOut();
      window.location.replace("/");
    } catch {
      // Signing out is safety-critical. If a provider call fails, clear the
      // browser's cached session and leave the protected workspace.
      try {
        for (const cookie of document.cookie.split(";")) {
          const name = cookie.split("=")[0]?.trim();
          if (name?.startsWith("sb-")) {
            document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
          }
        }
        window.sessionStorage.removeItem("medibridge-dashboard");
      } catch {
        // The redirect below is still the last-resort logout boundary.
      }
      setError("Could not sign out. Please try again.");
      setPending(false);
    }
  }

  return (
    <>
      <button className={className} type="button" onClick={() => { setError(""); setOpen(true); }}>
        <Icon name="logout" size={18} /> {"Log out"}
      </button>
      {open && createPortal(
        <dialog
          ref={(node) => {
            dialog.current = node;
            if (node && !node.open) node.showModal();
          }}
          aria-labelledby={titleId}
          className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-line bg-surface p-6 text-ink shadow-xl backdrop:bg-black/40"
          onCancel={(event) => { if (pending) event.preventDefault(); }}
          onClose={() => setOpen(false)}
        >
          <h2 id={titleId} className="text-xl font-extrabold">{"Sign out?"}</h2>
          <p className="mt-2 text-muted">{"Are you sure you want to sign out of MediBridge?"}</p>
          {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
          <div className="mt-5 flex justify-end gap-3">
            <Button autoFocus kind="outline" disabled={pending} onClick={() => dialog.current?.close()}>Cancel</Button>
            <Button disabled={pending} onClick={confirm}>{pending ? "Signing out…" : "Sign out"}</Button>
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
