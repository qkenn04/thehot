"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { getHeadings } from "./headings";
import styles from "./PostBody.module.css";

export function TableOfContents({
  headings,
  label = "Mục lục",
}: {
  headings: ReturnType<typeof getHeadings>;
  label?: string;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  const [current, setCurrent] = useState<string>();

  useEffect(() => {
    const targets = headings.flatMap(({ id }) => document.getElementById(id) ?? []);
    const first = targets[0];
    if (!first) return;

    let observer: IntersectionObserver;
    const observe = () => {
      observer?.disconnect();
      const line = Number.parseFloat(getComputedStyle(first).scrollMarginTop) + 4;
      observer = new IntersectionObserver(() => {
        setCurrent(targets.findLast((target) => target.getBoundingClientRect().top <= line)?.id);
      }, { rootMargin: `0px 0px ${line - window.innerHeight}px` });
      targets.forEach((target) => observer.observe(target));
    };

    observe();
    window.addEventListener("resize", observe);
    return () => {
      window.removeEventListener("resize", observe);
      observer.disconnect();
    };
  }, [headings]);

  if (!headings.length) return null;

  const followAnchor = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.stopPropagation();
    if (details.current) details.current.open = false;
  };

  const links = (
    <ul>
      {headings.map(({ id, text }) => (
        <li key={id}><a href={`#${id}`} aria-current={current === id ? "true" : undefined} onClick={followAnchor}>{text}</a></li>
      ))}
    </ul>
  );

  return (
    <nav aria-label={label} className={styles.toc}>
      <div className={styles.desktopToc}>
        <p className="type-label text-xs! text-muted mb-3">{label}</p>
        {links}
      </div>
      <details ref={details} className={styles.mobileToc}>
        <summary>{label}</summary>
        {links}
      </details>
    </nav>
  );
}
