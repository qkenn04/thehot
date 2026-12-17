import Image from "next/image";
import Link from "next/link";
import { menu } from "@/components/sites/nokto/menu/data";
import { site } from "@/components/sites/nokto/site";
import { ButtonLink, Heading, Stack, Text } from "@/components/sites/nokto/ui";
import { getEventDate, type HomeEvent } from "@/components/sites/the-hot/home/events";
import { approvedEventTitles, artists, directions, landingIntro, landingTitle, photos, questions, venueDetails } from "./content";
import { pickLandingItems } from "./menu";

const card = "min-w-0 border border-border bg-surface p-3";
const menuGrid = "grid gap-3 min-[600px]:grid-cols-2 min-[1000px]:grid-cols-3";
const textLink = "inline-flex min-h-11 w-fit items-center text-accent underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-accent";
const inlineLink = "text-accent underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-accent";

export function LandingContent({ events }: { events: readonly HomeEvent[] }) {
  const { dishes, combos, drinks } = pickLandingItems(menu);

  return (
    <Stack className="mx-auto w-full max-w-[61rem] px-4 pt-32 pb-12 sm:px-6 sm:pt-40 lg:pt-48" gap={6}>
      <Stack gap={2}>
        <Heading as="h1" level="h1" balance={false}>{landingTitle}</Heading>
        <Text tone="faded">{landingIntro}</Text>
      </Stack>

      <dl className="grid grid-cols-1 gap-3 min-[600px]:grid-cols-2">
        {venueDetails.map(({ label, value, fullWidth }) => (
          <div className={fullWidth ? `${card} min-[600px]:col-span-2` : card} key={label}>
            <Text as="dt" weight="semibold">{label}</Text>
            <Text as="dd" tone="faded">{value}</Text>
          </div>
        ))}
      </dl>

      <div className="grid gap-3 min-[600px]:grid-cols-3">
        {photos.map((photo) => (
          <Image
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
            width={720}
            height={1280}
            sizes="(max-width: 599px) calc(100vw - 32px), (max-width: 976px) 33vw, 302px"
            className="aspect-[4/3] w-full object-cover"
          />
        ))}
      </div>

      <Stack as="section" gap={2}>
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

      <Stack as="section" gap={2}>
        <Heading as="h2" level="h2">Món nhậu</Heading>
        <ul className={menuGrid}>
          {dishes.map(({ name, price }) => (
            <li className={card} key={name}>
              <Text><strong>{name}</strong> · <span className="whitespace-nowrap">{price}</span></Text>
            </li>
          ))}
        </ul>
      </Stack>

      <Stack as="section" gap={2}>
        <Heading as="h2" level="h2">Combo cho nhóm</Heading>
        <ul className={menuGrid}>
          {combos.map(({ name, people, price, description }) => (
            <li className={card} key={name}>
              <Heading as="h3" level="h3" balance={false}>{name}</Heading>
              <Text tone="accent">{people} · {price}</Text>
              <Text tone="faded">{description}</Text>
            </li>
          ))}
        </ul>
        <Link className={textLink} href="/menu/list">Xem combo</Link>
      </Stack>

      <Stack as="section" gap={2}>
        <Heading as="h2" level="h2">Bia &amp; cider</Heading>
        <Text>{drinks.map(({ name, price }) => `${name} ${price}`).join(" · ")}</Text>
        <Text tone="faded">{site.beerOffer}</Text>
      </Stack>

      <Stack gap={2}>
        {events.length > 0 && (
          <Stack as="section" gap={2}>
            <Heading as="h2" level="h2">Sự kiện sắp tới</Heading>
            <ul className="divide-y divide-border border-b border-border">
              {events.map((event) => {
                const act = event.subtitle || event.performers?.join(", ");
                return (
                  <Text as="li" className="py-2" key={event.id}>
                    {getEventDate(event).label} · <strong>{approvedEventTitles.get(event.title) ?? event.title}</strong>
                    {act && ` · ${act}`}
                  </Text>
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

      <Stack as="section" gap={2}>
        <Heading as="h2" level="h2">Nghệ sĩ đã biểu diễn</Heading>
        <ul className="flex flex-wrap gap-2">
          {artists.map((name) => <Text as="li" className={`${card} px-3 py-1`} key={name}>{name}</Text>)}
        </ul>
      </Stack>

      <Stack as="section" gap={2}>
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

      <Stack gap={2}>
        <Link className={textLink} href="/menu/list">Xem bảng giá món</Link>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <ButtonLink className="min-h-11 normal-case" href={site.cta.href}>{site.cta.label}</ButtonLink>
          <ButtonLink className="min-h-11 !my-0 normal-case" href={site.phoneHref} variant="ghost">Gọi {site.phone}</ButtonLink>
        </div>
      </Stack>
    </Stack>
  );
}
