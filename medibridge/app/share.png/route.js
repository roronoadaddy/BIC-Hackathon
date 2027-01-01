import { ImageResponse } from "next/og";

export function GET() {
  return new ImageResponse(
    <div style={{
      display: "flex", flexDirection: "column", justifyContent: "center",
      width: "100%", height: "100%", padding: 88, background: "#14233b", color: "white",
    }}>
      <div style={{ display: "flex", alignItems: "center", fontSize: 52, color: "#81f4e1" }}>
        <svg width="78" height="78" viewBox="0 0 80 80">
          <path fill="#56cbf9" d="M26 4h22v22h22v22H48v22H26V48H4V26h22Z" />
        </svg>
        MediBridge
      </div>
      <div style={{ fontSize: 94, fontWeight: 700, marginTop: 46, letterSpacing: -4 }}>
        Care that stays connected.
      </div>
      <div style={{ fontSize: 36, marginTop: 32, color: "#e9f8ff" }}>
        Find doctors, book visits and track recovery in Nepal.
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
