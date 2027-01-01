"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePortal } from "../../components/providers/portal-store";
import { Button, Empty, card, field } from "../../components/ui/primitives";
import { createClient } from "../../lib/supabase/client";
import { visitTime } from "../../lib/visit";

const steps = {
  Requested: ["Assign to me", "Assigned"],
  Assigned: ["Mark en route", "En route"],
  "En route": ["Mark arrived", "Arrived"],
  Arrived: ["Complete trip", "Completed"],
};

export default function Transport({ view, vehicle, point, onChange }) {
  const { me, onlineNow } = usePortal();
  const signedIn = Boolean(me);
  const patient = view === "patient";
  const Title = patient ? "h2" : "h1";
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState(false);
  const lock = useRef(false);
  const generation = useRef(0);

  const refresh = useCallback(async () => {
    const ticket = ++generation.current;
    try {
      const { data, error } = await createClient().from("ambulance_bookings")
        .select("id, status, stage, updated_at, created_at, patient_phone, pickup_latitude, pickup_longitude, ambulances(name, phone)")
        .order("created_at", { ascending: false });
      if (ticket !== generation.current) return;
      setLoadError(Boolean(error));
      if (!error) setRows(data);
    } catch {
      if (ticket === generation.current) setLoadError(true);
    }
  }, []);

  useEffect(() => {
    if (!signedIn || !onlineNow) return;
    const update = () => {
      if (!document.hidden && !lock.current) void refresh();
    };
    update();
    const interval = setInterval(update, 20000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
    };
  }, [refresh, me?.id, onlineNow, signedIn]);

  async function save(row, action, phone) {
    if (lock.current || !me || !onlineNow) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const table = createClient().from("ambulance_bookings");
      const update = action === "Cancelled" || action === "Completed" ? { status: action } : { stage: action };
      const query = row
        ? table.update(update).eq("id", row.id).eq("status", "Booked").eq("stage", row.stage)
        : table.insert({ patient_id: me.id, ambulance_id: vehicle.id, patient_phone: phone,
          pickup_latitude: point.lat, pickup_longitude: point.lng });
      const { data, error } = await query.select("id").single();
      if (error || !data) {
        setError(error?.code === "23505" ? "This vehicle or your account already has an open request."
          : "Could not confirm this change. Check the refreshed list before retrying. Call 102 for emergencies.");
      } else {
        setNotice(row ? "Request updated to " + action + "." : "Request recorded. Waiting for staff to accept it. No dispatch confirmed.");
      }
      await refresh();
      onChange?.();
    } catch {
      setError("Connection interrupted. Refresh to check the request before retrying. Call 102 for emergencies.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  const active = rows?.filter(row => row.status === "Booked") ?? [];
  const visible = (rows ?? []).filter(row => {
    if (view === "requests") return row.status === "Booked" && row.stage === "Requested";
    if (view === "tracking") return row.stage !== "Requested";
    if (view === "dashboard") return row.status === "Booked";
    return true;
  });
  const disabled = busy || !onlineNow || loadError || !rows;
  return (
    <section className={card + " mb-4 grid gap-4 p-4"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Title className="text-xl font-extrabold">{patient ? "Transport requests" :
          view === "requests" ? "Waiting for assignment" : view === "tracking" ? "My assigned trips" : "Open requests and my trips"}</Title>
        <Button disabled={busy || !onlineNow} kind="outline" onClick={async () => {
          setBusy(true);
          try { await refresh(); } finally { setBusy(false); }
        }}>Refresh</Button>
      </div>
      <p className="max-w-3xl text-sm">Status updates every 20 seconds while this page is open. No live vehicle tracking.
        {patient ? " A request does not guarantee pickup." : " Contact the crew and patient directly. Only record confirmed changes. This app does not send a vehicle."}
        {" "}<a className="font-bold underline" href="tel:102">Call 102</a> for emergencies.</p>
      {!onlineNow && <p role="alert">Offline. Status may be out of date.</p>}
      {loadError && <p role="alert">Could not refresh requests. Status may be out of date. Try Refresh.</p>}
      {busy && <p role="status">Updating…</p>}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      {patient && vehicle && !active.length && (
        <form key={vehicle.id + ":" + point?.lat + ":" + point?.lng} className="grid max-w-xl gap-3"
          onSubmit={event => {
            event.preventDefault();
            const phone = new FormData(event.currentTarget).get("phone").trim();
            if (!/^[0-9()+ -]{5,20}$/.test(phone) || phone.replace(/\D/g, "").length < 5) {
              setError("Enter a phone number with at least five digits.");
              return;
            }
            if (point && !disabled) void save(null, "Requested", phone);
          }}>
          <h3 className="font-bold">Request {vehicle.name}</h3>
          <p>{point ? "Pickup point " + point.lat.toFixed(5) + ", " + point.lng.toFixed(5) : "Choose a pickup on the map or use your current location."}</p>
          <label>Contact phone<input type="tel" name="phone" className={field} required maxLength={20} autoComplete="tel" /></label>
          <label><input type="checkbox" required /> I confirm this pickup point and agree to store and share it and my phone number with emergency staff and administrators.</label>
          <Button type="submit" disabled={disabled || !point}>Submit transport request</Button>
        </form>
      )}
      {!rows && onlineNow && !loadError && <p role="status">Loading requests…</p>}
      {rows && !loadError && !visible.length && <Empty>No requests to show.</Empty>}
      <div className="grid gap-3 xl:grid-cols-2">
        {visible.map(row => {
          const open = row.status === "Booked";
          const step = steps[row.stage];
          return <article className="grid content-start gap-2 rounded-xl border border-line p-4" key={row.id}>
            <h3 className="font-extrabold">{row.ambulances?.name} · {open ? row.stage : row.status}</h3>
            <p className="text-sm">Submitted {visitTime(row.created_at)}{row.updated_at && <> · Updated {visitTime(row.updated_at)}</>}</p>
            <p>Pickup {row.pickup_latitude.toFixed(5)}, {row.pickup_longitude.toFixed(5)}</p>
            <p>Contact {row.patient_phone} · Vehicle {row.ambulances?.phone}</p>
            {open && <div className="flex flex-wrap gap-2">
              {!patient && step && <Button disabled={disabled} onClick={() => save(row, step[1])}>{step[0]}</Button>}
              {(patient || row.stage !== "Requested") && <Button disabled={disabled} kind="outline"
                onClick={() => {
                  if (window.confirm("Cancel this request? Also call the service if a crew is already on the way.")) void save(row, "Cancelled");
                }}>Cancel request</Button>}
            </div>}
          </article>;
        })}
      </div>
    </section>
  );
}
