import "./globals.css";
import ThemeProvider from "../components/personalization/theme-provider";

export const metadata = {
  robots: { index: false, follow: false },
  icons: {
    icon: { url: "/logo.svg", type: "image/svg+xml", sizes: "any" },
  },
  title: {
    default: "MediBridge — One Platform. Every Step of Healthcare.",
    template: "%s | MediBridge",
  },
  description:
    "MediBridge helps people in Nepal understand reports, find the right doctor, book care and follow up after a visit.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head><link rel="preload" href="/fonts/plus-jakarta-sans.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /></head>
      <body><ThemeProvider>{children}</ThemeProvider></body>
    </html>
  );
}
