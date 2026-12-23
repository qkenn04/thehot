import { connection } from "next/server";
import { getArchiveSitemapMonths } from "@/lib/events/archive-pages";
import { localizedPath } from "@/seo/alternates";

const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "https://thehot.vn";

function xml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
}

export async function GET() {
  await connection();
  const months = await getArchiveSitemapMonths();
  const entries = months.flatMap(({ slug, updatedAt }) => {
    const path = `/events/${slug}`;
    const vi = xml(new URL(localizedPath(path, "vi"), origin).href);
    const en = xml(new URL(localizedPath(path, "en"), origin).href);
    const links = [
      `<xhtml:link rel="alternate" hreflang="vi" href="${vi}"/>`,
      `<xhtml:link rel="alternate" hreflang="en" href="${en}"/>`,
      `<xhtml:link rel="alternate" hreflang="x-default" href="${vi}"/>`,
    ].join("");
    return [vi, en].map((loc) => `<url><loc>${loc}</loc><lastmod>${updatedAt}</lastmod>${links}</url>`);
  });

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries.join("")}</urlset>`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
}
