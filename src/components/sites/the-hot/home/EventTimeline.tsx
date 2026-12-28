"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, CalendarDays, Ticket } from "lucide-react";
import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { track, trackAttrs } from "@/lib/analytics";
import { site } from "../../nokto/site";
import { Heading, Section, Text, cx } from "../../nokto/ui";
import { useClientNow } from "../events/EventClock";
import { recentEventsHref } from "./content";
import { getEventDate, getEventTimeRange, orderEventsByDate, pickFeaturedEvent, type HomeEvent } from "./events";
import { HomeClosing } from "./HomeClosing";
import { ImageLightbox } from "./ImageLightbox";
import { followScroll } from "./timelineScroll";
import line from "./EventTimeline.module.css";
import styles from "./HomeContent.module.css";

export function EventTimeline({ events, initialNow }: { events: HomeEvent[]; initialNow?: number }) {
  const t = useTranslations("home.events");
  const locale = useLocale();
  const reduce = useReducedMotion() ?? false;
  const clientNow = useClientNow();
  const now = clientNow ?? initialNow ?? null;
  const ordered = orderEventsByDate(events);
  const featuredId = now === null ? undefined : pickFeaturedEvent(events, now)?.id;
  const [opened, setOpened] = useState<HomeEvent | null>(null);
  const [brokenPosters, setBrokenPosters] = useState<Record<string, true>>({});
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = timelineRef.current;
    if (root) return followScroll(root, reduce);
  }, [reduce, ordered.length, featuredId]);

  const openPoster = (event: HomeEvent) => {
    setOpened(event);
    track("event_view", { event_id: event.id });
  };
  const byPoster = new Map(ordered.filter(event => !brokenPosters[event.poster]).map(event => [event.poster, event]));
  if (opened && !brokenPosters[opened.poster]) byPoster.set(opened.poster, opened);
  const posters = [...byPoster.values()];
  const images = posters.map(event => {
    const subtitle = event.subtitle?.trim();
    const caption = [event.illustrative ? t("sample") : "", subtitle].filter(Boolean).join(" · ") || undefined;
    return { src: event.poster, alt: event.posterAlt, title: event.title, caption };
  });

  return (
    <Section id="events" padY="lg" tone="background" relative isolate className={cx(styles.contentSection, styles.eventsSection)} aria-labelledby="home-events-title">
      <header className={styles.sectionHeader}>
        <div className={styles.headerCopy}>
          <Text variant="label" tone="accent" className={styles.sectionLabel}><Ticket aria-hidden size={15} /> {t("label")}</Text>
          <Heading as="h2" level="h1" id="home-events-title" className={styles.sectionTitle}>
            {locale === "en" ? t("title") : <>Sự kiện <span className={styles.titleLine}>sắp tới</span></>}
          </Heading>
          <Text tone="muted" measure="comfort" className={styles.headerDescription}>{t("description")}</Text>
        </div>
        <div className={styles.headerAside}>
          <a href={recentEventsHref} target="_blank" rel="noreferrer" className={styles.textLink} {...trackAttrs("social_click", { network: "facebook" })}>{t("facebookSchedule")} <ArrowUpRight aria-hidden size={18} /></a>
        </div>
      </header>

      {ordered.length === 0 ? (
        <div className={styles.emptyState}>
          <CalendarDays aria-hidden size={30} strokeWidth={1.2} className="text-accent" />
          <Heading as="h3" level="h2">{t("empty.all.title")}</Heading>
          <Text tone="muted" measure="comfort">{t("empty.all.body")}</Text>
          <a href={site.socialHref} target="_blank" rel="noreferrer" className={styles.textLink} {...trackAttrs("contact_click", { method: "facebook", location: "event" })}>{t("facebookLink")} <ArrowUpRight aria-hidden size={16} /></a>
        </div>
      ) : (
        <div ref={timelineRef} className={line.timeline}>
          <span className={line.rail} aria-hidden="true"><i /><u /></span>
          <ol className={line.list}>
            {ordered.map(event => {
              const featured = event.id === featuredId;
              const date = getEventDate(event, locale);
              const hours = getEventTimeRange(event, locale);
              const hasPoster = !brokenPosters[event.poster];
              const openLabel = t(event.illustrative ? "openImage" : "openPoster", { title: event.title });
              const details = [
                event.timing.kind === "announcement" ? t("announcement") : null,
                event.subtitle?.trim(),
                hours ? t("localTime", { hours }) : null,
                event.illustrative ? t("sample") : null,
              ].filter(Boolean).join(" · ");
              const source = featured && event.sourceHref && <a href={event.sourceHref} target="_blank" rel="noreferrer" className={line.action} {...trackAttrs("social_click", { network: "facebook" })}>{t("source")} <ArrowUpRight aria-hidden size={16} /></a>;
              const image = (
                <Image
                  src={event.poster}
                  alt={event.posterAlt}
                  fill
                  sizes={featured ? "(max-width: 639px) 100vw, (max-width: 1023px) 200px, 250px" : "(max-width: 639px) 78px, (max-width: 1023px) 190px, 350px"}
                  onError={() => setBrokenPosters(prev => (prev[event.poster] ? prev : { ...prev, [event.poster]: true }))}
                />
              );
              return (
                <li key={event.id} className={cx(line.row, featured && line.featured)}>
                  <b className={line.dot} aria-hidden="true" />
                  <div className={line.card}>
                    <p className={cx(line.date, event.timing.kind === "announcement" && line.dateText)}>
                      {event.timing.kind === "scheduled" ? <time dateTime={event.timing.startsAt}>{date.label}</time> : date.label}
                    </p>
                    <div className={line.name}>
                      <h3>{event.title}</h3>
                      {details && <p className={line.details}>{details}</p>}
                      {featured && event.description && <p className={line.description}>{event.description}</p>}
                      {featured && (
                        <div className={line.actions}>
                          <Link href={site.cta.href} className={line.book} {...trackAttrs("booking_cta_click", { location: "event" })}>{t("book")}</Link>
                          {hasPoster && <button type="button" className={line.action} onClick={() => openPoster(event)}>{t(event.illustrative ? "viewImage" : "viewPoster")} <ArrowUpRight aria-hidden size={16} /></button>}
                          {source}
                        </div>
                      )}
                    </div>
                    {hasPoster && (featured
                      ? <button type="button" className={line.poster} onClick={() => openPoster(event)} aria-label={openLabel} aria-haspopup="dialog">{image}</button>
                      : <>
                          <div className={line.poster}>{image}</div>
                          <button type="button" className={line.hit} onClick={() => openPoster(event)} aria-label={openLabel} aria-haspopup="dialog" />
                        </>)}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className={styles.timelineFooter}>
        <Link href="/events" className={styles.textLink}>
          {t("pastEvents")} <ArrowUpRight aria-hidden size={18} />
        </Link>
      </div>

      <HomeClosing />
      <ImageLightbox images={images} index={opened ? posters.indexOf(opened) : null} onIndexChange={index => setOpened(posters[index])} onClose={() => setOpened(null)} />
    </Section>
  );
}
