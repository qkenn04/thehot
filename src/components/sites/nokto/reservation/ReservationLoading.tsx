import { useTranslations } from "next-intl";
import { SplitColumn } from "../ui";

/** Suspense fallback for the reservation page matching the compact hero and form above the fold. */
export function ReservationLoading() {
  const t = useTranslations("reservation");
  return (
    <main aria-busy="true" aria-live="polite" className="relative w-full bg-background">
      <span className="sr-only">{t("loading")}</span>
      <SplitColumn>
        <div className="section-pad flex flex-col pt-28 pb-6 sm:pt-36 sm:pb-8 md:pt-48 md:pb-12 lg:pt-48 lg:pb-10 xl:pt-52 xl:pb-10 motion-safe:animate-pulse">
          <div className="flex flex-col gap-3 sm:gap-4">
            <div className="h-12 w-3/4 bg-surface sm:h-14" />
            <div className="h-10 w-full max-w-[44ch] bg-surface/60" />
          </div>
          <div className="mt-6 flex flex-col gap-8 pb-16 lg:mt-8 lg:gap-10">
            <div className="flex flex-col gap-4">
              <div className="h-3 w-20 bg-surface" />
              <div className="h-14 w-full max-w-md bg-surface/50" />
            </div>
            <div className="h-9 w-48 bg-surface" />
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <div className="h-3 w-16 bg-surface" />
                <div className="h-12 w-full border-b border-border" />
              </div>
              <div className="flex flex-col gap-2">
                <div className="h-3 w-20 bg-surface" />
                <div className="h-12 w-full border border-border" />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <div className="h-3 w-14 bg-surface" />
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
                  <div key={index} className="h-11 border border-border bg-surface/30" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </SplitColumn>
    </main>
  );
}
