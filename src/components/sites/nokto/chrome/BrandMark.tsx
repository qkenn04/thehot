"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { Link, usePathname } from "@/i18n/navigation";
import { site } from "../site";
import { useRestartPage } from "./PageTransition";

/** CSS width of the logo at a CSS height in px, rounded up. */
const widthAt = (height: number) => Math.ceil((height * site.logo.width) / site.logo.height);

/** `sizes` of the default logo; other logos reuse it so the browser picks the same, already cached file. */
export const LOGO_SIZES = `(min-width: 640px) ${widthAt(80)}px, ${widthAt(64)}px`;

/**
 * Height classes per size and the `sizes` that match them, so the browser fetches a file close to the rendered width
 * (phones: 86px, about a 256px-wide file at 1.75x) rather than the 640px original. The `lg` clamp never exceeds the
 * `sm` height, so the `sm` width covers it.
 */
const SIZES = {
  default: { className: "h-16 sm:h-20 lg:h-[clamp(3.5rem,9vh,5rem)]", sizes: LOGO_SIZES },
  large: { className: "h-28", sizes: `${widthAt(112)}px` },
  compact: { className: "h-12", sizes: `${widthAt(48)}px` },
  footer: { className: "h-12", sizes: LOGO_SIZES },
} as const;

/** Logo link. On the home page it replays the entrance instead of navigating. */
export function BrandMark({
  size = "default",
  onNavigate,
}: {
  size?: keyof typeof SIZES;
  onNavigate?: () => void;
}) {
  const t = useTranslations("common");
  const pathname = usePathname();
  const restart = useRestartPage();

  return (
    <Link
      href="/"
      onClick={(event) => {
        onNavigate?.();
        if (pathname === "/") {
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: "instant" });
          restart();
        }
      }}
      aria-label={t("brandAlt")}
      className="inline-flex items-center transition-opacity duration-[var(--duration-fast)] hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      {/*
        The fixed aspect ratio keeps the original's width: resized files round their height (256x192 vs 640x479).
      */}
      <Image
        src={site.logo.src}
        alt={t("brandAlt")}
        width={site.logo.width}
        height={site.logo.height}
        sizes={SIZES[size].sizes}
        loading={size === "footer" ? "lazy" : "eager"}
        fetchPriority="low"
        style={{ aspectRatio: `${site.logo.width} / ${site.logo.height}` }}
        className={`block w-auto shrink-0 ${SIZES[size].className}`}
      />
    </Link>
  );
}
