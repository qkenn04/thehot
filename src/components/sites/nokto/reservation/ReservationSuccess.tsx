import { useLocale } from "next-intl";
import Image from "next/image";
import { trackAttrs } from "@/lib/analytics";
import { siteImage } from "../site";
import { ButtonLink, Heading, Stack, Text, buttonClass } from "../ui";
import { reservationContent } from "./content";
import { ReservationSummary } from "./steps";
import type { ReservationData } from "./validation";

/** Local summary with phone and Facebook actions to confirm with the restaurant. */
export function ReservationSuccess({ data, onReset }: { data: ReservationData; onReset: () => void }) {
  const { success } = reservationContent[useLocale() === "en" ? "en" : "vi"];

  return (
    <Stack gap={12}>
      <Stack gap={6}>
        <div aria-hidden className="relative h-12 w-12">
          <Image src={siteImage("check.svg")} alt="" fill sizes="3rem" className="object-contain" />
        </div>
        <Text variant="label" tone="muted">
          {success.label}
        </Text>
        <Heading as="h2" level="h1">
          {success.title}
        </Heading>
        <Text variant="editorial" leading="snug" tone="faded" measure="wide">
          {success.subtitle}
        </Text>
      </Stack>
      <ReservationSummary data={data} />
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-8">
        {success.ctas.map((cta) =>
          cta.href ? (
            <ButtonLink
              key={cta.label}
              href={cta.href}
              variant={cta.variant}
              className={cta.method === "phone" ? "border border-border px-6 py-3" : undefined}
              {...trackAttrs("contact_click", { method: cta.method, location: "reservation" })}
            >
              {cta.label}
            </ButtonLink>
          ) : (
            <button key={cta.label} type="button" onClick={onReset} className={buttonClass(cta.variant)}>
              {cta.label}
            </button>
          ),
        )}
      </div>
    </Stack>
  );
}
