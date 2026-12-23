import { expect, it } from "vitest";
import vi from "../../messages/vi.json";
import en from "../../messages/en.json";
import sitemap from "../app/sitemap";
import { menuGroups } from "@/components/sites/nokto/menu/data";
import { localizedPath, pageAlternates } from "@/seo/alternates";

const paths = ["/", "/menu", "/menu/list", "/beer-garden", "/about", "/reservation", "/terms", "/privacy", "/blog", "/events", "/faq"];

it.each(paths)("links both versions of %s", (path) => {
  const english = localizedPath(path, "en");
  const languages = { vi: path, en: english, "x-default": path };
  expect(pageAlternates(path, "vi")).toEqual({ canonical: path, languages });
  expect(pageAlternates(path, "en")).toEqual({ canonical: english, languages });
});

it("lists every localized URL with reciprocal alternates", () => {
  const localized = sitemap().filter((entry) => entry.alternates?.languages);
  expect(localized).toHaveLength(paths.length * 2);
  for (const path of paths) {
    const origin = new URL(localized[0].url).origin;
    const english = localizedPath(path, "en");
    const vi = path === "/" ? origin : origin + path;
    const en = origin + english;
    for (const url of [vi, en]) {
      expect(localized.find((entry) => entry.url === url)?.alternates?.languages)
        .toEqual({ vi, en, "x-default": vi });
    }
  }
});

function keys(messages: object, prefix = ""): string[] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === "string" ? [prefix + key] : keys(value, prefix + key + "."),
  );
}

it("has exactly the same message keys in both languages", () => {
  expect(keys(en).sort()).toEqual(keys(vi).sort());
});

it("has an approved English name for every menu item", () => {
  const items = menuGroups.flatMap((group) => group.categories.flatMap((category) => category.items));
  expect(items).toHaveLength(138);
  expect(items.filter((item) => !item.en.name.trim())).toEqual([]);
});
