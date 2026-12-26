import { Fragment } from "react";
import { useLocale, useTranslations } from "next-intl";
import { localizeHomeEvent } from "../home/content";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { menu } from "@/components/sites/nokto/menu/data";
import { site } from "@/components/sites/nokto/site";
import { ButtonLink, Heading, Stack, Text, cx } from "@/components/sites/nokto/ui";
import { formatNoBreak } from "@/components/sites/the-hot/blog/noBreak";
import { getEventDate, type HomeEvent } from "@/components/sites/the-hot/home/events";
import { EventPosterButton } from "./EventPosterButton";
import { LandingGallery } from "./LandingGallery";
import { BillEstimates, OrderingGroups, ReadMore, VenueSeating } from "./LandingGuide";
import { LandingReveal } from "./LandingReveal";
import { inlineLink } from "./styles";
import { artists, heroPhoto, landingContent } from "./content";
import { groupEventsByPoster } from "./events";
import { pickLandingItems } from "./menu";

const card = "min-w-0 border border-border bg-surface p-3";
const dishGrid = "grid gap-3 min-[600px]:grid-cols-2 min-[1000px]:grid-cols-3";
const textLink = "inline-flex min-h-11 w-fit items-center text-accent underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";
const sectionGroupLabel = "text-xs font-semibold uppercase tracking-[var(--tracking-label)]";


function EventDateLabel({ event }: { event: HomeEvent }) {
  const date = getEventDate(event, useLocale());
  const className = "font-display text-2xl font-bold leading-none text-accent tabular-nums";
  if (event.timing.kind === "scheduled") {
    return (
      <time dateTime={event.timing.startsAt} className={className}>
        {date.label}
      </time>
    );
  }
  return <span className={className}>{date.label}</span>;
}

