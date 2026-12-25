#!/usr/bin/env bash
# Smoke-test a built image before it is pushed: start it, wait for the Docker HEALTHCHECK,
# then request every route from inside the container (the slim image has no curl).
# It also checks the image's /sitemap.xml: every <url> has a <lastmod>, and every <loc> and
# <image:loc> is on the site URL and served by this container (200, images as image/*).
# Every HTML page must load the Umami tracker when a website ID is given (the ID the image was
# built with), and must not load it when the ID is empty or missing.
# Usage: ci/smoke-test.sh <image> [site-url] [umami-website-id]
#
# The <lastmod> check fails on purpose for an image built without src/generated/sitemap-lastmod.json:
# CI always writes it before the build, so run `bash ci/sitemap-lastmod.sh` before building locally.
set -euo pipefail

IMAGE="${1:?usage: ci/smoke-test.sh <image> [site-url] [umami-website-id]}"
SITE_URL="${2:-https://thehot.vn}"
UMAMI_WEBSITE_ID="${3:-}"
NAME="thehot-smoke-${BUILD_NUMBER:-local}-$$"

cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; }
trap cleanup EXIT

docker run -d --name "$NAME" "$IMAGE" >/dev/null

status=starting
for _ in $(seq 1 30); do
  status=$(docker inspect -f '{{.State.Health.Status}}' "$NAME")
  [ "$status" = healthy ] || [ "$status" = unhealthy ] && break
  sleep 2
done
if [ "$status" != healthy ]; then
  echo "Container is not healthy (status: $status). Last log lines:"
  docker logs --tail 50 "$NAME"
  exit 1
fi
echo "healthy"

