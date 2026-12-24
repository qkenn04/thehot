import { expect, test } from "vitest";
import sitemap from "../../../seo/sitemap-pages.json";
import blogIndex from "@/content/blog/index.json";
import { menuGroups } from "@/components/sites/nokto/menu/data";
import { site } from "@/components/sites/nokto/site";
import { GET } from "./route";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://thehot.vn";

test("serves the opening hours and combo prices from the website data", async () => {
  const response = GET();
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
  const body = await response.text();
  expect(body).toContain(`từ ${site.hours.opens} tới ${site.hours.closes}`);

  const combos = menuGroups.flatMap(({ categories }) =>
    categories.filter(({ id }) => id === "combo").flatMap(({ items }) => items),
  );
  const lines = body.split("\n## Combo\n")[1]?.split("\n## ")[0].trim().split("\n");
  expect(lines).toHaveLength(combos.length);
  for (const { name, price, description } of combos) {
    const line = lines?.find((entry) => entry.startsWith(`- ${name} (`));
    const [, guests, amount] = line?.match(/\((\d+) người\): ([\d.]+) VNĐ$/) ?? [];
    expect(description).toMatch(new RegExp(`^Combo ${guests} người:`));
    expect(Number(amount?.replaceAll(".", ""))).toBe(price);
  }
});

test("lists only internal pages in the sitemap, with all blog posts in their language", async () => {
  const urls = [...(await GET().text()).matchAll(/\]\((https?:\/\/[^)]+)\)/g)]
    .map(([, href]) => new URL(href));
  const paths = urls.filter(({ origin }) => origin === new URL(siteUrl).origin)
    .map(({ pathname }) => pathname);
  const sitemapPaths = sitemap.pages.map(({ path }) => path);
  expect(paths).toEqual(expect.arrayContaining([
    "/", "/menu", "/menu/list", "/about", "/reservation", "/events", "/faq", "/beer-garden", "/blog",
    "/en", "/en/menu", "/en/menu/list", "/en/about", "/en/reservation", "/en/events", "/en/faq",
    "/en/beer-garden", "/en/blog",
  ]));
  expect(sitemapPaths).toEqual(expect.arrayContaining(paths));
  expect(paths.filter((path) => /^\/(?:en\/)?blog\//.test(path)).sort()).toEqual(
    Object.entries(blogIndex).map(([slug, { locale }]) => `${locale === "en" ? "/en" : ""}/blog/${slug}`).sort(),
  );
});
