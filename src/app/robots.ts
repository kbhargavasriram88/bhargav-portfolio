import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXTAUTH_URL || "https://bhargav-tech-solutions.netlify.app"
  ).replace(/\/+$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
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
        ],
        disallow: [
          "/admin",
          "/admin/",
          "/login",
          "/api/",
          "/video-editor/client-portal",
          "/video-editor/client-portal/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
