import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site-origin";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/resume"].map((path) => ({ url: new URL(path, siteOrigin).href }));
}
