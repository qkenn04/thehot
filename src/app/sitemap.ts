import type { MetadataRoute } from "next";
import config from "../../seo/sitemap-pages.json";
import { isLocalizedPage, pageAlternates } from "@/seo/alternates";
import { imagePaths, imagesFor } from "@/seo/sitemap-images";
import { lastModifiedByPath } from "@/seo/sitemap-lastmod";

// Public origin without trailing slashes, so a build arg of "https://thehot.vn/" never produces "//" in URLs.
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

/** The home page stays the bare origin ("https://thehot.vn"); other paths resolve against it. */
function pageUrl(path: string): string {
  return path === "/" ? siteUrl : new URL(path, siteUrl).href;
}

// Pages come from seo/sitemap-pages.json; `npm run check:sitemap` fails when it drifts from src/app.
// Built once at build time (static route), so the dates file is only needed in the build stage.
export default function sitemap(): MetadataRoute.Sitemap {
  const pagePaths = new Set(config.pages.map((page) => page.path));
  const unknown = imagePaths.filter((path) => !pagePaths.has(path));
  if (unknown.length > 0) {
    throw new Error(
      `sitemap: src/seo/sitemap-images.ts lists images for paths that are not pages in seo/sitemap-pages.json (typo, or page removed?): ${unknown.map((path) => `"${path}"`).join(", ")}.`,
    );
  }

  const lastModified = lastModifiedByPath();
  return config.pages.map((page) => {
    const path = page.path.replace(/^\/en(?=\/|$)/, "") || "/";
    const languages = isLocalizedPage(path) ? pageAlternates(path, "vi").languages : undefined;
    return {
      url: pageUrl(page.path),
      lastModified: lastModified[page.path],
      images: imagesFor(path, siteUrl),
      ...(languages && {
        alternates: { languages: Object.fromEntries(Object.entries(languages).map(([key, value]) => [key, pageUrl(value)])) },
      }),
    };
  });
}
