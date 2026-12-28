"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, CalendarDays, Ticket } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { track, trackAttrs } from "@/lib/analytics";
import { site } from "../../nokto/site";
import { Heading, Section, Text, cx } from "../../nokto/ui";
import { useClientNow } from "../events/EventClock";
import { recentEventsHref } from "./content";
import { getEventDate, getEventStatus, getEventTimeRange, isEventOn, orderEventsByDate, pickDefaultEvent, type HomeEvent } from "./events";
import { HomeClosing } from "./HomeClosing";
import { ImageLightbox } from "./ImageLightbox";
import { revealOnScroll } from "./motion";
import board from "./EventTimeline.module.css";
import styles from "./HomeContent.module.css";

export function EventTimeline({ events, initialNow }: { events: HomeEvent[]; initialNow?: number }) {
  const t = useTranslations("home.events");
  const locale = useLocale();
  const reduce = useReducedMotion() ?? false;
  const clientNow = useClientNow();
  const now = clientNow ?? initialNow ?? null;
  const ordered = orderEventsByDate(events);
  const [picked, setPicked] = useState<string | null>(null);
  const [visited, setVisited] = useState<Record<string, true>>({});
  const [announcement, setAnnouncement] = useState("");
  const [opened, setOpened] = useState<HomeEvent | null>(null);
  const [brokenPosters, setBrokenPosters] = useState<Record<string, true>>({});
  const rowRef = useRef<HTMLDivElement>(null);
  const currentId = (ordered.find(event => event.id === picked) ?? pickDefaultEvent(events, now))?.id;
  const current = ordered.findIndex(event => event.id === currentId);

  useEffect(() => {
    const row = rowRef.current;
    const tile = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !tile) return;
    const left = tile.offsetLeft - (row.clientWidth - tile.offsetWidth) / 2;
    row.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  }, [currentId, reduce]);

  const select = (event: HomeEvent) => {
    if (event.id === currentId) return;
    setVisited(prev => ({ ...prev, ...(currentId ? { [currentId]: true } : {}), [event.id]: true }));
    setPicked(event.id);
  };
  const choose = (event: HomeEvent) => {
    select(event);
    setAnnouncement(`${getEventDate(event, locale).label} ${event.title}`);
  };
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
      <motion.header {...revealOnScroll(reduce)} className={styles.sectionHeader}>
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
      </motion.header>

      <div aria-live="polite" className="sr-only">{announcement}</div>

      {ordered.length === 0 ? (
        <motion.div {...revealOnScroll(reduce)} className={styles.emptyState}>
          <CalendarDays aria-hidden size={30} strokeWidth={1.2} className="text-accent" />
          <Heading as="h3" level="h2">{t("empty.all.title")}</Heading>
          <Text tone="muted" measure="comfort">{t("empty.all.body")}</Text>
          <a href={site.socialHref} target="_blank" rel="noreferrer" className={styles.textLink} {...trackAttrs("contact_click", { method: "facebook", location: "event" })}>{t("facebookLink")} <ArrowUpRight aria-hidden size={16} /></a>
        </motion.div>
      ) : (
        <motion.div {...revealOnScroll(reduce, 0.06)} className={board.scene}>
          <div className={board.board}>
            {ordered.map((event, index) => {
              const active = index === current;
              const status = now === null ? null : getEventStatus(event, now);
              const bookable = now !== null && (status === "upcoming" || isEventOn(event, now));
              const date = getEventDate(event, locale);
              const hours = getEventTimeRange(event, locale);
              const subtitle = event.subtitle?.trim();
              const hasPoster = !brokenPosters[event.poster];
              const loadPoster = Math.abs(index - current) <= 1 || visited[event.id];
              const badge = event.timing.kind === "announcement" ? t("announcement") : status && status !== "past" ? t(`status.${status}`) : null;
              return (
                <article key={event.id} className={cx(board.slide, active && board.shown, !hasPoster && board.noPoster)} aria-labelledby={`event-${event.id}`}>
                  <div className={board.info}>
                    <p className={cx(board.date, event.timing.kind === "announcement" ? board.dateText : date.label.length > 5 && board.dateLong)}>
                      {event.timing.kind === "scheduled" ? <time dateTime={event.timing.startsAt}>{date.label}</time> : date.label}
                    </p>
                    <div className={board.copy}>
                      {(badge || event.illustrative) && <p className={board.badge}>{[badge, event.illustrative ? t("sample") : null].filter(Boolean).join(" · ")}</p>}
                      <h3 id={`event-${event.id}`} className={board.name}>{event.title}</h3>
                      {subtitle && <p className={board.line}>{subtitle}</p>}
                      {hours && <p className={board.line}>{t("localTime", { hours })}</p>}
                      {event.description && <p className={board.description}>{event.description}</p>}
                    </div>
                    <div className={board.actions}>
                      {bookable && <Link href={site.cta.href} className={board.book} {...trackAttrs("booking_cta_click", { location: "event" })}>{t("book")}</Link>}
                      {status === "past" && <em className={board.past}>{t("status.past")}</em>}
                      {hasPoster && <button type="button" className={board.action} onClick={() => openPoster(event)}>{t(event.illustrative ? "viewImage" : "viewPoster")} <ArrowUpRight aria-hidden size={16} /></button>}
                      {event.sourceHref && <a href={event.sourceHref} target="_blank" rel="noreferrer" className={board.action} {...trackAttrs("social_click", { network: "facebook" })}>{t("source")} <ArrowUpRight aria-hidden size={16} /></a>}
                    </div>
                  </div>
                  {hasPoster && (
                    <button type="button" className={board.poster} onClick={() => openPoster(event)} aria-label={t(event.illustrative ? "openImage" : "openPoster", { title: event.title })} aria-haspopup="dialog">
                      {loadPoster && (
                        <Image
                          src={event.poster}
                          alt={event.posterAlt}
                          fill
                          sizes="(max-width: 32rem) 100vw, 512px"
                          className={board.image}
                          onError={() => setBrokenPosters(prev => (prev[event.poster] ? prev : { ...prev, [event.poster]: true }))}
                        />
                      )}
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          {ordered.length > 1 && (
            <div ref={rowRef} className={cx(board.row, ordered.length > 6 && board.rowScroll)}>
              {ordered.map((event, index) => (
                <button
                  key={event.id}
                  type="button"
                  className={cx(board.tile, now !== null && getEventStatus(event, now) !== "past" && board.tileNext)}
                  aria-pressed={index === current}
                  onPointerMove={pointer => { if (pointer.pointerType === "mouse") select(event); }}
                  onFocus={() => choose(event)}
                  onClick={() => choose(event)}
                >
                  <span className={board.face}>
                    <b>{getEventDate(event, locale).label}</b>
                    <span>{event.title}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </motion.div>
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
