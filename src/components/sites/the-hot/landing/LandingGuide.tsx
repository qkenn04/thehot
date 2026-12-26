import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { hotImage } from "@/components/sites/nokto/site";
import { Heading, Stack, Text } from "@/components/sites/nokto/ui";
import { formatNoBreak } from "@/components/sites/the-hot/blog/noBreak";
import { LandingReveal } from "./LandingReveal";
import type { landingContent } from "./content";
import type { pickLandingItems } from "./menu";
import { inlineLink } from "./styles";

type Guide = (typeof landingContent)["vi"]["guide"];
type Items = ReturnType<typeof pickLandingItems>;

function LinkedText({ before, link, after }: Guide["seating"]["booking"]) {
  return (
    <>
      {before}
      <Link className={inlineLink} href={link.href}>{link.label}</Link>
      {after}
    </>
  );
}

export function VenueSeating({ title, intro, booking }: Guide["seating"]) {
  return (
    <LandingReveal as="section">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end lg:gap-10">
        <div className="relative aspect-[4/5] overflow-hidden rounded-xl">
          <Image src={hotImage("venue-tables.jpg")} alt="" fill sizes="(min-width: 1024px) 34rem, 100vw" className="object-cover" />
        </div>
        <Stack gap={4} className="lg:pb-6">
          <Heading as="h2" level="h2">{title}</Heading>
          <Text tone="soft">{intro}</Text>
          <Text tone="faded"><LinkedText {...booking} /></Text>
        </Stack>
      </div>
    </LandingReveal>
  );
}

export function OrderingGroups({ title, groups, dishes }: Guide["ordering"] & { dishes: Items["orderGroups"] }) {
  return (
    <LandingReveal as="section">
      <Stack gap={5}>
        <Heading as="h2" level="h2">{title}</Heading>
        <div className="grid gap-x-10 gap-y-10 min-[700px]:grid-cols-2">
          {groups.map((group, index) => (
            <div key={group.title} className="flex min-w-0 flex-col gap-3 border-t-2 border-accent pt-4">
              <Heading as="h3" level="h3">{group.title}</Heading>
              <Text variant="small" tone="faded">{formatNoBreak(group.text)}</Text>
              <ul className="mt-auto divide-y divide-border border-y border-border">
                {dishes[index].map(({ displayName, price }) => (
                  <li key={displayName} className="flex items-baseline justify-between gap-3 py-2.5">
                    <Text as="span" weight="semibold" className="min-w-0">{displayName}</Text>
                    <Text as="span" nowrap className="shrink-0 tabular-nums">{price}</Text>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Stack>
    </LandingReveal>
  );
}

export function BillEstimates({ title, note, tableTitle, columns, total, perPerson, tables }: Guide["estimate"] & { tables: Items["tables"] }) {
  return (
    <LandingReveal as="section">
      <Stack gap={4}>
        <Heading as="h2" level="h2">{title}</Heading>
        <Text tone="faded">{note}</Text>
        <div className="-mx-4 grid items-start gap-6 sm:mx-0 min-[1000px]:grid-cols-2">
          {tables.map((table) => (
            <div key={table.people} className="min-w-0 bg-surface px-3 pt-5 pb-8 [mask:conic-gradient(from_-45deg_at_bottom,#0000,#000_1deg_89deg,#0000_90deg)_50%/1rem_100%] sm:px-6">
              <table className="w-full border-collapse text-left text-sm">
                <caption className="pb-4 text-left font-display text-2xl font-bold">{tableTitle.replace("{people}", String(table.people))}</caption>
                <thead>
                  <tr className="border-b border-dashed border-border text-xs text-muted sm:text-sm">
                    <th scope="col" className="w-full py-2 pr-1 font-normal">{columns.dish}</th>
                    <th scope="col" className="px-1 py-2 text-right align-bottom font-normal sm:px-2">{columns.quantity}</th>
                    <th scope="col" className="py-2 pl-2 text-right align-bottom font-normal whitespace-nowrap">{columns.amount}</th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row) => (
                    <tr key={row.name}>
                      <th scope="row" className="py-2 pr-1 align-bottom font-medium">
                        <span className="flex items-end gap-1 sm:gap-2">
                          <span className="min-w-0">{row.name}</span>
                          <span aria-hidden="true" className="mb-1 min-w-2 flex-1 border-b-2 border-dotted border-muted/50" />
                        </span>
                      </th>
                      <td className="px-1 py-2 text-right align-bottom tabular-nums sm:px-2">{row.quantity}</td>
                      <td className="py-2 pl-2 text-right align-bottom whitespace-nowrap tabular-nums">{row.amount}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-dashed border-border">
                    <th scope="row" className="pt-3 pr-1 align-baseline text-base font-semibold">{total}</th>
                    <td colSpan={2} className="pt-3 pl-1 text-right align-baseline font-display text-2xl font-bold whitespace-nowrap text-accent tabular-nums sm:text-3xl">{table.total}</td>
                  </tr>
                </tfoot>
              </table>
              <Text variant="small" tone="faded" className="pt-3">
                {perPerson.replace("{people}", String(table.people)).replace("{amount}", table.perPerson)}
              </Text>
            </div>
          ))}
        </div>
      </Stack>
    </LandingReveal>
  );
}

export function ReadMore({ title, items }: Guide["readMore"]) {
  return (
    <LandingReveal as="section">
      <Stack gap={3}>
        <Heading as="h2" level="h2">{title}</Heading>
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <Text as="li" tone="faded" key={item.link.href}><LinkedText {...item} /></Text>
          ))}
        </ul>
      </Stack>
    </LandingReveal>
  );
}
