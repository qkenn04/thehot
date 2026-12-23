import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { hotImage } from "@/components/sites/nokto/site";
import { ButtonLink, Heading, cx } from "@/components/sites/nokto/ui";
import styles from "./not-found.module.css";

function VinylDisc() {
  return (
    <svg className={styles.vinylDisc} viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="57" fill="#181614" stroke="#4a3e33" strokeWidth="2" />
      <circle cx="60" cy="60" r="49" fill="none" stroke="#2d2722" strokeWidth="1.2" />
      <circle cx="60" cy="60" r="42" fill="none" stroke="#2d2722" strokeWidth="1.2" />
      <circle cx="60" cy="60" r="35" fill="none" stroke="#36302b" strokeWidth="1.2" />
      <path d="M22 36 A46 46 0 0 1 52 15" fill="none" stroke="#fee685" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
      <path d="M98 84 A46 46 0 0 1 68 105" fill="none" stroke="#ff815f" strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
      <circle cx="60" cy="60" r="24" fill="#ff815f" />
      <circle cx="60" cy="60" r="19" fill="none" stroke="#fee685" strokeWidth="1.5" strokeDasharray="3 3" />
      <circle cx="60" cy="60" r="12" fill="#fee685" />
      <circle cx="60" cy="60" r="4.5" fill="#111112" />
    </svg>
  );
}

const portals = [
  { href: "/menu", messageKey: "nav.menu", image: "kitchen.jpg", imageClass: styles.portalFoodImage },
  { href: "/events", messageKey: "nav.events", image: "space.jpg", imageClass: styles.portalEventsImage },
] as const;

export default function NotFound() {
  const t = useTranslations();
  return (
    <main id="main-content" className={cx("section-pad relative isolate flex min-h-dvh w-full flex-col bg-background", styles.stage)}>
      <div className={styles.stageStripe} aria-hidden="true" />
      <div className={styles.stageGrid} aria-hidden="true" />
      <div className={styles.poster}>
        <div className={styles.vinyl404} aria-hidden="true">
          <span>4</span>
          <VinylDisc />
          <span>4</span>
        </div>
        <Heading as="h1" level="h1" italic className={styles.headline}>
          {t("notFound.title")}
        </Heading>
        <div className={styles.primaryWrap}>
          <ButtonLink href="/" className={styles.primaryButton}>
            {t("error.home")}
          </ButtonLink>
        </div>
        <div className={styles.portals}>
          {portals.map(({ href, messageKey, image, imageClass }) => (
            <Link key={href} href={href} className={styles.portal}>
              <Image
                src={hotImage(image)}
                alt=""
                fill
                loading="eager"
                sizes="(min-width: 64rem) 26rem, 45vw"
                className={cx(styles.portalImage, imageClass)}
              />
              <span className={styles.portalScrim} aria-hidden="true" />
              <span className={styles.portalLabel}>{t(messageKey)}</span>
              <span className={styles.portalIcon} aria-hidden="true">
                <ArrowUpRight size={16} strokeWidth={2} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
