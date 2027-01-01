"use client";

import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "./map.css";
import { Button } from "../ui/primitives";

// Kathmandu, used only until a location or a marker gives a better centre.
const FALLBACK_CENTER = [27.671, 85.324];

const PIN_HTML =
  '<span class="mb-pin"><span class="mb-pin-face">' +
  '<img alt="" class="mb-pin-img" src="/icons/ambulance.png"></span></span>';

// A pin is drawn in CSS (emergency.css): a rotated square with three round
// corners. iconAnchor sits on the tip, so the pin points at the saved base
// location, and popups open above the head.
// shortcut: two services within a few metres on screen do overlap; upgrade with
// marker clustering if the directory ever gets dense enough for that to matter.
function pinIcon(selected) {
  return L.divIcon({
    className: `mb-pin-wrap${selected ? " is-selected" : ""}`,
    html: PIN_HTML,
    iconSize: [34, 34],
    iconAnchor: [17, 41],
    popupAnchor: [0, -50],
  });
}

const PIN = pinIcon(false);
const PIN_SELECTED = pinIcon(true);

// Leaflet positions markers with transform, so the pulse lives on an inner
// element (see emergency.css). A blue dot, so it can never be read as an
// ambulance.
const meIcon = L.divIcon({
  className: "mb-me",
  html: '<span class="mb-me-ring"></span><span class="mb-me-dot"></span>',
  iconSize: [0, 0],
});

function Glide({ target, reduced }) {
  const map = useMap();

  useEffect(() => {
    if (!target) return;
    const zoom = Math.max(map.getZoom(), 15);
    const next = [target.lat, target.lng];

    // Movement the user asked for, so it stays, just without the glide when
    // reduced motion is on.
    if (reduced) map.setView(next, zoom);
    else map.flyTo(next, zoom, { duration: 0.25 });
  }, [map, reduced, target]);

  return null;
}

function PickPoint({ enabled, onPick }) {
  useMapEvents({
    click(event) {
      if (enabled) onPick({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });

  return null;
}

// Leaflet measures its container once, at mount. This keeps it honest when the
// layout changes after that: a phone rotating, the sidebar, or a prefetched
// shell being revealed.
function KeepSized() {
  const map = useMap();

  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());

    return () => observer.disconnect();
  }, [map]);

  return null;
}
export default function AmbulanceMap({
  markers = [],
  origin = null,
  selectedId = null,
  onSelect,
  onPick,
  onTileError,
  reduced = false,
}) {
  const selected = markers.find((marker) => marker.id === selectedId) ?? null;
  const target = selected
    ? { lat: selected.base_latitude, lng: selected.base_longitude }
    : origin;
  // Tapping the map sets the sort point while we have no real fix, and lets a
  // hand-picked point be replaced. A GPS fix is left alone.
  const pickEnabled = !origin || origin.accuracy == null;

  return (
    <MapContainer
      attributionControl
      center={FALLBACK_CENTER}
      className="h-full w-full"
      scrollWheelZoom={false}
      zoom={13}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        eventHandlers={{ tileerror: onTileError }}
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Glide reduced={reduced} target={target} />
      <KeepSized />
      <PickPoint enabled={pickEnabled} onPick={onPick} />

      {origin && (
        <Marker icon={meIcon} interactive={false} position={[origin.lat, origin.lng]} />
      )}

      {markers.map((marker) => {
        const isSelected = marker.id === selectedId;

        return (
          <Marker
            eventHandlers={{ click: () => onSelect?.(marker.id) }}
            icon={isSelected ? PIN_SELECTED : PIN}
            key={marker.id}
            position={[marker.base_latitude, marker.base_longitude]}
            riseOnHover
            // Leaflet stacks markers by latitude; a selected pin is lifted above
            // the rest instead.
            zIndexOffset={isSelected ? 1000 : 0}
          >
            <Popup>
              <div className="grid gap-1">
                <strong>{marker.name}</strong>
                <span className="text-muted">{marker.area}</span>
                {marker.distanceLabel && <span>{marker.distanceLabel}</span>}
                <span>{marker.phone}</span>
                <Button className="mt-1" href={`tel:${marker.phone}`}>
                  Call {marker.phone}
                </Button>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
