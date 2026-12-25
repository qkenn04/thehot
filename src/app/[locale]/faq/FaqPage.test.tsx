import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi as vitest } from "vitest";
import { menuGroups } from "@/components/sites/nokto/menu/data";
import { reservation } from "@/components/sites/nokto/reservation/content";
import { pendingFacts } from "@/components/sites/nokto/site";
import en from "../../../../messages/en.json";
import vi from "../../../../messages/vi.json";
import type { Locale } from "@/i18n/routing";
import { FaqPage } from "./FaqPage";

vitest.mock("@/i18n/navigation", () => ({
  usePathname: () => "/faq",
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

function renderFaq(locale: Locale) {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} timeZone="Asia/Ho_Chi_Minh" messages={locale === "en" ? en : vi}>
      <FaqPage locale={locale} />
    </NextIntlClientProvider>,
  );
}

function faqEntries(markup: string) {
  const article = markup.match(/<article\b[^>]*>([\s\S]*?)<\/article>/)?.[1] ?? "";
  return Array.from(article.matchAll(/<h2\b[^>]*>(.*?)<\/h2>\s*<p\b[^>]*>(.*?)<\/p>/g), ([, question, answer]) => ({
    question,
    answer,
  }));
}

function prices(text: string) {
  return Array.from(text.matchAll(/([\d.,]+)\s+₫/g), ([, price]) => Number(price.replace(/[.,]/g, "")));
}

const locales = ["vi", "en"] as const;

it.each(locales)("shows 13 FAQ questions and answers in %s", (locale) => {
  expect(faqEntries(renderFaq(locale))).toHaveLength(13);
});

it.each(locales)("links to the price list, venue and calendar in %s", (locale) => {
  const prefix = locale === "en" ? "/en" : "";
  const labels = locale === "en"
    ? ["price list", "the venue", "event calendar"]
    : ["bảng giá", "không gian quán", "lịch sự kiện"];
  const links = faqEntries(renderFaq(locale)).flatMap(({ answer }) =>
    Array.from(answer.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g), ([, href, label]) => [href, label]),
  );
  expect(links).toEqual([
    [`${prefix}/menu/list`, labels[0]],
    [`${prefix}/beer-garden`, labels[1]],
    [`${prefix}/events`, labels[2]],
  ]);
});

it.each(locales)("publishes the visible FAQs as plain JSON-LD in %s", (locale) => {
  const markup = renderFaq(locale);
  const entries = faqEntries(markup);
  const scripts = Array.from(markup.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g));
  const faq = scripts.flatMap(([, json]) => JSON.parse(json)["@graph"]).find((node) => node["@type"] === "FAQPage");

  expect(faq.mainEntity).toEqual(entries.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer.replace(/<[^>]+>/g, "") },
  })));
});

it.each(locales)("matches menu prices and bundled Tiger beer counts in %s", (locale) => {
  const menuCombos = menuGroups.flatMap(({ categories }) => categories)
    .filter(({ id }) => id === "combo")
    .flatMap(({ items }) => items);
  const combos = faqEntries(renderFaq(locale))[5].answer;
  const offers = Array.from(combos.matchAll(/(?:Combo |Combos for )(\d+)([^<]+?)(\d+) (?:bia Tiger|Tiger beers)/g), ([, guests, cost, beers]) =>
    ({ guests: Number(guests), prices: prices(cost), beers: Number(beers) }),
  );

  expect(offers.map(({ guests }) => guests)).toEqual([4, 6]);
  for (const offer of offers) {
    const group = menuCombos.filter(({ description }) => description?.startsWith(`Combo ${offer.guests} người:`));
    expect(offer.prices).toEqual([...new Set(group.map(({ price }) => price))].sort((a, b) => a - b));
    expect(group.map(({ description }) => Number(description?.match(/(\d+) bia Tiger/)?.[1]))).toEqual(
      group.map(() => offer.beers),
    );
  }
  expect(combos.match(/\d\u00a0₫/g)).toHaveLength(3);
});

it.each(locales)("matches the site's typical spend per guest in %s", (locale) => {
  const spend = faqEntries(renderFaq(locale))[4].answer;
  expect(prices(spend)).toEqual(prices(pendingFacts.priceRange ?? ""));
  expect(spend.match(/\d\u00a0₫/g)).toHaveLength(2);
});

it.each(locales)("matches the reservation form guest limits in %s", (locale) => {
  const { question, answer } = faqEntries(renderFaq(locale))[9];
  const { min, max } = reservation.guests;

  expect(question.match(/\d+/g)?.map(Number)).toEqual([max]);
  expect(answer.match(/(\d+) (?:đến|to) (\d+)/)?.slice(1).map(Number)).toEqual([min, max]);
});
