"use client";

import { usePortal } from "../providers/portal-store";

export default function Chart({ checks }) {
  const { dayLabel } = usePortal();
  const values = checks.slice(-7);
  const step = 316 / Math.max(1, values.length - 1);
  const points = values.map((c, i) => `${12 + i * step},${100 - c.pain * 8}`).join(" ");

  return (
    <div
      aria-label={`Pain trend out of ten: ${values
        .map((c) => `${dayLabel(c.day)}: ${c.pain}`)
        .join(", ")}`}
      className="mt-3"
      role="img"
    >
      <svg
        aria-hidden="true"
        className="h-[105px] w-full"
        preserveAspectRatio="none"
        viewBox="0 0 340 106"
      >
        <path d="M0 20h340M0 60h340M0 100h340" stroke="#d3c4d1" strokeDasharray="4 5" />
        <polyline fill="#e1f9ff" points={`12,100 ${points} 328,100`} />
        <polyline
          fill="none"
          points={points}
          stroke="#187b9a"
          strokeLinejoin="round"
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
        />
        {values.map((c, i) => (
          <circle
            cx={12 + i * step}
            cy={100 - c.pain * 8}
            fill="#56cbf9"
            key={i}
            r="3.5"
            stroke="#14233b"
          />
        ))}
      </svg>
      <div className="flex justify-between text-xs font-semibold text-muted">
        <span>{dayLabel(values[0]?.day, { month: "short", day: "numeric" })}</span>
        <span>{dayLabel(values.at(-1)?.day, { month: "short", day: "numeric" })}</span>
      </div>
    </div>
  );
}
