// Only deployment configuration can supply an absolute URL. Never trust Host
// headers or publish development addresses as the canonical production domain.
function configuredOrigin() {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const configured = process.env.SITE_URL?.trim() || (host && `https://${host}`);
  if (!configured) return null;
  const url = new URL(configured);
  if (url.protocol !== "https:" || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Set SITE_URL to the public HTTPS origin without a path.");
  }
  return url.origin;
}

export const siteOrigin = configuredOrigin();
export const publicPaths = ["/", "/doctors"];

export function publicMetadata(path, title, description) {
  const url = siteOrigin ? new URL(path, siteOrigin).href : undefined;
  const image = siteOrigin ? [`${siteOrigin}/share.png`] : undefined;
  const fullTitle = `${title} | MediBridge`;
  return {
    title,
    description,
    robots: { index: process.env.VERCEL_ENV !== "preview", follow: true },
    alternates: url ? { canonical: url } : undefined,
    openGraph: {
      type: "website", siteName: "MediBridge", locale: "en_NP",
      title: fullTitle, description, url, images: image,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title: fullTitle, description, images: image },
  };
}
