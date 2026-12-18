import { describe, expect, it } from "vitest";
import { breadcrumbJsonLd, composeEventDescription } from "./structured-data";

describe("composeEventDescription", () => {
  it("combines a manual event's subtitle and the venue name", () => {
    expect(composeEventDescription({ title: "Sax-y Night", subtitle: " Biểu diễn Saxophone " }))
      .toBe("Biểu diễn Saxophone tại The Hot Beer Garden.");
  });

  it("falls back to the event title and venue for legacy or blank captions", () => {
    expect(composeEventDescription({ title: "Đêm nhạc", captionBody: " \n " }))
      .toBe("Đêm nhạc tại The Hot Beer Garden.");
  });

  it("normalizes and limits the caption without splitting a Unicode code point", () => {
    const prefix = `Nhạc sống ${"🎵".repeat(190)}`;
    expect(composeEventDescription({ title: "Đêm nhạc", captionBody: prefix.replace("sống ", "sống\n") + " tiếp theo" }))
      .toBe(prefix);
  });
});

describe("breadcrumbJsonLd", () => {
  it("uses an ordered pair of absolute URLs and the existing page title", () => {
    const origin = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
    expect(JSON.parse(breadcrumbJsonLd("/menu/list"))).toEqual({
      "@context": "https://schema.org",
      "@graph": [{
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Trang chủ", item: origin },
          { "@type": "ListItem", position: 2, name: "Bảng giá món nhậu & bia", item: `${origin}/menu/list` },
        ],
      }],
    });
  });
});
