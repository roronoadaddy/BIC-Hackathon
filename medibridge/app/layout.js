import "./globals.css";
import ThemeProvider from "../components/personalization/theme-provider";

export const metadata = {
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
      <body><ThemeProvider>{children}</ThemeProvider></body>
    </html>
  );
}
