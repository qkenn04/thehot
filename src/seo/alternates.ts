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
  "/hoi-dap": "faq",
} as const;

export function isLocalizedPage(path: string): path is keyof typeof localizedPages {
  return path === "/faq" || Object.hasOwn(localizedPages, path);
}

export function localizedPath(path: string, locale: Locale) {
  if (path === "/hoi-dap" || path === "/faq") {
    return locale === "vi" ? "/hoi-dap" : "/en/faq";
  }
  return locale === "vi" ? path : path === "/" ? "/en" : `/en${path}`;
}

export function pageAlternates(path: string, locale: Locale) {
  const viPath = path === "/faq" ? "/hoi-dap" : path;
  return {
    canonical: localizedPath(viPath, locale),
    languages: { vi: viPath, en: localizedPath(viPath, "en"), "x-default": viPath },
  };
}
