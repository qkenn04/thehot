import type { Locale } from "@/i18n/routing";

export const localizedPages = {
  "/": "home",
  "/menu": "menu",
  "/menu/list": "menuList",
  "/beer-garden": "beerGarden",
  "/about": "about",
  "/reservation": "reservation",
  "/terms": "terms",
  "/privacy": "privacy",
  "/blog": "blog",
  "/events": "events",
  "/faq": "faq",
} as const;

export function isLocalizedPage(path: string): path is keyof typeof localizedPages {
  return Object.hasOwn(localizedPages, path);
}

export function localizedPath(path: string, locale: Locale) {
  return locale === "vi" ? path : path === "/" ? "/en" : `/en${path}`;
}

export function pageAlternates(path: string, locale: Locale) {
  return {
    canonical: localizedPath(path, locale),
    languages: { vi: path, en: localizedPath(path, "en"), "x-default": path },
  };
}
