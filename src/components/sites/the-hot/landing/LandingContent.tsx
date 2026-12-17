import Image from "next/image";
import Link from "next/link";
import { menu } from "@/components/sites/nokto/menu/data";
import { site } from "@/components/sites/nokto/site";
import { ButtonLink, Heading, Stack, Text } from "@/components/sites/nokto/ui";
import { getEventDate, type HomeEvent } from "@/components/sites/the-hot/home/events";
import { EventPosterButton } from "./EventPosterButton";
import { LandingGallery } from "./LandingGallery";
import { LandingReveal } from "./LandingReveal";
import { artists, directions, heroPhoto, landingIntro, landingTitle, photos, questions, venueDetails } from "./content";
import { groupEventsByPoster } from "./events";
import { pickLandingItems } from "./menu";

const card = "min-w-0 border border-border bg-surface p-3";
const dishGrid = "grid gap-3 min-[600px]:grid-cols-2 min-[1000px]:grid-cols-3";
const textLink = "inline-flex min-h-11 w-fit items-center text-accent underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";
const inlineLink = "text-accent underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";
const sectionGroupLabel = "text-xs font-semibold uppercase tracking-[var(--tracking-label)]";
const primaryDetailLabels = new Set(["Giờ mở cửa", "Mỗi khách thường chi"]);

