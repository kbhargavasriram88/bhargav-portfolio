import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (
    process.env.NEXTAUTH_URL || "https://bhargav-tech-solutions.netlify.app"
  ).replace(/\/+$/, "");
  const now = new Date();

  const publicRoutes = [
    "/",
    "/portfolio",
    "/portfolio/request-website",
    "/video-editor",
    "/video-editor/work",
    "/video-editor/services",
    "/video-editor/pricing",
    "/video-editor/thumbnails",
    "/video-editor/graphics",
    "/video-editor/request-editing",
  ];

  return publicRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "/" || route === "/portfolio" || route === "/video-editor" ? "weekly" : "monthly",
    priority: route === "/" ? 1 : route === "/portfolio" || route === "/video-editor" ? 0.9 : 0.7,
  }));
}
