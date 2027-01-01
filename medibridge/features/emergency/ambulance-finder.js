"use client";

import Transport from "./transport";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../components/ui/icon";
import { Badge, Button, Empty, card, field } from "../../components/ui/primitives";
import { usePortal } from "../../components/providers/portal-store";
import { createClient } from "../../lib/supabase/client";
import "./emergency.css";

// Leaflet touches window and document, so it never renders on the server.
const AmbulanceMap = dynamic(() => import("../../components/map/ambulance-map"), {
  ssr: false,
  loading: () => (
    <p className="grid h-full place-items-center p-4 text-muted">Loading the map…</p>
  ),
});


const NOTE_UNSUPPORTED =
  "This device does not share a location, so the list is in name order. Tap the map to set a point.";
const NOTE_DENIED =
  "Location is off, so the list is in name order. You can still call anyone below, or tap the map to set a point.";
const NOTE_FAILED =
  "We could not read your location. The list still works — tap the map to set a point.";

function metresBetween(from, to) {
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const earth = 6371000;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLng / 2) ** 2;

  return 2 * earth * Math.asin(Math.sqrt(h));
}

function formatDistance(metres) {
  return metres < 950
    ? `${Math.round(metres / 10) * 10} m`
    : `${(metres / 1000).toFixed(1)} km`;
}

function Availability({ available }) {
  return (
    <Badge tone={available ? "mint" : "neutral"}>
      {available ? "Available" : "Not available"}
    </Badge>
  );
}

