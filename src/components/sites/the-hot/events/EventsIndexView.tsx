"use client";

import { useTranslations } from "next-intl";
import { ArrowUpRight, Maximize2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { track, trackAttrs } from "@/lib/analytics";
import {
  formatArchiveMonthLabel,
  selectEventsIndexGrouping,
  type EventsIndexEvent,
  type EventsIndexMonth,
} from "@/lib/events/archive";
import type { Locale } from "@/i18n/routing";
import { site } from "../../nokto/site";
import { ButtonLink, Heading, Section, Text, cx } from "../../nokto/ui";
import { getEventDate, getEventStatus, type HomeEvent } from "../home/events";
import homeStyles from "../home/HomeContent.module.css";
import { ImageLightbox } from "../home/ImageLightbox";
import { useClientNow } from "./EventClock";
import { findLightboxEventIndex, selectLightboxEvents, toEventLightboxImage } from "./lightbox";
import styles from "./EventsArchive.module.css";

function asHomeEvent(event: EventsIndexEvent): HomeEvent {
  return { ...event, tags: [] };
}

export function EventsIndexView({
  months,
  locale,
  initialNow,
}: {
  months: readonly EventsIndexMonth[];
  locale: Locale;
  initialNow: number;
}) {
  const tArchive = useTranslations("eventsArchive");
  const tHome = useTranslations("home.events");
  const now = useClientNow() ?? initialNow;
  const [selected, setSelected] = useState<EventsIndexEvent | null>(null);
  const [brokenPosters, setBrokenPosters] = useState<Record<string, true>>({});

  const { upcoming, pastMonths } = selectEventsIndexGrouping(months, now);

  const openPoster = (event: EventsIndexEvent) => {
    setSelected(event);
    track("event_view", { event_id: event.id });
  };

  const leadUpcomingEvent =
    upcoming.find((event) => !brokenPosters[event.poster]) ?? upcoming[0] ?? null;

  const posters = selectLightboxEvents(upcoming, brokenPosters);
  const lightboxImages = posters.map((event) => toEventLightboxImage(event, locale));

  const upcomingPosterSizes = "(min-width: 1024px) 256px, (min-width: 768px) 280px, 90vw";
  const pastPosterSizes = "(min-width: 1024px) 245px, (min-width: 640px) 240px, 44vw";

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
        {upcoming.length > 0 ? (
          <section aria-labelledby="upcoming-events-heading">
            <Heading
              as="h1"
              level="h1"
              id="upcoming-events-heading"
              italic
              balance={false}
              className={styles.pageHeading}
            >
              {tArchive.rich("upcomingTitle", {
                neon: (chunks) => <span className={styles.neonText}>{chunks}</span>,
              })}
            </Heading>

            <div className={styles.upcomingPanel}>
              {leadUpcomingEvent && !brokenPosters[leadUpcomingEvent.poster] && (
                <button
                  type="button"
                  className={styles.upcomingPoster}
                  onClick={() => openPoster(leadUpcomingEvent)}
                  aria-label={tHome("openPoster", { title: leadUpcomingEvent.title })}
                  aria-haspopup="dialog"
                >
                  <Image
                    src={leadUpcomingEvent.poster}
                    alt=""
                    aria-hidden="true"
                    fill
                    sizes={upcomingPosterSizes}
                    className={styles.archivePosterBackdrop}
                  />
                  <Image
                    src={leadUpcomingEvent.poster}
                    alt={leadUpcomingEvent.posterAlt}
                    fill
                    priority
                    sizes={upcomingPosterSizes}
                    className="object-contain object-center"
                    onError={() =>
                      setBrokenPosters((prev) =>
                        prev[leadUpcomingEvent.poster]
                          ? prev
                          : { ...prev, [leadUpcomingEvent.poster]: true },
                      )
                    }
                  />
                  <span className={cx(homeStyles.photoExpand, styles.archiveExpand)} aria-hidden>
                    <Maximize2 size={16} strokeWidth={1.5} />
                  </span>
                </button>
              )}

              <ol className={styles.upcomingList}>
                {upcoming.map((event) => {
                  const homeEvent = asHomeEvent(event);
                  const status = getEventStatus(homeEvent, now);
                  const date = getEventDate(homeEvent, locale);
                  const subtitle = event.subtitle?.trim();

                  return (
                    <li key={event.id} className={styles.upcomingRow}>
                      <div className={styles.upcomingDateWrap}>
                        <span className={cx(homeStyles.dateTicket, styles.upcomingDateTicket)}>
                          {event.timing.kind === "scheduled" ? (
                            <time dateTime={event.timing.startsAt}>{date.label}</time>
                          ) : (
                            <span>{date.label}</span>
                          )}
                          {date.year && <span>{date.year}</span>}
                        </span>
                      </div>

                      <div className={styles.upcomingContent}>
                        <div className={styles.upcomingInfo}>
                          <Heading
                            as="h3"
                            level="h3"
                            family="display"
                            italic
                            balance={false}
                            className={styles.upcomingTitle}
                          >
                            {event.title}
                          </Heading>
                          {subtitle && (
                            <Text variant="small" tone="accent">
                              {subtitle}
                            </Text>
                          )}
                          {status === "live" && (
                            <span className={cx(homeStyles.eventStatus, homeStyles.statusLive)}>
                              <span aria-hidden />
                              {tHome("status.live")}
                            </span>
                          )}
                        </div>

                        <div className={styles.upcomingAction}>
                          <ButtonLink
                            href={site.cta.href}
                            className={cx(styles.upcomingBook, "min-h-11")}
                            {...trackAttrs("booking_cta_click", { location: "event" })}
                          >
                            {tHome("book")} <ArrowUpRight aria-hidden size={16} />
                          </ButtonLink>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>
        ) : (
          <Heading
            as="h1"
            level="h1"
            italic
            balance={false}
            className={styles.pageHeading}
          >
            {tArchive("title")}
          </Heading>
        )}

        {pastMonths.length > 0 && (
          <section
            aria-labelledby="past-events-heading"
            className={upcoming.length > 0 ? "mt-14 sm:mt-16" : undefined}
          >
            <Heading
              as="h2"
              level="h2"
              id="past-events-heading"
              italic
              balance={false}
              className={styles.pastHeading}
            >
              {tArchive.rich("pastTitle", {
                off: (chunks) => <span className={styles.offText}>{chunks}</span>,
              })}
            </Heading>

            <div className={styles.pastMonths}>
              {pastMonths.map((month, monthIndex) => {
                const totalPastCount = month.pastEvents.length;
                const visiblePastEvents = month.pastEvents.slice(0, 4);
                const countText = tArchive("count", { count: totalPastCount });

                return (
                  <section
                    key={month.slug}
                    className={styles.pastMonthRow}
                    aria-labelledby={`past-month-${month.slug}`}
                  >
                    <div className={styles.pastMonthMeta}>
                      <Heading
                        as="h3"
                        level="h3"
                        family="display"
                        italic
                        weight="bold"
                        id={`past-month-${month.slug}`}
                        balance={false}
                        className={styles.pastMonthHeading}
                      >
                        <Link href={`/events/${month.slug}`} className={styles.pastMonthLink}>
                          {formatArchiveMonthLabel(month.slug, locale)}
                        </Link>
                      </Heading>
                      {totalPastCount > 4 ? (
                        <Link href={`/events/${month.slug}`} className={styles.pastCountLink}>
                          {countText} <ArrowUpRight aria-hidden size={15} />
                        </Link>
                      ) : totalPastCount === 4 ? (
                        <>
                          <Text
                            as="span"
                            variant="small"
                            tone="muted"
                            className={styles.pastCountDesktopOnly}
                          >
                            {countText}
                          </Text>
                          <Link
                            href={`/events/${month.slug}`}
                            className={cx(styles.pastCountLink, styles.pastCountBelowDesktop)}
                          >
                            {countText} <ArrowUpRight aria-hidden size={15} />
                          </Link>
                        </>
                      ) : totalPastCount === 3 ? (
                        <>
                          <Text
                            as="span"
                            variant="small"
                            tone="muted"
                            className={styles.pastCountFromTablet}
                          >
                            {countText}
                          </Text>
                          <Link
                            href={`/events/${month.slug}`}
                            className={cx(styles.pastCountLink, styles.pastCountMobileOnly)}
                          >
                            {countText} <ArrowUpRight aria-hidden size={15} />
                          </Link>
                        </>
                      ) : (
                        <Text variant="small" tone="muted">
                          {countText}
                        </Text>
                      )}
                    </div>

                    <ul className={styles.pastCardsGrid}>
                      {visiblePastEvents.map((event, eventIndex) => {
                        const date = getEventDate(asHomeEvent(event), locale);
                        const posterMissing = Boolean(brokenPosters[event.poster]);
                        const isFirstVisiblePoster =
                          upcoming.length === 0 && monthIndex === 0 && eventIndex === 0;

                        return (
                          <li key={event.id} className="min-w-0">
                            <Link
                              href={`/events/${month.slug}#${event.id}`}
                              className={styles.pastCard}
                            >
                              <div className={styles.pastCardPosterWrap}>
                                <div className={styles.pastCardPoster}>
                                  {!posterMissing && (
                                    <>
                                      <Image
                                        src={event.poster}
                                        alt=""
                                        aria-hidden="true"
                                        fill
                                        sizes={pastPosterSizes}
                                        className={styles.archivePosterBackdrop}
                                      />
                                      <Image
                                        src={event.poster}
                                        alt={event.posterAlt}
                                        fill
                                        priority={isFirstVisiblePoster}
                                        sizes={pastPosterSizes}
                                        className="object-contain object-center"
                                        onError={() =>
                                          setBrokenPosters((prev) =>
                                            prev[event.poster]
                                              ? prev
                                              : { ...prev, [event.poster]: true },
                                          )
                                        }
                                      />
                                    </>
                                  )}
                                </div>
                                <span className={styles.pastDateTicket}>
                                  {event.timing.kind === "scheduled" ? (
                                    <time dateTime={event.timing.startsAt}>{date.label}</time>
                                  ) : (
                                    <span>{date.label}</span>
                                  )}
                                </span>
                              </div>
                              <span className={styles.pastCardTitle}>{event.title}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <ImageLightbox
        images={lightboxImages}
        index={findLightboxEventIndex(posters, selected)}
        onIndexChange={(index) => setSelected(posters[index])}
        onClose={() => setSelected(null)}
      />
    </Section>
  );
}