function EventDateLabel({ event }: { event: HomeEvent }) {
  const date = getEventDate(event);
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
  const { dishes, combos, drinks } = pickLandingItems(menu);
  const eventGroups = groupEventsByPoster(events);

  const primaryDetails = venueDetails.filter((item) => primaryDetailLabels.has(item.label));
  const secondaryDetails = venueDetails.filter((item) => !primaryDetailLabels.has(item.label));

  const comboGroups = combos.reduce<Array<{ people: string; items: typeof combos }>>((groups, combo) => {
    const existing = groups.find((group) => group.people === combo.people);
    if (existing) existing.items.push(combo);
    else groups.push({ people: combo.people, items: [combo] });
    return groups;
  }, []);

  return (
    <div className="relative z-10 w-full overflow-x-clip">
      <section className="relative isolate flex min-h-[70svh] flex-col justify-end overflow-hidden bg-background sm:min-h-[68dvh] lg:min-h-[78dvh]">
        <Image
          src={heroPhoto}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_30%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/75 via-background/35 to-background"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/70 to-transparent"
        />
        <div className="relative z-10 mx-auto w-full max-w-[61rem] px-4 pt-36 pb-10 sm:px-6 sm:pt-44 sm:pb-12 lg:pt-52 lg:pb-16">
          <Stack gap={3}>
            <Heading as="h1" level="display">{landingTitle}</Heading>
            <Text tone="soft" measure="wide">{landingIntro}</Text>
          </Stack>
        </div>
      </section>

      <div className="flex flex-col gap-10 pt-4 pb-12 sm:pt-6">
        <div className="mx-auto w-full max-w-[61rem] px-4 sm:px-6">
          <LandingReveal>
            <dl className="grid grid-cols-1 gap-x-8 gap-y-6 border-y border-border py-6 sm:grid-cols-6">
              {primaryDetails.map(({ label, value }) => (
                <div className="flex flex-col gap-1.5 sm:col-span-3" key={label}>
                  <dt className={`${sectionGroupLabel} text-muted`}>{label}</dt>
                  <Heading as="dd" level="h2" family="display" balance={false} className="tabular-nums">{value}</Heading>
                </div>
              ))}
              {secondaryDetails.map(({ label, value }) => (
                <div className="flex flex-col gap-1 border-t border-border-subtle pt-4 sm:col-span-2 sm:pt-5" key={label}>
                  <dt className={`${sectionGroupLabel} text-muted`}>{label}</dt>
                  <Text as="dd" variant="small" tone="faded">{value}</Text>
                </div>
              ))}
            </dl>
          </LandingReveal>
        </div>

        <LandingGallery photos={photos} />

        <Stack className="mx-auto w-full max-w-[61rem] px-4 sm:px-6" gap={10}>

        <LandingReveal as="section">
          <Stack gap={3}>
            <Heading as="h2" level="h2">Cách đến</Heading>
            <ul className="grid gap-2 min-[600px]:gap-0 min-[600px]:divide-y min-[600px]:divide-border min-[600px]:border min-[600px]:border-border">
              {directions.map(({ from, byCar, onFoot }) => (
                <li key={from} className="grid gap-1 border border-border p-3 min-[600px]:grid-cols-[1fr_1.5fr_1fr] min-[600px]:gap-3 min-[600px]:border-0">
                  <Text as="span" weight="semibold">{from}</Text>
                  <Text as="span" tone="faded">{byCar}</Text>
                  <Text as="span" tone="faded">{onFoot}</Text>
                </li>
              ))}
            </ul>
            <a className={textLink} href={site.mapHref}>Xem đường đi trên Google Maps</a>
          </Stack>
        </LandingReveal>

        <LandingReveal as="section">
          <Stack gap={3}>
            <Heading as="h2" level="h2">Món nhậu</Heading>
            <ul className={dishGrid}>
              {dishes.map(({ name, price }) => (
                <li className={card} key={name}>
                  <Text><strong>{name}</strong> · <span className="whitespace-nowrap">{price}</span></Text>
                </li>
              ))}
            </ul>
          </Stack>
        </LandingReveal>

        <LandingReveal as="section">
          <Stack gap={4}>
            <Heading as="h2" level="h2">Combo cho nhóm</Heading>
            <Stack gap={5}>
              {comboGroups.map((group) => (
                <Stack key={group.people} gap={2}>
                  <p className={`${sectionGroupLabel} text-accent`}>{group.people}</p>
                  <ul
                    className={
                      group.items.length === 2
                        ? "grid gap-3 min-[600px]:grid-cols-2"
                        : "grid gap-3 min-[700px]:grid-cols-3"
                    }
                  >
                    {group.items.map(({ name, price, description }) => (
                      <li className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-surface p-4" key={name}>
                        <div className="flex flex-col gap-1.5">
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
            <Link className={textLink} href="/menu/list">Xem combo</Link>
          </Stack>
        </LandingReveal>

        <LandingReveal as="section">
          <Stack gap={2}>
            <Heading as="h2" level="h2">Bia &amp; cider</Heading>
            <Text>{drinks.map(({ name, price }) => `${name} ${price}`).join(" · ")}</Text>
            <Text tone="faded">{site.beerOffer}</Text>
          </Stack>
        </LandingReveal>

        <LandingReveal>
          <Stack gap={3}>
            {eventGroups.length > 0 && (
              <Stack as="section" gap={3}>
                <Heading as="h2" level="h2">Sự kiện sắp tới</Heading>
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
            <Text className="flex flex-wrap items-center gap-x-1">
              <span>Lịch nhạc và chương trình ·{" "}</span>
              <a className={textLink} href={site.socialHref}>Facebook {site.social}</a>
            </Text>
          </Stack>
        </LandingReveal>

        <LandingReveal as="section">
          <Stack gap={3}>
            <Heading as="h2" level="h2">Nghệ sĩ đã biểu diễn</Heading>
            <ul className="flex flex-wrap gap-2">
              {artists.map((name) => <Text as="li" className={`${card} px-3 py-1`} key={name}>{name}</Text>)}
            </ul>
          </Stack>
        </LandingReveal>

        <LandingReveal as="section">
          <Stack gap={3}>
            <Heading as="h2" level="h2">Hỏi đáp</Heading>
            <dl className="divide-y divide-border border-b border-border">
              {questions.map(({ question, answer, link }) => (
                <div className="grid gap-1 py-2" key={question}>
                  <Text as="dt" weight="semibold">{question}</Text>
                  <Text as="dd" tone="faded">
                    {answer}{link && <><Link className={inlineLink} href={link.href}>{link.label}</Link>.</>}
                  </Text>
                </div>
              ))}
            </dl>
          </Stack>
        </LandingReveal>

        <LandingReveal>
          <Stack gap={2}>
            <Link className={textLink} href="/menu/list">Xem bảng giá món</Link>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <ButtonLink className="min-h-11 normal-case" href={site.cta.href}>{site.cta.label}</ButtonLink>
              <ButtonLink className="min-h-11 !my-0 normal-case" href={site.phoneHref} variant="ghost">Gọi {site.phone}</ButtonLink>
            </div>
          </Stack>
        </LandingReveal>
        </Stack>
      </div>
    </div>
  );
}
