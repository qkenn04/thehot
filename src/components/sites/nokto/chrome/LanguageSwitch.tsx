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

const VARIANT_CLASSES = {
  header: {
    link: "min-h-6 min-w-6 px-1 py-3 -my-3 leading-none text-small uppercase tracking-[var(--tracking-label)]",
    separator: "leading-none text-small",
  },
  menu: {
    link: "type-label h-8 min-w-6 px-1 leading-none",
    separator: "type-label leading-none",
  },
} as const;

export function LanguageSwitch({
  variant = "header",
  onNavigate,
  className,
}: {
  variant?: keyof typeof VARIANT_CLASSES;
  onNavigate?: () => void;
  className?: string;
}) {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("nav");
  const isBlogDetail = pathname.startsWith("/blog/");
  const locales = ["vi", "en"] as const;
  const styles = VARIANT_CLASSES[variant];

  return (
    <div
      role="group"
      aria-label={t("languageLabel")}
      data-language-switch={variant}
      className={cx("inline-flex items-center gap-0.5", variant === "menu" && "-mx-1", className)}
    >
      {locales.map((targetLocale, index) => {
        const active = locale === targetLocale;
        const { code, labelKey } = LOCALE_META[targetLocale];
        const SwitchLink = targetLocale === "vi" ? NextLink : Link;
        const href =
          isBlogDetail && !active ? "/blog"
          : pathname === "/hoi-dap" && targetLocale === "en" ? "/faq"
          : pathname === "/faq" && targetLocale === "vi" ? "/hoi-dap"
          : pathname;
        return (
          <Fragment key={targetLocale}>
            {index > 0 ? (
              <span aria-hidden="true" className={cx("select-none text-muted", styles.separator)}>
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
                styles.link,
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
