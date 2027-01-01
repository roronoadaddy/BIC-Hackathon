import LandingPage from "../../components/ui/landing-page";
import { publicMetadata, siteOrigin } from "../../lib/seo";

export const metadata = publicMetadata(
  "/",
  "Find Doctors and Book Appointments in Nepal",
  "Find doctors in Nepal, request appointments, get plain-language explanations of reports and prescriptions, and track recovery with MediBridge.",
);

export default function PublicPage() {
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "MediBridge",
    url: siteOrigin && `${siteOrigin}/`,
    inLanguage: "en",
    description: metadata.description,
  };
  return (
    <>
      {siteOrigin && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(website).replace(/</g, "\\u003c") }}
        />
      )}
      <LandingPage />
    </>
  );
}
