"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { trackAttrs } from "@/lib/analytics";
import { site } from "../../nokto/site";
import styles from "./HomeClosing.module.css";

export function HomeClosing() {
  const t = useTranslations("home.closing");
  const nav = useTranslations("nav");
  const locale = useLocale();
  return (
    <div className={styles.frame}>
      <Link href={site.cta.href} className={styles.closing} {...trackAttrs("booking_cta_click", { location: "closing" })}>
        <div className={styles.lead}>
          <h2 className={styles.title}>{locale === "en" ? t("title") : <><span>Tối nay gặp nhau</span>{" "}<span>ở The Hot?</span></>}</h2>
          <span className={styles.note}>{t("note")}</span>
        </div>
        <span className={styles.action}>
          <span className={styles.label}>{nav("reservation")} <ArrowUpRight aria-hidden className={styles.arrow} /></span>
        </span>
      </Link>
    </div>
  );
}
