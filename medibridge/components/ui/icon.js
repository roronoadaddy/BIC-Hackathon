const paths = {
  home: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3Z",
  chart: "M3 3v18h18M8 15l4-4 4 3 5-7M8 8h.01",
  spark: "m12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2ZM5 15l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Zm15-2v6m-3-3h6",
  doctors: "M5 3H3v6a5 5 0 0 0 10 0V3h-2m-3 11v2a5 5 0 0 0 10 0v-3m3-3a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  pulse: "M2 12h5l3-7 4 14 3-7h5",
  ambulance: "M2 6h13v12H2zM15 10h4l3 4v4h-7M6.5 9v6m-3-3h6m0 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  calendar: "M4 6h16v15H4zM8 3v6m8-6v6M4 11h16m-11 4h1m4 0h1",
  settings: "M9 3h6l.5 3 2 1 2.8-1 2.5 4.3-2.3 2v2.3l2.3 2-2.5 4.3-2.8-1-2 1-.5 2H9l-.5-2-2-1-2.8 1-2.5-4.3 2.3-2v-2.3l-2.3-2 2.5-4.3 2.8 1 2-1L9 3Z M15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4m.1 3h.01",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  chevron: "m9 18 6-6-6-6",
  down: "m6 9 6 6 6-6",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2",
  pin: "M20 10c0 6-8 11-8 11s-8-5-8-11a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  check: "m4 12 5 5L20 6",
  file: "M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h6",
  upload: "M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6",
  search: "M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1 5 5 5",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-4a4 4 0 0 1 0 8",
  user: "M5 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2m-3-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Zm-4-10 3 3 5-5",
  logout: "M10 4H4v16h6m4-4 4-4-4-4m-6 4h13",
  plus: "M12 5v14M5 12h14",
  alert: "M12 3 2 21h20L12 3Zm0 6v5m0 3h.01",
  sun: "M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
};

export const iconNames = Object.keys(paths);

export default function Icon({ name, size = 20, className }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
      width={size}
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function BrandMark({ size = 40 }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-xl bg-sky"
      style={{ width: size, height: size }}
    >
      <svg aria-hidden="true" fill="none" height={size * 0.6} viewBox="0 0 24 24" width={size * 0.6}>
        <path
          d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <path
          d="M6.5 12h3l1.5-2 2 4 1.5-2h3"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.45"
        />
      </svg>
    </span>
  );
}
