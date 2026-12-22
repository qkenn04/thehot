"use client";

import { useTranslations } from "next-intl";
import { CalendarCheck, Phone } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Link, usePathname } from "@/i18n/navigation";
import { siFacebook, siMessenger, siZalo } from "simple-icons";
import { trackAttrs } from "@/lib/analytics";
import { site } from "../nokto/site";
import styles from "./FloatingContact.module.css";

function BrandIcon({ path, size = 20 }: { path: string; size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d={path} />
    </svg>
  );
}

const contactItems = [
  { label: "Messenger", href: site.messengerHref, icon: <BrandIcon path={siMessenger.path} />, className: styles.messenger, method: "messenger" },
  { label: "Facebook", href: site.socialHref, icon: <BrandIcon path={siFacebook.path} />, className: styles.facebook, method: "facebook" },
  { label: "Zalo", href: site.zaloHref, icon: <BrandIcon path={siZalo.path} size={32} />, className: styles.zalo, method: "zalo" },
  { label: "Gọi The Hot", href: site.phoneHref, icon: <Phone aria-hidden size={20} strokeWidth={1.8} />, className: styles.phone, method: "phone" },
] as const;

/** Fixed reservation CTA and quick contact bubbles for the restaurant's most useful channels. */
export function FloatingContact() {
  const pathname = usePathname();
  const t = useTranslations();
  const reduce = useReducedMotion() ?? false;

  if (pathname === "/reservation") return null;

  return (
    <aside className={styles.shell} aria-label={t("common.quickContact")} data-floating-contact="">
      <div className={styles.bubbles}>
        {contactItems.map(({ label, href, icon, className, method }, index) => (
          <motion.a
            key={label}
            href={href}
            {...trackAttrs("contact_click", { method, location: "floating" })}
            target={href.startsWith("tel:") ? undefined : "_blank"}
            rel={href.startsWith("tel:") ? undefined : "noreferrer"}
            aria-label={method === "phone" ? t("common.call") : label}
            className={`${styles.bubble} ${className}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.7, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: reduce ? 0.15 : 0.45, delay: reduce ? 0 : 0.08 * index, type: "spring", stiffness: 300, damping: 20 }}
            whileHover={reduce ? undefined : { scale: 1.1, y: -3 }}
            whileTap={reduce ? undefined : { scale: 0.94 }}
          >
            {icon}
            <span className={styles.bubbleLabel}>{method === "phone" ? t("common.call") : label}</span>
          </motion.a>
        ))}
      </div>
      <motion.div
        className={styles.bookingWrap}
        initial={reduce ? { opacity: 0 } : { opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: reduce ? 0.15 : 0.55, delay: reduce ? 0 : 0.28 }}
      >
        <Link href={site.cta.href} className={styles.bookingCta} {...trackAttrs("booking_cta_click", { location: "floating" })}>
          <CalendarCheck aria-hidden size={19} strokeWidth={1.8} />
          <span>{t("nav.reservation")}</span>
        </Link>
      </motion.div>
    </aside>
  );
}
