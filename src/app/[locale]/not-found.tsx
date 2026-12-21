import { useTranslations } from "next-intl";
import { BrandMark } from "@/components/sites/nokto/chrome/BrandMark";
import { site } from "@/components/sites/nokto/site";
import { ButtonLink, Heading, Section, Stack, Text } from "@/components/sites/nokto/ui";
import { trackAttrs } from "@/lib/analytics";

export default function NotFound() {
  const t = useTranslations();
  return (
    <Section as="main" minH="dvh" tone="background">
      <Stack justify="between" fullHeight>
        <BrandMark />
        <Stack gap={6}>
          <Heading as="h1" level="h1">
            {t("notFound.title")}
          </Heading>
          <Text variant="editorial" tone="muted">
            {t("notFound.body")}
          </Text>
          <div className="pt-4">
            <ButtonLink href={site.cta.href} {...trackAttrs("booking_cta_click", { location: "not_found" })}>{t("nav.reservation")}</ButtonLink>
          </div>
        </Stack>
        <span aria-hidden />
      </Stack>
    </Section>
  );
}
