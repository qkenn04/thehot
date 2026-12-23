const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const dynamic = "force-static";

export function GET() {
  const body = [
    "User-Agent: *",
    "Content-Signal: search=yes, ai-input=yes, ai-train=yes",
    "Allow: /",
    "",
    `Sitemap: ${siteUrl}/sitemap.xml`,
    `Sitemap: ${siteUrl}/sitemap-events.xml`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain", "Cache-Control": "public, max-age=0, must-revalidate" } });
}
