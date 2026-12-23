import Image from "next/image";
import styles from "./FixedPhoto.module.css";

/**
 * Desktop-only photograph pinned to the right half of the viewport while the left column scrolls.
 * Pair it with a `relative z-10 lg:w-1/2` content column inside `<main className="relative w-full">`.
 */
export function FixedPhoto({
  src,
  alt = "",
  objectPosition,
  overlay = "none",
  priority = false,
}: {
  src: string;
  alt?: string;
  objectPosition?: string;
  overlay?: "none" | "reservation";
  priority?: boolean;
}) {
  return (
    <aside
      aria-hidden
      className="split-panel pointer-events-none fixed top-0 isolate z-0 hidden h-dvh overflow-hidden lg:block"
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(min-width: 2400px) 57rem, 50vw"
        preload={priority ? undefined : true}
        loading={priority ? "eager" : undefined}
        fetchPriority={priority ? "high" : undefined}
        style={objectPosition ? { objectPosition } : undefined}
        className="object-cover"
      />
      {overlay === "reservation" ? <div className={styles.overlay} /> : null}
    </aside>
  );
}
