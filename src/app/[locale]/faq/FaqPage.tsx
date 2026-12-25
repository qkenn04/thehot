import Link from "next/link";
import { createTranslator } from "next-intl";
import type { ReactNode } from "react";
import en from "../../../../messages/en.json";
import vi from "../../../../messages/vi.json";
import { FixedPhoto } from "@/components/sites/nokto/chrome/FixedPhoto";
import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { hotImage } from "@/components/sites/nokto/site";
import { formatNoBreak } from "@/components/sites/the-hot/blog/noBreak";
import { ButtonLink, Heading, Section, SplitColumn, Stack, Text } from "@/components/sites/nokto/ui";
import type { Locale } from "@/i18n/routing";
import { localizedPath } from "@/seo/alternates";
import { BreadcrumbJsonLd } from "@/seo/BreadcrumbJsonLd";
import { faqPageJsonLd } from "@/seo/structured-data";

const faqOrder = [
  "hours", "location", "booking", "price", "spend", "combos", "food",
  "outdoor", "music", "largeGroups", "birthday", "distance", "changes",
] as const;

const inlineLink =
  "py-[2px] text-accent underline decoration-1 underline-offset-4 transition-colors duration-[var(--duration-fast)] hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

const plainText = (text: string) => text;

export function FaqPage({ locale }: { locale: Locale }) {
  const messages = locale === "en" ? en : vi;
  const answers = Object.fromEntries(faqOrder.map((key) => [key, formatNoBreak(messages.faq.items[key].answer)]));
  const t = createTranslator({ locale, messages: answers });
  const link = (path: string, label: ReactNode) => (
    <Link href={localizedPath(path, locale)} className={inlineLink}>{label}</Link>
  );
  const links = {
    menu: (label: ReactNode) => link("/menu/list", label),
    garden: (label: ReactNode) => link("/beer-garden", label),
    events: (label: ReactNode) => link("/events", label),
  };
  const items = faqOrder.map((key) => ({
    question: messages.faq.items[key].question,
    answer: t.markup(key, { menu: plainText, garden: plainText, events: plainText }),
    richAnswer: t.rich(key, links),
  }));
  const jsonLd = faqPageJsonLd(items, locale);

  return (
    <>
      <BreadcrumbJsonLd path="/faq" locale={locale} />
      <main id="main-content" className="relative w-full">
        <FixedPhoto src={hotImage("welcome.jpg")} alt={messages.terms.image} />
        <SplitColumn>
          <Section as="div" padY="none">
            <Stack gap={4} className="pt-32 pb-24 sm:pt-40 sm:pb-28 md:pt-44 md:pb-32 lg:pt-48 xl:pt-52">
              <article className="flex max-w-[68ch] flex-col">
                <Stack gap={10}>
                  <div className="border-b border-border-subtle pb-10">
                    <Heading as="h1" level="h1">
                      {messages.faq.title}
                    </Heading>
                  </div>
                  <ol className="flex flex-col">
                    {items.map((item, index) => (
                      <li key={item.question} className="border-b border-border-subtle">
                        <Stack gap={4} className="py-8 lg:py-10">
                          <div className="grid grid-cols-1 gap-y-4 lg:grid-cols-[3rem_1fr] lg:gap-x-10">
                            <Text as="span" variant="label" tone="accent">
                              {String(index + 1).padStart(2, "0")}
                            </Text>
                            <Stack gap={3}>
                              <Heading as="h2" level="h3">
                                {item.question}
                              </Heading>
                              <Text tone="soft" measure="wide">
                                {item.richAnswer}
                              </Text>
                            </Stack>
                          </div>
                        </Stack>
                      </li>
                    ))}
                  </ol>
                  <div className="pt-6">
                    <ButtonLink href="/" variant="ghost">
                      {messages.legal.home}
                    </ButtonLink>
                  </div>
                </Stack>
              </article>
            </Stack>
          </Section>
        </SplitColumn>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      </main>
      <SiteFooter />
    </>
  );
}
