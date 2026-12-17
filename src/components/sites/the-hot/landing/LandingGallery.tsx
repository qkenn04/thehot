"use client";

import { Maximize2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cx } from "@/components/sites/nokto/ui";
import { ImageLightbox } from "@/components/sites/the-hot/home/ImageLightbox";
import { LandingReveal } from "./LandingReveal";
import type { LandingPhoto } from "./content";

export function LandingGallery({ photos }: { photos: readonly LandingPhoto[] }) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const lightboxImages = photos.map((photo) => ({
    src: photo.src,
    alt: photo.alt,
    title: photo.alt,
  }));

  return (
    <>
      <LandingReveal className="grid grid-cols-[1.35fr_1fr] gap-3 sm:grid-cols-[1.5fr_1fr] sm:gap-4">
        {photos.map((photo, index) => {
          const featured = index === 0;
          return (
            <LandingReveal
              key={photo.src}
              delay={index * 0.06}
              className={cx(
                "min-w-0",
                featured ? "aspect-square sm:aspect-[4/3]" : "h-full",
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
                      ? "(max-width: 639px) 58vw, (max-width: 1023px) 60vw, 560px"
                      : "(max-width: 639px) 42vw, (max-width: 1023px) 40vw, 370px"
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
            </LandingReveal>
          );
        })}
      </LandingReveal>

      <ImageLightbox
        images={lightboxImages}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </>
  );
}
