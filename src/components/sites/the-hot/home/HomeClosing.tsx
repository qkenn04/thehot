"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "@/i18n/navigation";
import { trackAttrs } from "@/lib/analytics";
import { site } from "../../nokto/site";
import { cx } from "../../nokto/ui";
import { pourBeer } from "./beerCanvas";
import styles from "./HomeClosing.module.css";

export function HomeClosing() {
  const t = useTranslations("home.closing");
  const nav = useTranslations("nav");
  const locale = useLocale();
  const glassRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buttonRef = useRef<HTMLSpanElement>(null);
  const title = locale === "en" ? t("title") : <><span>Tối nay gặp nhau</span>{" "}<span>ở The Hot?</span></>;

  useEffect(() => {
    const glass = glassRef.current?.querySelector("a");
    if (glass && canvasRef.current && buttonRef.current) return pourBeer(glass, canvasRef.current, buttonRef.current);
  }, []);

  return (
    <div ref={glassRef} className={styles.frame}>
      <Link href={site.cta.href} className={styles.closing} {...trackAttrs("booking_cta_click", { location: "closing" })}>
        <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
        <div className={cx(styles.lead, styles.dry)}>
          <h2 className={styles.title}>{title}</h2>
          <span className={styles.note}>{t("note")}</span>
        </div>
        <div className={cx(styles.lead, styles.wet)} aria-hidden="true">
          <p className={styles.title}>{title}</p>
          <span className={styles.note}>{t("note")}</span>
        </div>
        <span ref={buttonRef} className={styles.button}>{nav("reservation")} <ArrowUpRight aria-hidden strokeWidth={2.6} /></span>
      </Link>
    </div>
  );
}
