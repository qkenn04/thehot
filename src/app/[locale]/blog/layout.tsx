import type { ReactNode } from "react";

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ locale: "vi" }];
}

export default function BlogLayout({ children }: { children: ReactNode }) {
  return children;
}
