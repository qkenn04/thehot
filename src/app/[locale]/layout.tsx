import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { routing } from "@/i18n/routing";
import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import { ClickTracker } from "@/components/analytics/ClickTracker";
import { AiTrafficScript } from "@/components/analytics/AiTrafficScript";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { UmamiScript } from "@/components/analytics/UmamiScript";
import { CustomCursor } from "@/components/sites/nokto/chrome/CustomCursor";
import { PageTransition } from "@/components/sites/nokto/chrome/PageTransition";
import { PersistentChrome } from "@/components/sites/nokto/chrome/PersistentChrome";
import { Preloader } from "@/components/sites/nokto/chrome/Preloader";
import { SmoothScroll } from "@/components/sites/nokto/chrome/SmoothScroll";
import { FloatingContact } from "@/components/sites/the-hot/FloatingContact";
import { site } from "@/components/sites/nokto/site";
import { brandName, homeTitle, twitterImage } from "@/seo/page-meta";
import { siteJsonLd } from "@/seo/structured-data";
import "../globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: homeTitle, template: `%s | ${brandName}` },
  description: site.rootDescription,
  twitter: { card: "summary_large_image", images: [twitterImage()] },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0B",
  colorScheme: "dark",
};

// The script checks the last splash before the overlay is parsed. When it plays, it holds the intro
// ("wait") for the first frame, which also lays out the page underneath and can be slow. The Preloader
// hands off to V6 once the page is ready. The 6s cap lets the page through if V6 never starts.
const SPLASH_SCRIPT = `(function () {
  const script = document.currentScript;
  const root = script.parentElement;
  const key = "thehot:splash-seen-at";
  const interval = 24 * 60 * 60 * 1000;

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.setAttribute("data-splash", "done");
    return;
  }

  try {
    const saved = localStorage.getItem(key);
    const seenAt = Number(saved);
    const elapsed = Date.now() - seenAt;
    if (saved && /^[0-9]+$/.test(saved) && Number.isSafeInteger(seenAt) && seenAt > 0 && elapsed >= 0 && elapsed < interval) {
      root.setAttribute("data-splash", "done");
      return;
    }
  } catch {}

  root.setAttribute("data-splash", "wait");
  const preload = document.createElement("link");
  preload.id = "splash-v6-preload";
  preload.addEventListener("load", () => preload.setAttribute("data-result", "loaded"), { once: true });
  preload.addEventListener("error", () => preload.setAttribute("data-result", "failed"), { once: true });
  preload.rel = "preload";
  preload.as = "script";
  preload.href = "/sites/the-hot-beer-garden/intro/the-hot-v6.v1.js";
  document.head.append(preload);

  function painted() {
    if (!script.nextElementSibling) {
      requestAnimationFrame(painted);
      return;
    }
    requestAnimationFrame(play);
  }

  function play() {
    if (root.getAttribute("data-splash") !== "wait") return;
    root.setAttribute("data-splash", "play");
    try {
      localStorage.setItem(key, String(Date.now()));
    } catch {}
    setTimeout(function () {
      if (root.getAttribute("data-splash") === "play" && !document.getElementById("the-hot-v6")) {
        root.setAttribute("data-splash", "exit");
      }
    }, 6000);
  }

  requestAnimationFrame(painted);
})()`;

const FONT_FILES = ["barlow-condensed-700-latin", "barlow-condensed-700-vietnamese", "be-vietnam-pro-400-latin", "be-vietnam-pro-400-vietnamese"];

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({ children, params }: LocaleProps & Readonly<{ children: React.ReactNode }>) {
  const locale = await pageLocale({ params });
  const t = await getTranslations({ locale, namespace: "nav" });
  for (const file of FONT_FILES) {
    preload(`/sites/the-hot-beer-garden/fonts/${file}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "" });
  }

  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: siteJsonLd(locale) }} />
          {/* Marked by the script below before first paint; not <html>, whose attributes React resets in dev. */}
          <div className="contents" data-splash-root="" suppressHydrationWarning>
            <script dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }} />
            <Preloader />
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[300] focus:bg-accent focus:text-accent-foreground focus:px-4 focus:py-2 focus:text-small focus:tracking-[var(--tracking-label)] focus:uppercase focus:no-underline focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-accent"
            >
              {t("skip")}
            </a>
            <CustomCursor />
            <PageTransition header={<PersistentChrome />}>{children}</PageTransition>
            <FloatingContact />
            <SmoothScroll />
          </div>
          {/* Analytics, outside the splash root. No markup in the body: ClickTracker only listens for clicks, and
              UmamiScript (only in builds with a website ID) adds the tracker after hydration. */}
          <ClickTracker />
          <UmamiScript />
          <AiTrafficScript />
          <GoogleAnalytics />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
