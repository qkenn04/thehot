"use client";

import { useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { track, trackAttrs } from "@/lib/analytics";
import {
  formatArchiveMonthLabel,
  selectMonthEvents,
  type ArchiveMonth,
} from "@/lib/events/archive";
import type { Locale } from "@/i18n/routing";
import { site } from "../../nokto/site";
import { ButtonLink, Heading, Section, Stack, Text, cx } from "../../nokto/ui";
import { getEventDate, getEventStatus, type HomeEvent } from "../home/events";
import homeStyles from "../home/HomeContent.module.css";
import { ImageLightbox } from "../home/ImageLightbox";
import { useClientNow } from "./EventClock";
import styles from "./EventsArchive.module.css";

export function EventsMonthView({
  month,
  events,
  locale,
  initialNow,
}: {
  month: ArchiveMonth;
  events: readonly HomeEvent[];
  locale: Locale;
  initialNow: number;
}) {
  const tArchive = useTranslations("eventsArchive");
  const tHome = useTranslations("home.events");
  const now = useClientNow() ?? initialNow;
  const [selected, setSelected] = useState<HomeEvent | null>(null);
  const [brokenPosters, setBrokenPosters] = useState<Record<string, true>>({});
  const monthLabel = formatArchiveMonthLabel(month.slug, locale);

  const orderedEvents = selectMonthEvents(events, now);
  const isSingle = orderedEvents.length === 1;
  const isDouble = orderedEvents.length === 2;

  const openPoster = (event: HomeEvent) => {
    setSelected(event);
    track("event_view", { event_id: event.id });
  };

  const byPoster = new Map(
    orderedEvents
      .filter((event) => !brokenPosters[event.poster])
      .map((event) => [event.poster, event]),
  );
  if (selected && !brokenPosters[selected.poster]) {
    byPoster.set(selected.poster, selected);
  }
  const posters = [...byPoster.values()];
  const images = posters.map((event) => {
    const subtitle = event.subtitle?.trim();
    const caption =
      [event.illustrative ? tHome("sample") : "", subtitle].filter(Boolean).join(" · ") ||
      undefined;
    return { src: event.poster, alt: event.posterAlt, title: event.title, caption };
  });

  const gridClass = isSingle
    ? styles.eventsGridSingle
    : isDouble
      ? styles.eventsGridDouble
      : styles.eventsGrid;

  const posterSizes = isSingle
    ? "(min-width: 1024px) 320px, (min-width: 640px) 240px, 90vw"
    : isDouble
      ? "(min-width: 1024px) 240px, (min-width: 640px) 340px, 90vw"
      : "(min-width: 1024px) 380px, (min-width: 640px) 340px, 90vw";

  return (
    <Section
      as="div"
      padY="none"
      className={cx(
        styles.archivePage,
        "bg-background pt-[8.5rem] pb-20 sm:pt-[10.5rem] md:pt-48 lg:pt-52 xl:pt-[13.25rem]",
      )}
    >
      <div className="mx-auto max-w-[80rem]">
        <nav
          aria-label={tArchive("breadcrumbLabel")}
          className="type-label text-xs! mb-5 flex flex-wrap items-baseline gap-x-2 text-muted"
        >
          <Link
            href="/events"
            className="inline-flex min-h-11 items-center py-2.5 -my-2.5 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            {tArchive("title")}
          </Link>
          <span aria-hidden>/</span>
          <span aria-current="page" className="text-foreground">
            {monthLabel}
          </span>
        </nav>

        <div className={styles.monthHeader}>
          <Stack gap={2} className="min-w-0">
            <Heading as="h1" level="h1" className="leading-[1.15]! tracking-tight!">
              {monthLabel}
            </Heading>
            <Text variant="small" tone="muted">
              {tArchive("count", { count: orderedEvents.length })}
            </Text>
          </Stack>

          {(month.previousSlug || month.nextSlug) && (
            <div className={styles.monthNav}>
              {month.previousSlug && (
                <ButtonLink href={`/events/${month.previousSlug}`} variant="ghost" className="min-h-11">
                  <ArrowLeft aria-hidden size={16} />
                  {tArchive("previousMonth")}
                </ButtonLink>
              )}
              {month.nextSlug && (
                <ButtonLink href={`/events/${month.nextSlug}`} variant="ghost" className="min-h-11">
                  {tArchive("nextMonth")}
                  <ArrowRight aria-hidden size={16} />
                </ButtonLink>
              )}
            </div>
          )}
        </div>

        <ul className={gridClass}>
          {orderedEvents.map((event, index) => {
            const status = getEventStatus(event, now);
            const date = getEventDate(event, locale);
            const subtitle = event.subtitle?.trim();
            const posterMissing = Boolean(brokenPosters[event.poster]);
            return (
              <li key={event.id} className="min-w-0">
                <article
                  id={event.id}
                  className={cx(
                    styles.archiveCard,
                    isSingle && styles.archiveCardHorizontal,
                    isDouble && styles.archiveCardDouble,
                  )}
                  aria-labelledby={`archive-event-${event.id}`}
                >
                  {!posterMissing && (
                    <div className={styles.archivePosterWrap}>
                      <button
                        type="button"
                        className={styles.archivePoster}
                        onClick={() => openPoster(event)}
                        aria-label={tHome("openPoster", { title: event.title })}
                        aria-haspopup="dialog"
                      >
                        <Image
                          src={event.poster}
                          alt=""
                          aria-hidden="true"
                          fill
                          sizes={posterSizes}
                          className={styles.archivePosterBackdrop}
                        />
                        <Image
                          src={event.poster}
                          alt={event.posterAlt}
                          fill
                          priority={index === 0}
                          sizes={posterSizes}
                          className="object-contain object-center"
                          onError={() =>
                            setBrokenPosters((prev) =>
                              prev[event.poster] ? prev : { ...prev, [event.poster]: true },
                            )
                          }
                        />
                        <span className={cx(homeStyles.photoExpand, styles.archiveExpand)} aria-hidden>
                          <Maximize2 size={16} strokeWidth={1.5} />
                        </span>
                      </button>
                      <span className={cx(homeStyles.dateTicket, styles.monthDateTicket)}>
                        {event.timing.kind === "scheduled" ? (
                          <time dateTime={event.timing.startsAt}>{date.label}</time>
                        ) : (
                          <span>{date.label}</span>
                        )}
                        {date.year && <span>{date.year}</span>}
                      </span>
                    </div>
                  )}

                  <div className={cx(styles.archiveBody, !posterMissing && styles.archiveBodyWithTicket)}>
                    <Heading
                      as="h2"
                      level="category"
                      italic
                      balance={false}
                      id={`archive-event-${event.id}`}
                      className="leading-[1.2]!"
                    >
                      {event.title}
                    </Heading>

                    {posterMissing && (
                      <span className={cx(homeStyles.dateTicket, styles.monthDateTicketInline)}>
                        {event.timing.kind === "scheduled" ? (
                          <time dateTime={event.timing.startsAt}>{date.label}</time>
                        ) : (
                          <span>{date.label}</span>
                        )}
                        {date.year && <span>{date.year}</span>}
                      </span>
                    )}

                    {subtitle && (
                      <Text variant="small" tone="accent">
                        {subtitle}
                      </Text>
                    )}

                    {(status === "live" || status === "upcoming") && (
                      <span
                        className={cx(
                          homeStyles.eventStatus,
                          status === "live" && homeStyles.statusLive,
                          status === "upcoming" && homeStyles.statusUpcoming,
                        )}
                      >
                        <span aria-hidden />
                        {tHome(`status.${status}`)}
                      </span>
                    )}

                    {event.captionBody && (
                      <Text
                        variant="small"
                        tone="muted"
                        className={cx(
                          "leading-relaxed",
                          isSingle
                            ? styles.archiveCaptionSingle
                            : isDouble
                              ? styles.archiveCaptionDouble
                              : styles.archiveCaption,
                        )}
                      >
                        {event.captionBody}
                      </Text>
                    )}

                    {(event.sourceHref || status === "live" || status === "upcoming") && (
                      <div className={styles.archiveActions}>
                        {event.sourceHref && (
                          <a
                            href={event.sourceHref}
                            target="_blank"
                            rel="noreferrer"
                            className={homeStyles.textLink}
                            {...trackAttrs("social_click", { network: "instagram" })}
                          >
                            {tHome("source")} <ArrowUpRight aria-hidden size={16} />
                          </a>
                        )}
                        {(status === "live" || status === "upcoming") && (
                          <ButtonLink
                            href={site.cta.href}
                            className={cx(homeStyles.eventBook, "min-h-11")}
                            {...trackAttrs("booking_cta_click", { location: "event" })}
                          >
                            {tHome("book")} <ArrowUpRight aria-hidden size={16} />
                          </ButtonLink>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </div>

      <ImageLightbox
        images={images}
        index={selected ? posters.indexOf(selected) : null}
        onIndexChange={(index) => setSelected(posters[index])}
        onClose={() => setSelected(null)}
      />
    </Section>
  );
}
