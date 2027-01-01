"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Empty, Tile, card, field } from "../../../components/ui/primitives";
import { createClient } from "../../../lib/supabase/client";

const AmbulanceMap = dynamic(() => import("../../../components/map/ambulance-map"), {
  ssr: false,
  loading: () => (
    <p className="grid h-full place-items-center p-4 text-muted">Loading the map…</p>
  ),
});

const FIELDS =
  "id, name, driver_name, number_plate, area, phone, base_latitude, base_longitude, available";

const PHONE = /^[0-9()+ -]{5,20}$/;

function FleetField({ label, children, className = "" }) {
  return (
    <label className={`grid gap-2 text-sm font-bold ${className}`}>
      {label}
      {children}
    </label>
  );
}

// The database writes its own sentences for the rules it enforces; anything else
// stays generic rather than showing a driver or a query to an admin.
function messageFor(error) {
  if (!error) return "Something went wrong. Please try again.";
  if (error.code === "42501") return "Only admins can change the ambulance fleet.";
  if (error.code === "23514" || error.code === "check_violation") return error.message;
  if (/failed to fetch|network/i.test(error.message ?? "")) {
    return "No connection. Check your network and try again.";
  }

  return "The ambulance could not be saved. Please try again.";
}

export default function AmbulanceFleet() {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [point, setPoint] = useState(null);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [query, setQuery] = useState("");
  const [tileFailed, setTileFailed] = useState(false);

  const busy = Boolean(saving || togglingId || removingId);
  const load = useCallback(async () => {
    setStatus("loading");
    const { data, error } = await createClient().from("ambulances").select(FIELDS).order("name");

    if (error) {
      setLoadError("The fleet could not be loaded. Try again in a moment.");
      setStatus("error");
      return;
    }

    setRows(data ?? []);
    setStatus("ready");
  }, []);

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, [load]);

  const editing = rows.find((row) => row.id === editingId) ?? null;

  const placed = useMemo(
    () => rows.filter((row) => row.base_latitude != null && row.base_longitude != null),
    [rows],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;

    return rows.filter((row) =>
      [row.name, row.area, row.driver_name, row.number_plate, row.phone]
        .some((value) => String(value ?? "").toLowerCase().includes(needle)),
    );
  }, [query, rows]);

  function edit(row) {
    setEditingId(row.id);
    setPoint(
      row.base_latitude != null && row.base_longitude != null
        ? { lat: row.base_latitude, lng: row.base_longitude }
        : null,
    );
    setFeedback(null);
    setConfirmId(null);
    window.scrollTo({ top: 0 });
  }

  function startNew() {
    setEditingId(null);
    setPoint(null);
    setFeedback(null);
    setConfirmId(null);
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;

    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const area = String(data.get("area") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();

    if (!name) return setFeedback({ type: "error", message: "Enter the service name." });
    if (!area) return setFeedback({ type: "error", message: "Enter the area this vehicle covers." });
    if (!PHONE.test(phone) || phone.replace(/\D/g, "").length < 5) {
      return setFeedback({
        type: "error",
        message: "Enter a phone number of 5 to 20 digits, spaces, or () + -.",
      });
    }

    setSaving(true);
    setFeedback(null);

    const { error } = await createClient().rpc("save_ambulance", {
      p_id: editingId,
      p_name: name,
      p_driver: String(data.get("driver") ?? "").trim(),
      p_plate: String(data.get("plate") ?? "").trim(),
      p_area: area,
      p_phone: phone,
      p_latitude: point?.lat ?? null,
      p_longitude: point?.lng ?? null,
      p_available: data.get("available") === "on",
    });

    if (error) {
      setFeedback({ type: "error", message: messageFor(error) });
      setSaving(false);
      return;
    }

    await load();
    if (!editingId) event.target.reset();
    startNew();
    setFeedback({ type: "success", message: editingId ? "Ambulance updated." : "Ambulance added." });
    setSaving(false);
  }

  async function toggleAvailable(row) {
    if (busy) return;
    setTogglingId(row.id);
    setFeedback(null);

    const { error } = await createClient().rpc("save_ambulance", {
      p_id: row.id,
      p_name: row.name,
      p_driver: row.driver_name,
      p_plate: row.number_plate,
      p_area: row.area,
      p_phone: row.phone,
      p_latitude: row.base_latitude,
      p_longitude: row.base_longitude,
      p_available: !row.available,
    });

    if (error) {
      setFeedback({ type: "error", message: messageFor(error) });
    } else {
      await load();
      setFeedback({
        type: "success",
        message: row.available ? `${row.name} is not available.` : `${row.name} is available.`,
      });
    }

    setTogglingId(null);
  }

  async function remove(row) {
    if (busy) return;
    setRemovingId(row.id);
    setFeedback(null);

    const { error } = await createClient().rpc("delete_ambulance", { p_id: row.id });

    if (error) {
      setFeedback({ type: "error", message: messageFor(error) });
    } else {
      if (editingId === row.id) startNew();
      await load();
      setFeedback({ type: "success", message: `${row.name} removed.` });
    }

    setRemovingId(null);
    setConfirmId(null);
  }

  const availableCount = rows.filter((row) => row.available).length;

  return (
    <div className="grid gap-6">
      <section className={`${card} grid gap-5 p-5 sm:p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold">
              {editing ? `Edit ${editing.name}` : "Add an ambulance"}
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">
              Patients see the name, area, phone and base location. The base point is
              where the vehicle is kept — it is not live tracking.
            </p>
          </div>
          {editing && (
            <Button disabled={busy} kind="outline" onClick={startNew}>
              Cancel editing
            </Button>
          )}
        </div>

        <form className="grid gap-4" key={editing?.id ?? "new"} onSubmit={save}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FleetField label="Service name">
              <input
                className={field}
                defaultValue={editing?.name ?? ""}
                maxLength={120}
                name="name"
                placeholder="For example, Patan Ambulance Service"
                required
              />
            </FleetField>
            <FleetField label="Area covered">
              <input
                className={field}
                defaultValue={editing?.area ?? ""}
                maxLength={120}
                name="area"
                placeholder="For example, Patan, Lalitpur"
                required
              />
            </FleetField>
            <FleetField label="Phone">
              <input
                className={field}
                defaultValue={editing?.phone ?? ""}
                maxLength={20}
                name="phone"
                placeholder="Published number"
                required
                type="tel"
              />
            </FleetField>
            <FleetField label="Driver (optional)">
              <input
                className={field}
                defaultValue={editing?.driver_name ?? ""}
                maxLength={120}
                name="driver"
              />
            </FleetField>
            <FleetField label="Number plate (optional)">
              <input
                className={field}
                defaultValue={editing?.number_plate ?? ""}
                maxLength={30}
                name="plate"
              />
            </FleetField>
            <label className="flex min-h-12 items-center gap-3 self-end rounded-xl bg-paper px-3 text-sm font-semibold">
              <input
                className="size-4 accent-[#176b67]"
                defaultChecked={editing ? editing.available : true}
                name="available"
                type="checkbox"
              />
              Available to book
            </label>
          </div>

          <div className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold">
                Base location
                {point ? ` · ${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}` : " · not set"}
              </span>
              <div className="flex flex-wrap gap-2">
                {point && (
                  <Button kind="outline" onClick={() => setPoint(null)} type="button">
                    Clear point
                  </Button>
                )}
                <span className="self-center text-xs text-muted">
                  {point ? "Tap the map to move it" : "Tap the map to set it"}
                </span>
              </div>
            </div>
            <div className={`${card} relative isolate z-0 overflow-hidden`}>
              <div className="h-[280px] w-full">
                <AmbulanceMap
                  markers={placed}
                  onPick={(next) => setPoint(next)}
                  onSelect={(id) => {
                    const row = rows.find((item) => item.id === id);
                    if (row) edit(row);
                  }}
                  onTileError={() => setTileFailed(true)}
                  origin={point}
                  selectedId={editingId}
                />
              </div>
            </div>
            {tileFailed && (
              <p className="text-sm font-semibold" role="status">
                Some map tiles did not load. You can still type the location later —
                nothing here depends on the map.
              </p>
            )}
          </div>

          {feedback && (
            <p
              className={`rounded-xl p-3 text-sm ${
                feedback.type === "error" ? "bg-[#ffe2ec]" : "bg-[#d6faf2]"
              }`}
              role={feedback.type === "error" ? "alert" : "status"}
            >
              {feedback.message}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button disabled={busy} type="submit">
              {saving ? "Saving…" : editing ? "Save changes" : "Add ambulance"}
            </Button>
            <span className="text-xs text-muted">
              Only admins can change this list.
            </span>
          </div>
        </form>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          ["Vehicles", rows.length],
          ["Available", availableCount],
          ["Not available", rows.length - availableCount],
        ].map(([label, value]) => (
          <div className={`${card} p-4`} key={label}>
            <p className="text-sm font-semibold text-muted">{label}</p>
            <p className="mt-1 text-2xl font-extrabold">{value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold">Fleet</h2>
            <p className="mt-1 text-sm text-muted">
              {placed.length} of {rows.length} with a base location on the map.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="grid w-full gap-1 text-sm font-semibold sm:max-w-sm">
              Search the fleet
              <input
                className={field}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Name, area, driver or plate"
                type="search"
                value={query}
              />
            </label>
            <Button disabled={status === "loading"} kind="outline" onClick={load}>
              {status === "loading" ? "Refreshing…" : "Refresh"}
            </Button>
          </div>
        </div>

        {status === "error" && (
          <div className={`${card} grid justify-items-start gap-3 p-5`} role="alert">
            <p>{loadError}</p>
            <Button kind="outline" onClick={load}>
              Try again
            </Button>
          </div>
        )}

        {status === "ready" && visible.length === 0 && (
          <Empty>
            {rows.length
              ? "No vehicles match this search."
              : "No ambulances yet. Add the first one above."}
          </Empty>
        )}

        <div className="grid gap-4 xl:grid-cols-2">
          {visible.map((row) => (
            <article className={`${card} grid content-start gap-4 p-5`} key={row.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Tile icon="ambulance" tone={row.available ? "bg-rose" : "bg-mist"} />
                  <div className="min-w-0">
                    <h3 className="break-words text-lg font-extrabold">{row.name}</h3>
                    <p className="text-sm font-semibold text-muted">{row.area}</p>
                  </div>
                </div>
                <Badge tone={row.available ? "mint" : "neutral"}>
                  {row.available ? "Available" : "Not available"}
                </Badge>
              </div>

              <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted">Phone</dt>
                  <dd className="font-semibold">{row.phone}</dd>
                </div>
                <div>
                  <dt className="text-muted">Driver</dt>
                  <dd className="font-semibold">{row.driver_name || "Not recorded"}</dd>
                </div>
                <div>
                  <dt className="text-muted">Number plate</dt>
                  <dd className="font-semibold">{row.number_plate || "Not recorded"}</dd>
                </div>
                <div>
                  <dt className="text-muted">Base location</dt>
                  <dd className="font-semibold">
                    {row.base_latitude != null
                      ? `${row.base_latitude.toFixed(4)}, ${row.base_longitude.toFixed(4)}`
                      : "Not set — listed without a marker"}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                <Button disabled={busy} kind="outline" onClick={() => edit(row)}>
                  Edit
                </Button>
                <Button
                  disabled={busy}
                  kind="outline"
                  onClick={() => toggleAvailable(row)}
                >
                  {togglingId === row.id
                    ? "Saving…"
                    : row.available
                      ? "Switch to not available"
                      : "Switch to available"}
                </Button>
                {confirmId === row.id ? (
                  <>
                    <Button disabled={busy} onClick={() => remove(row)}>
                      {removingId === row.id ? "Removing…" : "Yes, remove it"}
                    </Button>
                    <Button kind="outline" onClick={() => setConfirmId(null)}>
                      Keep it
                    </Button>
                  </>
                ) : (
                  <Button disabled={busy} kind="outline" onClick={() => setConfirmId(row.id)}>
                    Remove
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
