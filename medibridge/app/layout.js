import "./globals.css";

export const metadata = {
  title: {
    default: "MediBridge",
    template: "%s | MediBridge",
  },
  description: "A connected workspace for patients, doctors, and care teams.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
