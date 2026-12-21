import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import enMessages from "../../../../../messages/en.json";
import viMessages from "../../../../../messages/vi.json";
import { LanguageSwitch } from "./LanguageSwitch";

const mockState = {
  locale: "vi" as "vi" | "en",
  pathname: "/",
};

vi.mock("next-intl", () => ({
  useLocale: () => mockState.locale,
  useTranslations: (namespace?: string) => {
    const dict = mockState.locale === "en" ? enMessages : viMessages;
    const section = namespace ? (dict[namespace as keyof typeof dict] as Record<string, string>) : {};
    return (key: string) => section[key] ?? key;
  },
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    prefetch,
    children,
    ...rest
  }: {
    href: string;
    prefetch?: boolean;
    children: ReactNode;
    [key: string]: unknown;
  }) => {
    void prefetch;
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

vi.mock("@/i18n/navigation", () => ({
  usePathname: () => mockState.pathname,
  Link: ({
    href,
    locale,
    prefetch,
    children,
    ...rest
  }: {
    href: string;
    locale?: "vi" | "en";
    prefetch?: boolean;
    children: ReactNode;
    [key: string]: unknown;
  }) => {
    void prefetch;
    const resolved = locale === "en" ? (href === "/" ? "/en" : `/en${href}`) : href;
    return (
      <a href={resolved} {...rest}>
        {children}
      </a>
    );
  },
}));

describe("LanguageSwitch", () => {
  it("renders VI as current and EN link on Vietnamese routes", () => {
    mockState.locale = "vi";
    mockState.pathname = "/menu/list";
    const html = renderToStaticMarkup(<LanguageSwitch variant="header" />);
    expect(html).toContain('aria-label="Ngôn ngữ"');
    expect(html).toContain('href="/menu/list" lang="vi" hrefLang="vi" aria-current="true"');
    expect(html).toContain('href="/en/menu/list" lang="en" hrefLang="en"');
    expect(html).toContain("text-small");
    expect(html).toContain('<span aria-hidden="true" class="inline-flex h-full items-center leading-none">VI</span><span class="sr-only">Tiếng Việt</span>');
    expect(html).toContain('<span aria-hidden="true" class="inline-flex h-full items-center leading-none">EN</span><span class="sr-only">English</span>');
  });

  it("renders EN as current and VI link on English routes", () => {
    mockState.locale = "en";
    mockState.pathname = "/";
    const html = renderToStaticMarkup(<LanguageSwitch variant="menu" />);
    expect(html).toContain('aria-label="Language"');
    expect(html).toContain('href="/" lang="vi" hrefLang="vi"');
    expect(html).toContain('href="/en" lang="en" hrefLang="en" aria-current="true"');
    expect(html).toContain("type-label");
  });

  it("switches between /blog and /en/blog on the blog index", () => {
    mockState.locale = "vi";
    mockState.pathname = "/blog";
    const html = renderToStaticMarkup(<LanguageSwitch variant="header" />);
    expect(html).toContain('href="/blog" lang="vi" hrefLang="vi" aria-current="true"');
    expect(html).toContain('href="/en/blog" lang="en" hrefLang="en"');
  });

  it("keeps current URL and links the other locale to the blog list on detail routes", () => {
    mockState.locale = "en";
    mockState.pathname = "/blog/da-lat-beer-garden-guide";
    const html = renderToStaticMarkup(<LanguageSwitch variant="header" />);
    expect(html).toContain('href="/blog" lang="vi" hrefLang="vi"');
    expect(html).toContain('href="/en/blog/da-lat-beer-garden-guide" lang="en" hrefLang="en" aria-current="true"');
  });
});
