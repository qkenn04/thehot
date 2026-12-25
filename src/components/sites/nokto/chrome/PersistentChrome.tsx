"use client";

import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { X } from "lucide-react";
import Image from "next/image";
import { Link, usePathname } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { trackAttrs } from "@/lib/analytics";
import { EASE_CINEMA } from "../motion";
import { addressForLocale, navMessage, site } from "../site";
import { cx } from "../ui";
import { Backdrop } from "./Backdrop";
import { BrandMark, LOGO_SIZES } from "./BrandMark";
import { LanguageSwitch } from "./LanguageSwitch";
import { InfoItem } from "./SiteFooter";

type NavItemProps = {
  label: string;
  href: string;
  index: number;
  isActive: boolean;
  delay: number;
  reduce: boolean;
};

function NavLogo() {
  return (
    <span
      aria-hidden
      className="inline-flex h-[1em] shrink-0 translate-y-[0.03em] items-center opacity-0 transition-[opacity,scale,rotate] duration-500 ease-cinema group-hover:opacity-100 motion-safe:scale-90 motion-safe:-rotate-6 motion-safe:group-hover:scale-100 motion-safe:group-hover:rotate-0"
    >
      <Image
        src={site.logo.src}
        alt=""
        width={site.logo.width}
        height={site.logo.height}
        sizes={LOGO_SIZES}
        style={{ aspectRatio: `${site.logo.width} / ${site.logo.height}` }}
        className="block h-full w-auto"
      />
    </span>
  );
}

function NavItem({ label, href, index, isActive, delay, reduce }: NavItemProps) {
  return (
    <motion.li
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: EASE_CINEMA }}
      className="group relative border-b border-border-subtle"
    >
      <Link
        href={href}
        {...(href === site.cta.href ? trackAttrs("booking_cta_click", { location: "nav" }) : {})}
        aria-current={isActive ? "page" : undefined}
        className={`relative flex w-full items-baseline gap-6 py-[clamp(0.35rem,1.2vh,1.1rem)] transition-colors duration-[var(--duration-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent lg:py-[clamp(0.35rem,1.2vh,1.4rem)] ${
          isActive ? "text-accent" : "text-foreground hover:text-accent"
        }`}
      >
        <span className="type-label min-w-6 shrink-0 tabular-nums text-muted">{String(index).padStart(2, "0")}</span>
        <span
          className="flex flex-1 items-center gap-3 font-display text-[clamp(2.25rem,min(6.2vh,10vw),2.75rem)] font-bold uppercase tracking-[-0.02em] leading-[1.15] md:text-[clamp(2.75rem,7vh,4rem)] lg:text-[clamp(2.75rem,7.8vh,5.5rem)]"
        >
          <span>{label}</span>
          <NavLogo />
        </span>
      </Link>
    </motion.li>
  );
}

function MenuLinks({ onClose }: { onClose: () => void }) {
  const t = useTranslations();
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.5, ease: EASE_CINEMA }}
      className="section-pad mt-auto shrink-0 border-t border-border-subtle py-2 sm:py-3"
    >
      <ul className="flex flex-wrap items-center gap-x-8">
        {site.menuLinks.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onClose}
              className="type-label inline-flex min-h-11 items-center text-muted transition-colors duration-[var(--duration-fast)] hover:text-foreground focus-visible:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              {t(navMessage[item.href])}
            </Link>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