export function LandingContent({ events }: { events: readonly HomeEvent[] }) {
  const locale = useLocale() === "en" ? "en" : "vi";
  const t = useTranslations();
  const { title, intro, photos, questions, directions, venueDetails, guide } = landingContent[locale];
  const { dishes, combos, drinks, orderGroups, tables } = pickLandingItems(menu, locale === "en");
  const eventGroups = groupEventsByPoster(events.map((event) => localizeHomeEvent(event, locale)));

  const primaryDetails = venueDetails.slice(1, 3);
  const secondaryDetails = [venueDetails[0], ...venueDetails.slice(3)];
  const scheduleLabel = t("landing.schedule").replace(/\s*·\s*$/, "");

  const comboGroups = combos.reduce<Array<{ people: string; items: typeof combos }>>((groups, combo) => {
    const existing = groups.find((group) => group.people === combo.people);
    if (existing) existing.items.push(combo);
    else groups.push({ people: combo.people, items: [combo] });
    return groups;
  }, []);

  return (
    <div className="relative z-10 w-full overflow-x-clip">
      <section className="relative isolate flex min-h-[70svh] flex-col justify-end overflow-hidden bg-background sm:min-h-[68dvh] lg:min-h-[78dvh]">
        <div className="pointer-events-none absolute inset-y-0 left-0 right-0 min-[110rem]:left-1/2 min-[110rem]:right-auto min-[110rem]:w-[80rem] min-[110rem]:-translate-x-1/2 min-[110rem]:[mask-image:linear-gradient(to_right,transparent,#000_22%,#000_78%,transparent)]">
          <Image
            src={heroPhoto}
            alt=""
            fill
            priority
            sizes="(min-width: 110rem) 80rem, 100vw"
            className="object-cover object-[center_30%] min-[110rem]:object-[center_24%]"
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/75 via-background/35 to-background"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/70 to-transparent"
        />
        <div className="relative z-10 mx-auto w-full max-w-[61rem] px-8 pt-36 pb-10 sm:px-12 sm:pt-44 sm:pb-12 md:px-16 lg:px-6 lg:pt-52 lg:pb-16">
          <Stack gap={6}>
            <Heading as="h1" level="display">{title}</Heading>
            <Text tone="soft" measure="wide">{intro}</Text>
          </Stack>
        </div>
      </section>

      <div className="flex flex-col gap-14 pt-4 pb-12 sm:pt-6 lg:gap-20">
        <div className="mx-auto w-full max-w-[61rem] px-8 sm:px-12 md:px-16 lg:px-6">
          <LandingReveal>
            <dl className="grid grid-cols-1 gap-x-8 gap-y-6 border-y border-border py-6 sm:grid-cols-3">
              {primaryDetails.map(({ label, value }, index) => (
                <div className={cx("flex flex-col gap-1.5", index === 0 ? "sm:col-span-1" : "sm:col-span-2")} key={label}>
                  <dt className={`${sectionGroupLabel} text-muted`}>{label}</dt>
                  <Heading as="dd" level="h2" family="display" balance={false} className="tabular-nums">{value ? formatNoBreak(value) : value}</Heading>
                </div>
              ))}
              {secondaryDetails.map(({ label, value }, index) => {
                const formatted = value ? formatNoBreak(value) : value;
                const parts = formatted && formatted.includes(" · ") ? formatted.split(" · ") : null;
                return (
                  <div
                    className={cx(
                      "flex flex-col gap-1 border-t border-border-subtle pt-4 sm:border-border sm:pt-6",
                      index < secondaryDetails.length - 1 &&
                        "sm:relative sm:after:absolute sm:after:-top-px sm:after:left-full sm:after:w-8 sm:after:border-t sm:after:border-border sm:after:content-['']",
                    )}
                    key={label}
                  >
                    <dt className={`${sectionGroupLabel} text-muted`}>{label}</dt>
                    <Text as="dd" tone="faded">
                      {parts
                        ? parts.map((part, partIndex) => (
                            <Fragment key={part}>
                              {partIndex > 0 && " · "}
                              <span className="whitespace-nowrap">{part}</span>
                            </Fragment>
                          ))
                        : formatted}
                    </Text>
                  </div>
                );
              })}
            </dl>
          </LandingReveal>
        </div>

        <LandingGallery photos={photos} />

        <div className="mx-auto flex w-full max-w-[61rem] flex-col gap-14 px-8 sm:px-12 md:px-16 lg:gap-20 lg:px-6">

        <VenueSeating {...guide.seating} />

        <LandingReveal as="section">
          <Stack gap={3}>
            <Heading as="h2" level="h2">{t("landing.directions.title")}</Heading>
            <ul className="grid gap-2 min-[600px]:gap-0 min-[600px]:divide-y min-[600px]:divide-border min-[600px]:border min-[600px]:border-border">
              {directions.map(({ from, byCar, onFoot }) => (
                <li key={from} className="grid gap-1 border border-border p-3 min-[600px]:grid-cols-[1fr_1.5fr_1fr] min-[600px]:gap-3 min-[600px]:border-0">
                  <Text as="span" weight="semibold">{from}</Text>
                  <Text as="span" tone="faded">{byCar}</Text>
                  <Text as="span" tone="faded">{onFoot}</Text>
                </li>
              ))}
            </ul>
            <a className={textLink} href={site.mapHref}>{t("landing.directions.map")}</a>
          </Stack>
        </LandingReveal>

        <OrderingGroups {...guide.ordering} dishes={orderGroups} />

        <LandingReveal as="section">
          <Stack gap={3}>
            <Heading as="h2" level="h2">{t("landing.food")}</Heading>
            <ul className={dishGrid}>
              {dishes.map(({ displayName: name, price }) => (
                <li className={cx(card, "flex items-baseline justify-between gap-3")} key={name}>
                  <Text as="span" weight="semibold" className="min-w-0">{name}</Text>
                  <Text as="span" nowrap className="shrink-0 tabular-nums">{price}</Text>
                </li>
              ))}
            </ul>
          </Stack>
        </LandingReveal>

        <LandingReveal as="section">
          <Stack gap={4}>
            <Heading as="h2" level="h2">{t("landing.groupCombos")}</Heading>
            <Stack gap={5}>
              {comboGroups.map((group) => (
                <Stack key={group.people} gap={2}>
                  <p className={`${sectionGroupLabel} text-accent`}>{t("landing.comboGroup", { count: Number.parseInt(group.people, 10) })}</p>
                  <ul
                    className={
                      group.items.length === 2
                        ? "grid gap-3 min-[600px]:grid-cols-2"
                        : "grid gap-3 min-[700px]:grid-cols-3"
                    }
                  >
                    {group.items.map(({ name, price, description }) => (
                      <li
                        className={cx(
                          "flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-surface p-4",
                          "supports-[grid-template-rows:subgrid]:grid supports-[grid-template-rows:subgrid]:row-span-3 supports-[grid-template-rows:subgrid]:grid-rows-subgrid",
                        )}
                        key={name}
                      >
                        <div className={cx(
                          "flex flex-col gap-1.5",
                          "supports-[grid-template-rows:subgrid]:grid supports-[grid-template-rows:subgrid]:row-span-2 supports-[grid-template-rows:subgrid]:grid-rows-subgrid",
                        )}>
                          <Heading as="h3" level="h3" balance={false}>{name}</Heading>
                          <p className="whitespace-nowrap font-display text-[clamp(1.75rem,2.8vw,2.25rem)] font-bold leading-none tracking-[-0.01em] text-accent tabular-nums">
                            {price}
                          </p>
                        </div>
                        <Text variant="small" tone="faded">{description}</Text>
                      </li>
                    ))}
                  </ul>
                </Stack>
              ))}
            </Stack>
            <Link className={textLink} href="/menu/list">{t("landing.viewCombos")}</Link>
          </Stack>
        </LandingReveal>

        <LandingReveal as="section">
          <Stack gap={2}>
            <Heading as="h2" level="h2">{t("landing.drinks")}</Heading>
            <Text>{drinks.map(({ displayName: name, price }) => `${name} ${price}`).join(" · ")}</Text>
            <Text tone="faded">{t("common.beerOffer")}</Text>
          </Stack>
        </LandingReveal>

        <BillEstimates {...guide.estimate} tables={tables} />

        <LandingReveal>
          <Stack gap={3}>
            {eventGroups.length > 0 && (
              <Stack as="section" gap={3}>
                <Heading as="h2" level="h2">{t("landing.upcoming")}</Heading>
                <ul className="grid grid-cols-1 gap-3 min-[700px]:grid-cols-2 min-[700px]:gap-4">
                  {eventGroups.map((group) => {
                    if (group.events.length === 1) {
                      const [event] = group.events;
                      const act = event.subtitle || event.performers?.join(", ");
                      return (
                        <li
                          key={event.id}
                          className="grid min-w-0 grid-cols-[6.25rem_minmax(0,1fr)] overflow-hidden rounded-xl border border-[#36302b] bg-[#1a1816] sm:grid-cols-[7.5rem_minmax(0,1fr)]"
                        >
                          <EventPosterButton
                            src={group.poster}
                            alt={group.posterAlt}
                            sizes="(max-width: 639px) 100px, 120px"
                            className="aspect-[4/5] w-full"
                          />
                          <div className="flex min-w-0 flex-col justify-center gap-1.5 border-l border-dashed border-[#615144] p-3.5 sm:p-4">
                            <EventDateLabel event={event} />
                            <Heading as="h3" level="h3" balance={false} className="leading-snug">{event.title}</Heading>
                            {act && <Text variant="small" tone="muted">{act}</Text>}
                          </div>
                        </li>
                      );
                    }

                    return (
                      <li
                        key={group.poster}
                        className="grid min-w-0 overflow-hidden rounded-xl border border-[#36302b] bg-[#1a1816] min-[600px]:grid-cols-[13.5rem_minmax(0,1fr)] min-[700px]:col-span-2"
                      >
                        <div className="flex items-center justify-center bg-background p-4 min-[600px]:block min-[600px]:p-0">
                          <EventPosterButton
                            src={group.poster}
                            alt={group.posterAlt}
                            sizes="(max-width: 599px) 192px, 216px"
                            className="aspect-[4/5] w-48 min-[600px]:h-full min-[600px]:w-full"
                          />
                        </div>
                        <ul className="flex min-w-0 flex-col divide-y divide-[#36302b] border-t border-dashed border-[#615144] min-[600px]:border-t-0 min-[600px]:border-l">
                          {group.events.map((event) => {
                            const act = event.subtitle || event.performers?.join(", ");
                            return (
                              <li
                                key={event.id}
                                className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-3.5 sm:px-5 sm:py-3.5"
                              >
                                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                                  <EventDateLabel event={event} />
                                  <Heading as="h3" level="h3" balance={false} className="leading-snug">{event.title}</Heading>
                                </div>
                                {act && <Text variant="small" tone="muted">{act}</Text>}
                              </li>
                            );
                          })}
                        </ul>
                      </li>
                    );
                  })}
                </ul>
              </Stack>
            )}
            <Text className="flex flex-col items-start gap-x-1 sm:flex-row sm:flex-wrap sm:items-center">
              <span>
                {scheduleLabel}
                <span aria-hidden="true" className="hidden sm:inline"> ·</span>
              </span>
              <a className={textLink} href={site.socialHref}>Facebook {site.social}</a>
            </Text>
          </Stack>
        </LandingReveal>

        <LandingReveal as="section">
          <Stack gap={3}>
            <Heading as="h2" level="h2">{t("landing.pastArtists")}</Heading>
            <ul className="flex flex-wrap gap-2">
              {artists.map((name) => <Text as="li" className={`${card} px-3 py-1`} key={name}>{name}</Text>)}
            </ul>
          </Stack>
        </LandingReveal>

        <LandingReveal as="section">
          <Stack gap={3}>
            <Heading as="h2" level="h2">{t("landing.faq.title")}</Heading>
            <dl className="divide-y divide-border border-b border-border">
              {questions.map(({ question, answer, link }) => (
                <div className="grid gap-1 py-2" key={question}>
                  <Text as="dt" weight="semibold">{question}</Text>
                  <Text as="dd" tone="faded">
                    {link && locale === "en" ? t.rich("landing.faq.music.answer", {
                      home: () => <Link className={inlineLink} href={link.href}>{link.label}</Link>,
                    }) : <>{answer ? formatNoBreak(answer) : answer}{link && <><Link className={inlineLink} href={link.href}>{link.label}</Link>.</>}</>}
                  </Text>
                </div>
              ))}
            </dl>
          </Stack>
        </LandingReveal>

        <ReadMore {...guide.readMore} />

        <LandingReveal>
          <Stack gap={2}>
            <Link className={textLink} href="/menu/list">{t("landing.menuPrices")}</Link>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <ButtonLink className="min-h-11 normal-case" href={site.cta.href}>{t("nav.reservation")}</ButtonLink>
              <ButtonLink className="min-h-11 !my-0 normal-case" href={site.phoneHref} variant="ghost">{t("landing.call", { phone: site.phone })}</ButtonLink>
            </div>
          </Stack>
        </LandingReveal>
        </div>
      </div>
    </div>
  );
}
