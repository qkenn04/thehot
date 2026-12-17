"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { revealOnScroll } from "@/components/sites/the-hot/home/motion";

const motionTags = {
  div: motion.div,
  section: motion.section,
} as const;

export function LandingReveal({
  as = "div",
  delay = 0,
  className,
  children,
}: {
  as?: keyof typeof motionTags;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion() ?? false;
  const props = revealOnScroll(reduce, delay);
  const Tag = motionTags[as];

  return (
    <Tag
      {...props}
      {...(reduce ? { animate: { opacity: 1, y: 0, rotate: 0, scale: 1 } } : {})}
      className={className}
    >
      {children}
    </Tag>
  );
}