/** Fixed "Menu" trigger plus the full-screen navigation dialog. */
function SiteNavigation() {
  const t = useTranslations();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const reduce = useReducedMotion() ?? false;

  // Close the dialog whenever the route or locale changes (adjusting state during render, per React guidance).
  const routeKey = `${locale}:${pathname}`;
  const [lastRouteKey, setLastRouteKey] = useState(routeKey);
  if (routeKey !== lastRouteKey) {
    setLastRouteKey(routeKey);
    setOpen(false);
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Trap focus inside the dialog while it is open.
  useEffect(() => {
    if (!open) return;
    const dialog = document.getElementById("primary-menu");
    if (!dialog) return;
    const focusable = dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    dialog.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <motion.div
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4, ease: EASE_CINEMA }}
        className="section-pad section-pad-y pointer-events-none fixed inset-x-0 top-0 z-[60] flex items-center justify-end"
      >
        <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-border bg-background/90 px-2 py-2 backdrop-blur-sm sm:gap-6 sm:px-4">
          <LanguageSwitch onNavigate={() => setOpen(false)} />
          <button
            type="button"
            aria-expanded={open}
            aria-controls="primary-menu"
            onClick={() => setOpen((value) => !value)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 px-0 py-2 -my-2 text-small uppercase tracking-[var(--tracking-label)] text-foreground transition-colors duration-[var(--duration-fast)] hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent sm:gap-3 sm:px-1"
          >
            {open ? (
              <>
                <span>{t("nav.close")}</span>
                <X aria-hidden className="h-4 w-4" strokeWidth={1.25} />
              </>
            ) : (
              <>
                <span aria-hidden className="hidden h-px w-8 bg-current sm:block" />
                <span>{t("nav.menuTrigger")}</span>
              </>
            )}
          </button>
        </div>
      </motion.div>

      <AnimatePresence>
        {open ? (
          <motion.div
            id="primary-menu"
            role="dialog"
            aria-modal="true"
            aria-label={t("nav.primary")}
            data-lenis-prevent
            tabIndex={-1}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE_CINEMA }}
            className="fixed inset-0 z-50 bg-background focus:outline-none"
          >
            <Backdrop position="absolute" />
            <div className="relative z-10 flex h-full flex-col">
              <div className="section-pad shrink-0 pt-8 pb-3 [@media(height<44rem)]:pt-6 [@media(height<44rem)]:pb-3 max-[22.5rem]:[&_img]:h-12 sm:pt-12 sm:pb-0 md:pt-16 lg:pt-20 xl:pt-24">
                <BrandMark onNavigate={() => setOpen(false)} />
              </div>
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
                <div className="section-pad grid grid-cols-1 items-start gap-6 [@media(height<44rem)]:gap-4 pb-6 pt-[clamp(0.75rem,2.4vh,2rem)] md:pt-8 lg:grid-cols-[1fr_minmax(220px,auto)] lg:gap-20 lg:pb-8 lg:pt-[clamp(0.75rem,2.8vh,2rem)]">
                  <nav aria-label={t("nav.pages")}>
                    <ul className="flex flex-col">
                      {site.nav.map((item, index) => (
                        <NavItem
                          key={item.href}
                          href={item.href}
                          label={t(navMessage[item.href])}
                          index={index + 1}
                          isActive={pathname === item.href || pathname.startsWith(`${item.href}/`)}
                          delay={0.1 + 0.08 * index}
                          reduce={reduce}
                        />
                      ))}
                    </ul>
                  </nav>
                  <motion.aside
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.45, ease: EASE_CINEMA }}
                    className="self-start lg:pt-[clamp(0.5rem,1.9vh,1.4rem)]"
                  >
                    <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:gap-4 md:gap-x-8 md:gap-y-5 lg:grid-cols-1 lg:gap-[clamp(1rem,2.4vh,1.75rem)]">
                      <div className="max-md:col-span-2 lg:col-span-1">
                        <InfoItem label={t("common.addressLabel")} value={addressForLocale(locale)} />
                      </div>
                      <InfoItem label={t("common.hoursLabel")} value={site.hours.display} />
                      <InfoItem
                        label={t("common.phoneLabel")}
                        value={site.phone}
                        href={site.phoneHref}
                        tracking={trackAttrs("contact_click", { method: "phone", location: "nav" })}
                      />
                      <div className="max-md:col-span-2 lg:col-span-1">
                        <InfoItem
                          label="Facebook"
                          value={site.social}
                          href={site.socialHref}
                          tracking={trackAttrs("contact_click", { method: "facebook", location: "nav" })}
                        />
                      </div>
                    </div>
                  </motion.aside>
                </div>
                <MenuLinks onClose={() => setOpen(false)} />
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

/** Logo pinned top-left on inner pages; it fades out over the first 90px of scrolling. */
function FixedBrand({ inset }: { inset: boolean }) {
  const { scrollY } = useScroll();
  const opacity = useTransform(scrollY, [0, 90], [1, 0], { clamp: true });
  return (
    <motion.div
      style={{ opacity }}
      className={cx(
        "section-pad section-pad-y pointer-events-none fixed top-0 z-30 has-focus-visible:opacity-100!",
        inset ? "left-(--wide-inset)" : "left-0",
      )}
    >
      <div className="pointer-events-auto">
        <BrandMark />
      </div>
    </motion.div>
  );
}

/** Chrome that persists across routes: navigation everywhere, backdrop and fixed logo on inner pages. */
export function PersistentChrome() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  return (
    <header>
      <SiteNavigation />
      {!isHome && <Backdrop priority />}
      {!isHome && <FixedBrand inset={pathname !== "/menu"} />}
    </header>
  );
}
