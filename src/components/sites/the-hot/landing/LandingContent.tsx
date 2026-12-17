"use client";

import { Maximize2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { menu } from "@/components/sites/nokto/menu/data";
import { hotImage, site } from "@/components/sites/nokto/site";
import { ButtonLink, Heading, Stack, Text, cx } from "@/components/sites/nokto/ui";
import { ImageLightbox } from "@/components/sites/the-hot/home/ImageLightbox";
import { getEventDate, type HomeEvent } from "@/components/sites/the-hot/home/events";
import { revealOnScroll } from "@/components/sites/the-hot/home/motion";
import { artists, directions, landingIntro, landingTitle, photos, questions, venueDetails } from "./content";
import { pickLandingItems } from "./menu";

const card = "min-w-0 border border-border bg-surface p-3";
const dishGrid = "grid gap-3 min-[600px]:grid-cols-2 min-[1000px]:grid-cols-3";
const textLink = "inline-flex min-h-11 w-fit items-center text-accent underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";
const inlineLink = "text-accent underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";
const sectionGroupLabel = "text-xs font-semibold uppercase tracking-[var(--tracking-label)]";
const primaryDetailLabels = new Set(["Giờ mở cửa", "Mỗi khách thường chi"]);

export function LandingContent({ events }: { events: readonly HomeEvent[] }) {
  const prefersReduced = useReducedMotion() ?? false;
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reduce = mounted && prefersReduced;
  const scrollReveal = (delay = 0) => {
    const props = revealOnScroll(reduce, delay);
    return reduce ? { ...props, animate: { opacity: 1, y: 0, rotate: 0, scale: 1 } } : props;
  };
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const { dishes, combos, drinks } = pickLandingItems(menu);

  const primaryDetails = venueDetails.filter((item) => primaryDetailLabels.has(item.label));
  const secondaryDetails = venueDetails.filter((item) => !primaryDetailLabels.has(item.label));

  const comboGroups = combos.reduce<Array<{ people: string; items: typeof combos }>>((groups, combo) => {
    const existing = groups.find((group) => group.people === combo.people);
    if (existing) existing.items.push(combo);
    else groups.push({ people: combo.people, items: [combo] });
    return groups;
  }, []);

  const lightboxImages = photos.map((photo) => ({
    src: photo.src,
    alt: photo.alt,
    title: photo.alt,
  }));

  return (
    <div className="relative z-10 w-full overflow-x-clip">
      <section className="relative isolate flex min-h-[70svh] flex-col justify-end overflow-hidden bg-background sm:min-h-[68dvh] lg:min-h-[78dvh]">
        <Image
          src={hotImage("space.jpg")}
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

      <Stack className="mx-auto w-full max-w-[61rem] px-4 pt-4 pb-12 sm:px-6 sm:pt-6" gap={10}>
        <motion.div {...scrollReveal()}>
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
        </motion.div>

        <motion.div {...scrollReveal()} className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:grid-rows-2 sm:gap-4">
          {photos.map((photo, index) => {
            const featured = index === 0;
            return (
              <motion.div
                key={photo.src}
                {...scrollReveal(index * 0.06)}
                className={cx(
                  "min-w-0",
                  featured
                    ? "col-span-2 aspect-[4/3] sm:col-span-2 sm:row-span-2 sm:aspect-auto sm:h-full"
                    : "aspect-[4/5] sm:col-span-1 sm:aspect-[4/3]",
                )}
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(index)}
                  aria-haspopup="dialog"
                  className="group relative block h-full w-full overflow-hidden rounded-lg border border-border bg-surface text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes={
                      featured
                        ? "(max-width: 639px) calc(100vw - 32px), (max-width: 1023px) 66vw, 640px"
                        : "(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 310px"
                    }
                    className="object-cover object-[center_28%] transition-transform duration-700 ease-cinema motion-safe:group-hover:scale-105 motion-safe:group-focus-visible:scale-105"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/30"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-black/35 text-white backdrop-blur-sm transition-colors group-hover:bg-black/70"
                  >
                    <Maximize2 size={16} strokeWidth={1.5} />
                  </span>
                </button>
              </motion.div>
            );
          })}
        </motion.div>

        <motion.section {...scrollReveal()}>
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
        </motion.section>

        <motion.section {...scrollReveal()}>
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
        </motion.section>

        <motion.section {...scrollReveal()}>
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
        </motion.section>

        <motion.section {...scrollReveal()}>
          <Stack gap={2}>
            <Heading as="h2" level="h2">Bia &amp; cider</Heading>
            <Text>{drinks.map(({ name, price }) => `${name} ${price}`).join(" · ")}</Text>
            <Text tone="faded">{site.beerOffer}</Text>
          </Stack>
        </motion.section>

        <motion.div {...scrollReveal()}>
          <Stack gap={3}>
            {events.length > 0 && (
              <Stack as="section" gap={3}>
                <Heading as="h2" level="h2">Sự kiện sắp tới</Heading>
                <ul className="grid grid-cols-1 gap-3 min-[700px]:grid-cols-2 min-[700px]:gap-4">
                  {events.map((event) => {
                    const act = event.subtitle || event.performers?.join(", ");
                    const date = getEventDate(event);
                    return (
                      <li
                        key={event.id}
                        className="grid min-w-0 grid-cols-[6.25rem_minmax(0,1fr)] overflow-hidden rounded-xl border border-[#36302b] bg-[#1a1816] sm:grid-cols-[7.5rem_minmax(0,1fr)]"
                      >
                        <div className="relative aspect-[4/5] w-full bg-background">
                          <Image
                            src={event.poster}
                            alt={event.posterAlt}
                            fill
                            sizes="(max-width: 639px) 100px, 120px"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex min-w-0 flex-col justify-center gap-1.5 border-l border-dashed border-[#615144] p-3.5 sm:p-4">
                          {event.timing.kind === "scheduled" ? (
                            <time
                              dateTime={event.timing.startsAt}
                              className="font-display text-2xl font-bold leading-none text-accent tabular-nums"
                            >
                              {date.label}
                            </time>
                          ) : (
                            <span className="font-display text-2xl font-bold leading-none text-accent tabular-nums">
                              {date.label}
                            </span>
                          )}
                          <Heading as="h3" level="h3" balance={false} className="leading-snug">{event.title}</Heading>
                          {act && <Text variant="small" tone="muted">{act}</Text>}
                        </div>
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
        </motion.div>

        <motion.section {...scrollReveal()}>
          <Stack gap={3}>
            <Heading as="h2" level="h2">Nghệ sĩ đã biểu diễn</Heading>
            <ul className="flex flex-wrap gap-2">
              {artists.map((name) => <Text as="li" className={`${card} px-3 py-1`} key={name}>{name}</Text>)}
            </ul>
          </Stack>
        </motion.section>

        <motion.section {...scrollReveal()}>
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
        </motion.section>

        <motion.div {...scrollReveal()}>
          <Stack gap={2}>
            <Link className={textLink} href="/menu/list">Xem bảng giá món</Link>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <ButtonLink className="min-h-11 normal-case" href={site.cta.href}>{site.cta.label}</ButtonLink>
              <ButtonLink className="min-h-11 !my-0 normal-case" href={site.phoneHref} variant="ghost">Gọi {site.phone}</ButtonLink>
            </div>
          </Stack>
        </motion.div>
      </Stack>

      <ImageLightbox
        images={lightboxImages}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </div>
  );
}
