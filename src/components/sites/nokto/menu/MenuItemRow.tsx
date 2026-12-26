import { useLocale } from "next-intl";
import Image from "next/image";
import { site } from "../site";
import { cx, Heading, Text } from "../ui";
import type { MenuItem } from "./data";

/** Dish row: thumbnail (zooms on hover), name with its English name, description, price. */
export function MenuItemRow({ item, priceList = false }: { item: MenuItem; priceList?: boolean }) {
  const english = useLocale() === "en";
  const description = english ? item.en.description : item.description;
  return (
    <li
      className={cx(
        "group relative grid items-center gap-4 py-4 sm:gap-6 sm:py-5",
        item.image ? "grid-cols-[auto_1fr_auto]" : "grid-cols-[1fr_auto]",
        priceList ? "lg:gap-5 lg:py-[0.65625rem]" : "lg:py-6",
        priceList && !item.image && "lg:items-baseline",
      )}
    >
      {item.image ? (
        <div className="relative aspect-square w-16 shrink-0 sm:w-20 lg:w-24">
          <div className="relative h-full w-full origin-left overflow-hidden bg-surface transition-transform duration-500 ease-cinema group-hover:z-20 group-hover:scale-[2.6]">
            <Image src={item.image} alt="" fill quality={90} sizes="16rem" className="object-cover" />
          </div>
        </div>
      ) : null}
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className={priceList ? "lg:flex lg:items-baseline lg:gap-2.5" : undefined}>
          <Heading as="h3" level="h3" family="sans" className={priceList ? "lg:text-[1.0625rem] lg:font-normal lg:leading-[1.35] lg:tracking-[-0.005em] lg:text-pretty" : undefined}>
            {english ? item.en.name : item.name}
          </Heading>
          {priceList ? <span aria-hidden="true" className="hidden min-w-7 flex-1 -translate-y-1 border-b border-dotted border-muted/40 lg:block" /> : null}
        </div>
        {!english && item.subtitle ? <Text variant="small" tone="muted" lang="en">{item.subtitle}</Text> : null}
        {english && <Text variant="small" tone="muted" lang="vi">{item.name}</Text>}
        {description && <Text variant="small" tone="low">{description}</Text>}
      </div>
      <span
        aria-label={`${item.price} ${site.currency.symbol}`}
        className={cx(
          "shrink-0 text-body tabular-nums text-foreground",
          priceList && "lg:text-[1.1875rem] lg:font-semibold lg:leading-[1.25] lg:text-accent",
        )}
      >
        {new Intl.NumberFormat(english ? "en-GB" : "vi-VN").format(item.price)}{"\u00A0"}{site.currency.symbol}
      </span>
    </li>
  );
}
