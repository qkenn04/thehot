"use client";

import { useLocale, useTranslations } from "next-intl";
import NextLink from "next/link";
import { Fragment } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { cx } from "../ui";

const LOCALE_META = {
  vi: { code: "VI", labelKey: "languageVi" },
  en: { code: "EN", labelKey: "languageEn" },
} as const;

export function LanguageSwitch({ onNavigate }: { onNavigate?: () => void }) {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("nav");
  const isBlogDetail = pathname.startsWith("/blog/");
  const locales = ["vi", "en"] as const;

  return (
    <div
      role="group"
      aria-label={t("languageLabel")}
      className="inline-flex items-center gap-0 sm:gap-0.5"
    >
      {locales.map((targetLocale, index) => {
        const active = locale === targetLocale;
        const { code, labelKey } = LOCALE_META[targetLocale];
        const SwitchLink = targetLocale === "vi" ? NextLink : Link;
        const href = isBlogDetail && !active ? "/blog" : pathname;
        return (
          <Fragment key={targetLocale}>
            {index > 0 ? (
              <span aria-hidden="true" className="select-none text-muted leading-none text-small">
                /
              </span>
            ) : null}
            <SwitchLink
              href={href}
              {...(targetLocale === "vi" ? {} : { locale: targetLocale })}
              prefetch={active ? undefined : false}
              lang={targetLocale}
              hrefLang={targetLocale}
              aria-current={active ? "true" : undefined}
              onClick={onNavigate}
              className={cx(
                "inline-flex items-center justify-center transition-colors duration-[var(--duration-fast)] hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
                "min-h-11 min-w-11 sm:min-w-6 px-0 sm:px-1 py-3 -my-3 leading-none text-small uppercase tracking-[var(--tracking-label)]",
                active ? "font-semibold text-foreground" : "text-muted",
              )}
            >
              <span aria-hidden="true" className="inline-flex h-full items-center leading-none">{code}</span>
              <span className="sr-only">{t(labelKey)}</span>
            </SwitchLink>
          </Fragment>
        );
      })}
    </div>
  );
}
