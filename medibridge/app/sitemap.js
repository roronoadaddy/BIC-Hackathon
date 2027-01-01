import { publicPaths, siteOrigin } from "../lib/seo";

export default function sitemap() {
  if (!siteOrigin) return [];
  return publicPaths.map((path) => ({ url: new URL(path, siteOrigin).href }));
}
