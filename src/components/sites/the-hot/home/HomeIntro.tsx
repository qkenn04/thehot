import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { trackAttrs } from "@/lib/analytics";
import { site } from "../../nokto/site";
import { Heading, Section, Stack, Text, cx } from "../../nokto/ui";
import styles from "./HomeContent.module.css";

const inlineLink =
  "py-[2px] text-accent underline decoration-1 underline-offset-4 transition-colors duration-[var(--duration-fast)] hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

export function HomeIntro() {
  const t = useTranslations();
  const english = useLocale() === "en";
  return (
    <Section id="gioi-thieu" padY="lg-tight" tone="background" relative isolate className={styles.contentSection} aria-labelledby="home-intro-title">
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-16">
        <header className={cx(styles.sectionHeader, "lg:mb-0!")}>
          <div className={styles.headerCopy}>
            <Text variant="label" tone="accent" className={styles.sectionLabel}>{t("common.siteLabel")}</Text>
            <Heading as="h2" level="h1" id="home-intro-title" className={styles.sectionTitle}>
              {english ? t("home.intro.title") : <>Quán nhậu ngoài trời cho hội bạn <span className={cx(styles.titleLine, styles.titleNeon)}>ở Đà Lạt.</span></>}
            </Heading>
          </div>
        </header>
        <Stack gap={5}>
          <Text tone="muted" measure="wide">
            {t.rich("home.intro.venue", {
              garden: () => <Link href="/beer-garden" className={inlineLink}>{t("home.intro.gardenLink")}</Link>,
            })}
          </Text>
          <Text tone="muted" measure="wide">
            {t("home.intro.menu")}
          </Text>
          <Text tone="muted" measure="wide">
            {t.rich("home.intro.plans", {
              menu: () => <Link href="/menu/list" className={inlineLink}>{t("home.intro.menuLink")}</Link>,
              events: () => <a href="#events" className={inlineLink}>{t("home.intro.eventsLink")}</a>,
              book: () => <Link href={site.cta.href} className={inlineLink} {...trackAttrs("booking_cta_click", { location: "intro" })}>{t("home.intro.bookingLink")}</Link>,
              phone: () => <a href={site.phoneHref} className={inlineLink} {...trackAttrs("contact_click", { method: "phone", location: "intro" })}>{site.phone}</a>,
            })}
          </Text>
        </Stack>
      </div>
    </Section>
  );
}