docker exec -e SITE_URL="$SITE_URL" -e UMAMI_WEBSITE_ID="$UMAMI_WEBSITE_ID" "$NAME" node -e '
const base = "http://127.0.0.1:3000";
const site = process.env.SITE_URL;
const umamiId = process.env.UMAMI_WEBSITE_ID ?? "";
let failed = false;
const report = (ok, line) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${line}`);
  if (!ok) failed = true;
};
const viPages = ["/", "/menu", "/menu/list", "/beer-garden", "/about", "/reservation", "/terms", "/privacy", "/blog", "/events"];
const enPages = viPages.map((path) => path === "/" ? "/en" : `/en${path}`);
const pairs = new Map(viPages.flatMap((path, index) => {
  const languages = { vi: path, en: enPages[index], "x-default": path };
  return [[path, languages], [enPages[index], languages]];
}));
const enBlogPosts = ["/en/blog/da-lat-beer-garden-guide", "/en/blog/da-lat-group-dinner-nhau", "/en/blog/da-lat-evening-table-guide"];
const checks = [
  ...[...viPages, ...enPages, ...enBlogPosts, "/blog/dinner-with-friends-dalat", "/blog/dalat-beer-guide", "/blog/dalat-group-dining-combos", "/blog/dalat-evening-seating-guide", "/blog/late-night-dining-dalat", "/blog/chill-beer-garden-dalat", "/sitemap.xml", "/sitemap-events.xml"].map((path) => [path, 200]),
  ["/api/reservation", 405],
  ["/api/event-image/missing-poster.jpg", 404],
  ["/api/event-image/2026/12/missing-0123456789abcdef.jpg", 404],
  ["/events/2026-12", 200],
  ["/en/events/2026-12", 200],
  ["/events/2020-01", 404],
  ["/en/events/2020-01", 404],
  ["/xyz", 404],
  ["/en/xyz", 404],
  ["/blog/da-lat-beer-garden-guide", 404],
  ["/blog/da-lat-group-dinner-nhau", 404],
  ["/en/blog/dalat-beer-guide", 404],
];
// NEXT_PUBLIC_UMAMI_* are baked in at build time too. next/script (afterInteractive) adds the <script>
// tag in the browser after hydration, so the server HTML has its props (src first, then the website
// ID and data attributes) in the React payload. A 404 can omit the preload for the script.
const checkTracker = (path, status, rawHtml) => {
  const html = rawHtml.replaceAll("\\\"", "\"");
  if (!umamiId) {
    report(!html.includes("\"data-website-id\""), `${path} has no Umami tracker (built without a website ID)`);
    return;
  }
  const props = html.match(/"src":"([^"]+)"[^{}]*"data-website-id":"([^"]*)"[^{}]*\}/);
  const ok =
    props !== null &&
    props[2] === umamiId &&
    props[0].includes("\"data-domains\":\"thehot.vn\"") &&
    props[0].includes("\"data-exclude-hash\":\"true\"") &&
    !props[0].includes("data-exclude-search") &&
    (status === 404 || html.includes(`<link rel="preload" href="${props[1]}" as="script"`));
  report(ok, `${path} loads the Umami tracker` + (props ? ` (${props[1]}, website ID ${props[2]})` : " (no tracker props in the HTML)"));
};
const canonicalTags = (html) => html.match(/<link\b[^>]*\srel="canonical"[^>]*>/gi) ?? [];
const hrefOf = (tag) => tag?.match(/\shref="([^"]*)"/i)?.[1]?.replaceAll("&amp;", "&");
const origin = new URL(site).origin;
const sitePage = (path) => path === "/" ? origin : new URL(path, site).href;
const exactAlternates = (tags, languages) => tags.length === 3 && Object.entries(languages).every(([language, path]) =>
  tags.filter((tag) => tag.toLowerCase().includes(`hreflang="${language}"`) && hrefOf(tag) === sitePage(path)).length === 1,
);
const notFoundHeadings = {
  "/xyz": { lang: "vi", heading: "Không tìm thấy trang này." },
  "/en/xyz": { lang: "en", heading: "Page not found." },
  "/en/blog/dalat-beer-guide": { lang: "en", heading: "Page not found." },
  "/blog/da-lat-beer-garden-guide": { lang: "vi", heading: "Không tìm thấy trang này." },
  "/blog/da-lat-group-dinner-nhau": { lang: "vi", heading: "Không tìm thấy trang này." },
};
const metaContent = (html, key) => (html.match(/<meta\b[^>]*>/gi) ?? [])
  .find((tag) => tag.includes(`property="${key}"`) || tag.includes(`name="${key}"`))
  ?.match(/\scontent="([^"]*)"/i)?.[1]?.replaceAll("&amp;", "&");
const imageUrls = new Set();
const checkShareImages = (path, html) => {
  for (const key of ["og:image", "twitter:image"]) {
    const content = metaContent(html, key);
    const url = content && URL.canParse(content) ? new URL(content) : null;
    report(url?.origin === origin, `${path} ${key} is an absolute URL on ${origin}`);
    if (url?.origin === origin) imageUrls.add(url.pathname + url.search);
    report(Boolean(url?.search), `${path} ${key} includes the image version`);
  }
};
const robotsTags = (html) => html.match(/<meta\b[^>]*\sname="robots"[^>]*>/gi) ?? [];
(async () => {
  for (const [path, expected] of checks) {
    const response = await fetch(base + path, { redirect: "manual" });
    report(response.status === expected, `${response.status} ${path}`);
    if (path.startsWith("/api/") || path.endsWith(".xml")) await response.body?.cancel();
    else {
      const html = await response.text();
      checkTracker(path, response.status, html);
      if (path === "/") {
        const footer = [...html.matchAll(/<footer\b[^>]*>([\s\S]*?)<\/footer>/gi)]
          .find(([, content]) => /<nav\b/i.test(content))?.[1] ?? "";
        report(/<a\b[^>]*\bhref="\/events"/i.test(footer), "home footer links to /events");
      }
      if (path === "/events/2026-12") {
        report(html.includes("<title>Sự kiện tháng 12/2026 | The Hot Beer Garden Đà Lạt</title>"), "December events page has the Vietnamese title");
      }
      const languages = pairs.get(path);
      if (languages) {
        const lang = path === languages.en ? "en" : "vi";
        report(new RegExp(`<html\\b[^>]*\\slang="${lang}"`, "i").test(html), `${path} has html lang="${lang}"`);
        const tags = canonicalTags(html);
        report(tags.length === 1 && hrefOf(tags[0]) === sitePage(path), `${path} has one self canonical`);
        const alternates = html.match(/<link\b[^>]*\shreflang="[^"]+"[^>]*>/gi) ?? [];
        report(exactAlternates(alternates, languages), `${path} has reciprocal vi, en and x-default links`);
        checkShareImages(path, html);
      }
      if (path === "/en/blog" || enBlogPosts.includes(path)) {
        const title = html.match(/<title>([^<]*)<\/title>/i)?.[1]?.replaceAll(/&(?:#\d+|\w+);/g, "_") ?? "";
        const description = metaContent(html, "description") ?? "";
        report(title.length > 0 && title.length < 60, `${path} title has fewer than 60 characters`);
        report(description.length >= 120 && description.length <= 160, `${path} description has 120–160 characters`);
      }
      if (enBlogPosts.includes(path)) {
        report(/<html\b[^>]*\slang="en"/i.test(html), `${path} has html lang="en"`);
        report(!/<link\b[^>]*\shreflang=/i.test(html), `${path} has no article alternate`);
        const articleHtml = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] ?? "";
        const actionLinks = [...articleHtml.matchAll(/<a\b([^>]*)>([^<]*)<\/a>/gi)];
        for (const [label, destination] of [["View menu", "/en/menu/list"], ["Book a table", "/en/reservation"]]) {
          const link = actionLinks.find(([, , text]) => text.trim() === label);
          report(hrefOf(link?.[1]) === destination, `${path} ${label} points to ${destination}`);
        }
        const article = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)]
          .flatMap(([, value]) => JSON.parse(value)["@graph"] ?? [])
          .find((node) => node["@type"] === "BlogPosting");
        report(article?.inLanguage === "en" && article.url === sitePage(path), `${path} has English BlogPosting metadata`);
      }
      if (path === "/en/about") {
        report(/>The scene at The Hot</.test(html) && !/>Không khí The Hot</.test(html), "/en/about shows the English atmosphere label");
      }
      if (expected === 404) {
        const robots = robotsTags(html);
        report(robots.length === 1 && /\scontent="noindex"/i.test(robots[0]), `${path} has exactly one noindex robots tag`);
        report(canonicalTags(html).length === 0, `${path} has no canonical`);
        const copy = notFoundHeadings[path];
        if (copy) {
          report(new RegExp(`<html\\b[^>]*\\slang="${copy.lang}"`, "i").test(html), `${path} has html lang="${copy.lang}"`);
          report((html.match(/<h1\b[^>]*>([^<]*)<\/h1>/i)?.[1] ?? "").trim() === copy.heading, `${path} has the localized h1 in server HTML`);
          report(html.includes(`<title>${copy.heading}</title>`), `${path} has the localized document title`);
        }
      }
    }
  }
  for (const path of imageUrls) {
    const response = await fetch(base + path, { redirect: "manual" });
    report(response.status === 200 && response.headers.get("content-type")?.startsWith("image/"), `share image ${path} served as image/* with status 200`);
    await response.body?.cancel();
  }
  const redirect = await fetch(base + "/vi/menu", { redirect: "manual" });
  const destination = redirect.headers.get("location");
  report(redirect.status === 308 && destination && new URL(destination, base).pathname === "/menu", "/vi/menu redirects 308 to /menu");
  await redirect.body?.cancel();
  const vietnamese = await fetch(base + "/menu", { headers: { "Accept-Language": "en" }, redirect: "manual" });
  report(vietnamese.status === 200 && /<html\b[^>]*\slang="vi"/i.test(await vietnamese.text()), "/menu stays Vietnamese with Accept-Language: en");
  // NEXT_PUBLIC_SITE_URL is baked in at build time; a missing build arg shows up here.
  const sitemap = `${site}/sitemap.xml`;
  report(await fetch(base + "/llms.txt", { redirect: "manual" }).then((response) => response.status === 200 && response.headers.get("content-type") === "text/plain; charset=utf-8"), "/llms.txt serves UTF-8 text with status 200");
  const robots = await (await fetch(base + "/robots.txt")).text();
  report(robots.includes(sitemap), `robots.txt points to ${sitemap}`);
  report(robots.includes(`${site}/sitemap-events.xml`), "robots.txt points to the events sitemap");
  const eventSitemap = await (await fetch(base + "/sitemap-events.xml")).text();
  report(eventSitemap.includes("<urlset") && !eventSitemap.includes("<url>"), "events sitemap is empty without archive data");

  // Sitemap: every URL dated (CI always generates the dates) and every listed page and image served.
  const xml = await (await fetch(base + "/sitemap.xml")).text();
  const values = (tag) =>
    [...xml.matchAll(new RegExp(`<${tag}>([^<]*)</${tag}>`, "g"))].map((match) => match[1].trim().replaceAll("&amp;", "&"));
  const urls = (xml.match(/<url>/g) ?? []).length;
  const lastmods = values("lastmod").length;
  const datesOk = urls > 0 && urls === lastmods;
  report(
    datesOk,
    `sitemap.xml has ${urls} <url> and ${lastmods} <lastmod>` +
      (datesOk ? "" : " (want at least one <url>, each with a <lastmod>; run bash ci/sitemap-lastmod.sh before the build)"),
  );
  for (const [path, languages] of pairs) {
    const entry = (xml.match(/<url>[\s\S]*?<\/url>/g) ?? []).find((url) => url.includes(`<loc>${sitePage(path)}</loc>`));
    const tags = entry?.match(/<xhtml:link\b[^>]*>/g) ?? [];
    report(exactAlternates(tags, languages), `sitemap ${path} has reciprocal vi, en and x-default links`);
  }
  const fetchLoc = async (tag, loc) => {
    let url;
    try {
      url = new URL(loc);
    } catch {
      return report(false, `<${tag}> ${JSON.stringify(loc)} is not an absolute URL`);
    }
    if (url.origin !== origin) return report(false, `<${tag}> ${loc} is not on ${origin}`);
    const path = url.pathname + url.search;
    // No redirect following: a sitemap URL must answer 200 itself.
    const response = await fetch(base + path, { redirect: "manual" });
    const type = response.headers.get("content-type") ?? "";
    const isImage = tag === "image:loc";
    if (isImage) await response.body?.cancel();
    else {
      const html = await response.text();
      const canonicals = canonicalTags(html);
      const href = canonicals[0]?.match(/\shref="([^"]*)"/i)?.[1]?.replaceAll("&amp;", "&");
      report(canonicals.length === 1 && href === loc, `${path} has one canonical pointing to ${loc}`);
      report(robotsTags(html).every((tag) => !/\b(noindex|none)\b/i.test(tag)), `${path} allows indexing`);
    }
    report(
      response.status === 200 && (!isImage || type.startsWith("image/")),
      `${response.status} ${path} (sitemap <${tag}>${isImage ? `, ${type || "no content-type"}` : ""})`,
    );
  };
  for (const tag of ["loc", "image:loc"]) {
    for (const loc of new Set(values(tag))) await fetchLoc(tag, loc);
  }
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
'