export default function AmbulanceFinder() {
  const { onlineNow } = usePortal();
  const [ambulances, setAmbulances] = useState([]);
  const [status, setStatus] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const [origin, setOrigin] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [tileFailed, setTileFailed] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [requestId, setRequestId] = useState(null);
  const requests = useRef(null);
  const cards = useRef(new Map());

  const load = useCallback(async () => {
    setStatus("loading");
    const supabase = createClient();
    const { data, error } = await supabase
      .rpc("ambulance_directory")
      .order("name");

    if (error) {
      setLoadError("We could not load the ambulance list. Try again in a moment.");
      setStatus("error");
      return;
    }

    setAmbulances((data ?? []).map(row => ({ ...row, available: row.available && !row.booked })));
    setStatus("ready");
  }, []);

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, [load]);

  const askLocation = useCallback(async () => {
    if (!("geolocation" in navigator)) {
      setLocationNote(NOTE_UNSUPPORTED);
      return;
    }

    setLocating(true);

    try {
      const position = await new Promise((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          maximumAge: 30000,
          timeout: 10000,
        }),
      );
      setOrigin({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
      });
      setLocationNote("");
    } catch (error) {
      // 1 is PERMISSION_DENIED; everything else is a failed fix.
      setLocationNote(error?.code === 1 ? NOTE_DENIED : NOTE_FAILED);
    } finally {
      setLocating(false);
    }
  }, []);

  // The prompt appears on arrival, because this page exists for someone who
  // needs an ambulance now. The line above the list says why, and denial is a
  // supported state rather than an error.
  useEffect(() => {
    (async () => {
      await askLocation();
    })();
  }, [askLocation]);

  // Read-only: used for scroll and glide behaviour, never for markup.
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event) => setReduced(event.matches);
    media.addEventListener("change", onChange);

    return () => media.removeEventListener("change", onChange);
  }, []);

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matching = needle
      ? ambulances.filter((item) => `${item.name} ${item.area}`.toLowerCase().includes(needle))
      : ambulances;

    return matching
      .map((item) => {
        const placed = item.base_latitude != null && item.base_longitude != null;
        const metres = placed && origin
          ? metresBetween(origin, { lat: item.base_latitude, lng: item.base_longitude })
          : null;

        return { ...item, placed, metres, distanceLabel: metres == null ? "" : formatDistance(metres) };
      })
      .sort((a, b) => {
        if (a.metres != null && b.metres != null) return a.metres - b.metres;
        if (a.metres != null) return -1;
        if (b.metres != null) return 1;

        return a.name.localeCompare(b.name);
      });
  }, [ambulances, origin, query]);

  const markers = useMemo(
    () => list.filter((item) => item.placed),
    [list],
  );

  const showOnMap = useCallback(
    (id) => {
      setSelected(id);
      cards.current.get(id)?.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "nearest",
      });
    },
    [reduced],
  );

  const handleTileError = useCallback(() => setTileFailed(true), []);
  const approx = origin?.accuracy > 500;

  return (
    <>
      <h1 className="sr-only">Emergency assistance</h1>
      <section className="mb-4 grid gap-2 rounded-2xl border border-rose bg-[#ffe2ec] p-4 sm:p-5">
        <Button className="min-h-14 w-full text-[15px]" href="tel:102" kind="danger">
          <Icon name="ambulance" size={19} /> Call 102 Ambulance
        </Button>
        <p className="text-sm font-semibold">
          Call 102 first if someone is unconscious, struggling to breathe, or bleeding
          heavily. Do not wait for a request to be answered.
        </p>
      </section>

      <section className={`${card} mb-4 grid gap-3 p-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold">
            {origin ? "Sorted by distance from you" : "Sorted by name"}
            {approx && " · approximate location"}
          </p>
          <Button
            disabled={locating}
            kind="outline"
            onClick={() => {
              setSelected(null);
              askLocation();
            }}
          >
            {locating ? "Finding you…" : "Recentre on me"}
          </Button>
        </div>
        <p className="text-sm text-muted">
          Your location sorts nearby services. Map tiles are supplied by OpenStreetMap. Your pickup point is saved with your request only after you confirm.{" "}
          {approx && `Your fix is accurate to about ${Math.round(origin.accuracy / 1000)} km.`}
        </p>
        {locationNote && (
          <p className="text-sm font-semibold" role="status">
            {locationNote}
          </p>
        )}
        {!onlineNow && (
          <p className="text-sm font-semibold" role="status">
            You are offline. The list below still works; map tiles may not load.
          </p>
        )}
        <label className="grid gap-2 font-bold">
          Search by name or area
          <input
            className={field}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. Patan or Teaching Hospital"
            type="search"
            value={query}
          />
        </label>
      </section>

      <div ref={requests} tabIndex={-1}>
        <Transport view="patient" vehicle={ambulances.find(row => row.id === requestId && row.available)}
          point={origin} onChange={() => { setRequestId(null); void load(); }} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="order-2 grid content-start gap-3 lg:order-1">
          {status === "loading" && (
            <p className={`${card} p-5 text-muted`} role="status">
              Looking for nearby ambulances…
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

          {status === "ready" && list.length === 0 && (
            <Empty>
              {ambulances.length === 0
                ? "No ambulances are listed yet. Call 102 above if this is an emergency."
                : `No ambulance matches “${query.trim()}”.`}
            </Empty>
          )}

          {list.map((item, index) => (
            <article
              className={`${card} mb-card p-4 ${
                selected === item.id ? "bg-mist ring-1 ring-inset ring-[#bce9f9]" : ""
              }`}
              key={item.id}
              ref={(node) => {
                if (node) cards.current.set(item.id, node);
                else cards.current.delete(item.id);
              }}
              style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="break-words font-extrabold">{item.name}</h3>
                  <p className="mt-0.5 break-words text-muted">{item.area}</p>
                </div>
                <Availability available={item.available} />
              </div>
              <p className="mt-2 font-semibold">
                {item.metres != null ? `${item.distanceLabel} away, straight line` : "Base location not recorded"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button className="min-h-12" href={`tel:${item.phone}`}>
                  Call {item.phone}
                </Button>
                {item.available && <Button kind="outline" disabled={!onlineNow || status !== "ready"} onClick={() => {
                  setRequestId(item.id);
                  requests.current?.focus();
                  requests.current?.scrollIntoView({ block: "start" });
                }}>Request transport</Button>}
                {item.placed && (
                  <Button kind="outline" onClick={() => showOnMap(item.id)}>
                    Show on map
                  </Button>
                )}
              </div>
            </article>
          ))}
        </section>

        <section className="order-1 lg:order-2">
          <div className={`${card} relative isolate z-0 overflow-hidden`} aria-label="Map of ambulance base locations" role="region">
            <div className="h-[280px] w-full lg:h-[560px]">
              <AmbulanceMap
                markers={markers}
                onPick={(point) => setOrigin({ ...point, accuracy: null })}
                onSelect={showOnMap}
                onTileError={handleTileError}
                origin={origin}
                reduced={reduced}
                selectedId={selected}
              />
            </div>
          </div>
          {tileFailed && (
            <p className="mt-2 text-sm font-semibold" role="status">
              Some map tiles did not load. The list and Call buttons still work.
            </p>
          )}
          <p className="mt-2 text-sm text-muted">
            Map data © OpenStreetMap contributors. Each marker is the base location the
            service records — this is not live tracking.
            {origin?.accuracy == null && origin && " The point you picked is approximate."}
          </p>
        </section>
      </div>
    </>
  );
}
