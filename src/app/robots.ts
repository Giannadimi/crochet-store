import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/format";

/**
 * The studio, checkout and order pages aren't blocked here: they ask not to be listed themselves
 * ("noindex"), and search engines have to be able to open a page to see that.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${siteUrl()}/sitemap.xml` };
}
