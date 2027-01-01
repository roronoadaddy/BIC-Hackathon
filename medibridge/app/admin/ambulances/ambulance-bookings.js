"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Empty, card } from "../../../components/ui/primitives";
import { createClient } from "../../../lib/supabase/client";
import { visitTime } from "../../../lib/visit";

const FIELDS =
  "id, status, stage, created_at, closed_at, patient_phone, pickup_latitude, pickup_longitude, " +
  "ambulances (name, phone), profiles!patient_id (full_name)";

const FILTERS = ["Active", "Completed", "Cancelled", "All"];
const TONES = { Booked: "blue", Completed: "mint", Cancelled: "neutral" };
const LABELS = { Booked: "Booked", Completed: "Completed", Cancelled: "Cancelled" };

function messageFor(error) {
  if (!error) return "Something went wrong. Please try again.";
  if (error.code === "42501") return "Only admins can change a booking.";
  if (/failed to fetch|network/i.test(error.message ?? "")) {
    return "No connection. Check your network and try again.";
  }

  return "The booking could not be updated. Please try again.";
}

function Point({ latitude, longitude }) {
  if (latitude == null || longitude == null) return <span>Not recorded</span>;

  // Coordinates only: the pickup point is a patient's location, so it is never
  // put into a link or a third-party URL.
  return <span>{latitude.toFixed(5)}, {longitude.toFixed(5)}</span>;
}

export default function AmbulanceBookings() {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState("Active");
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const load = useCallback(async () => {
    setStatus("loading");
    const { data, error } = await createClient()
      .from("ambulance_bookings")
      .select(FIELDS)
      .order("created_at", { ascending: false });

    if (error) {
      setLoadError("Bookings could not be loaded. Try again in a moment.");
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

  const counts = useMemo(
    () => ({
      Active: rows.filter((row) => row.status === "Booked").length,
      Completed: rows.filter((row) => row.status === "Completed").length,
      Cancelled: rows.filter((row) => row.status === "Cancelled").length,
      All: rows.length,
    }),
    [rows],
  );

  const visible = useMemo(() => {
    const matching =
      filter === "All" ? rows : rows.filter((row) => row.status === (filter === "Active" ? "Booked" : filter));

    // An open booking is the one that needs a decision, so it sits on top;
    // closed bookings fall back to newest first.
    return [...matching].sort((a, b) => {
      if (a.status === "Booked" && b.status !== "Booked") return -1;
      if (b.status === "Booked" && a.status !== "Booked") return 1;

      return b.created_at.localeCompare(a.created_at);
    });
  }, [filter, rows]);

  async function close(booking, nextStatus) {
    if (busyId) return;
    setBusyId(booking.id);
    setFeedback(null);

    const { data, error } = await createClient()
      .from("ambulance_bookings")
      .update({ status: nextStatus })
      .eq("id", booking.id).eq("status", "Booked").eq("stage", booking.stage)
      .select("id");

    if (error) {
      setFeedback({ type: "error", message: messageFor(error) });
    } else if (!data?.length) {
      setFeedback({
        type: "error",
        message: "That booking was already closed. Refresh to see its current status.",
      });
    } else {
      await load();
      setFeedback({
        type: "success",
        message: nextStatus === "Completed" ? "Booking completed." : "Booking cancelled.",
      });
    }

    setBusyId(null);
  }

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Bookings</h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">
            Everything patients asked for. A booked vehicle stays busy until you complete
            or cancel the booking, then it frees up unless you switched it off.
          </p>
        </div>
        <Button disabled={status === "loading"} kind="outline" onClick={load}>
          {status === "loading" ? "Refreshing…" : "Refresh"}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <button
            aria-pressed={filter === option}
            className={`${card} min-h-11 px-3 font-bold aria-pressed:bg-mist`}
            key={option}
            onClick={() => setFilter(option)}
            type="button"
          >
            {option} <span className="text-muted">({counts[option]})</span>
          </button>
        ))}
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

      {status === "error" && (
        <div className={`${card} grid justify-items-start gap-3 p-5`} role="alert">
          <p>{loadError}</p>
          <Button kind="outline" onClick={load}>
            Try again
          </Button>
        </div>
      )}

      {status === "loading" && (
        <p className={`${card} p-5 text-muted`} role="status">
          Loading bookings…
        </p>
      )}

      {status === "ready" && visible.length === 0 && (
        <Empty>
          {rows.length === 0
            ? "No bookings yet. They appear here as soon as a patient books."
            : `No ${filter.toLowerCase()} bookings.`}
        </Empty>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        {visible.map((booking) => (
          <article className={`${card} grid content-start gap-4 p-5`} key={booking.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="break-words text-lg font-extrabold">
                  {booking.profiles?.full_name || "Patient"}
                </h3>
                <p className="text-sm font-semibold text-muted">
                  {booking.ambulances?.name || "Ambulance removed"}
                </p>
              </div>
              <Badge tone={TONES[booking.status] ?? "neutral"}>
                {booking.status === "Booked" ? booking.stage : LABELS[booking.status] ?? booking.status}
              </Badge>
            </div>

            <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Patient phone</dt>
                <dd className="font-semibold">
                  <a className="text-deep hover:underline" href={`tel:${booking.patient_phone}`}>
                    {booking.patient_phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-muted">Ambulance phone</dt>
                <dd className="font-semibold">
                  {booking.ambulances?.phone ? (
                    <a className="text-deep hover:underline" href={`tel:${booking.ambulances.phone}`}>
                      {booking.ambulances.phone}
                    </a>
                  ) : (
                    "Not recorded"
                  )}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted">Pickup point</dt>
                <dd className="font-semibold">
                  <Point latitude={booking.pickup_latitude} longitude={booking.pickup_longitude} />
                </dd>
              </div>
              <div>
                <dt className="text-muted">Booked</dt>
                <dd className="font-semibold">{visitTime(booking.created_at)} · Nepal time</dd>
              </div>
              <div>
                <dt className="text-muted">Closed</dt>
                <dd className="font-semibold">
                  {booking.closed_at ? `${visitTime(booking.closed_at)} · Nepal time` : "Still open"}
                </dd>
              </div>
            </dl>

            {booking.status === "Booked" ? (
              <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                <Button disabled={Boolean(busyId)} onClick={() => close(booking, "Completed")}>
                  {busyId === booking.id ? "Saving…" : "Complete"}
                </Button>
                <Button
                  disabled={Boolean(busyId)}
                  kind="outline"
                  onClick={() => close(booking, "Cancelled")}
                >
                  Cancel booking
                </Button>
              </div>
            ) : (
              <p className="border-t border-line pt-3 text-sm text-muted">
                This request is closed. Check the fleet for current availability.
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
