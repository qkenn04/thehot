"use client";

import { Maximize2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cx } from "@/components/sites/nokto/ui";
import { ImageLightbox } from "@/components/sites/the-hot/home/ImageLightbox";

export function EventPosterButton({
  src,
  alt,
  sizes,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={cx(
          "group relative block overflow-hidden bg-background text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          className,
        )}
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-700 ease-cinema motion-safe:group-hover:scale-105 motion-safe:group-focus-visible:scale-105"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/40 bg-black/45 text-white backdrop-blur-sm transition-colors group-hover:bg-black/75"
        >
          <Maximize2 size={14} strokeWidth={1.5} />
        </span>
      </button>

      {open && (
        <ImageLightbox
          images={[{ src, alt, title: alt }]}
          index={0}
          onIndexChange={() => {}}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
