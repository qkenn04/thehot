import { describe, expect, it } from "vitest";
import type { HomeEvent } from "@/components/sites/the-hot/home/events";
import { breadcrumbJsonLd, composeEventDescription, faqPageJsonLd, homeEventsJsonLd } from "./structured-data";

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
        inLanguage: "vi",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Trang chủ", item: origin },
          { "@type": "ListItem", position: 2, name: "Bảng giá món nhậu & bia", item: `${origin}/menu/list` },
        ],
      }],
    });
  });
});

describe("homeEventsJsonLd", () => {
  it("keeps ongoing and upcoming events and drops an event once its scheduled end has passed", () => {
    const events = [
      scheduledEvent("ended", "2026-12-19T16:30:00+07:00", "2026-12-19T17:00:00+07:00"),
      scheduledEvent("ongoing", "2026-12-19T16:30:00+07:00", "2026-12-19T19:00:00+07:00"),
      scheduledEvent("upcoming", "2026-12-20T16:30:00+07:00"),
    ];

    const json = homeEventsJsonLd(events, Date.parse("2026-12-19T18:00:00+07:00"));

    expect(json).toContain('"name":"ongoing"');
    expect(json).toContain('"name":"upcoming"');
    expect(json).not.toContain('"name":"ended"');
  });

  it("keeps events without an end time through their start day in Đà Lạt", () => {
    const events = [scheduledEvent("one night", "2026-12-19T16:30:00+07:00")];

    expect(homeEventsJsonLd(events, Date.parse("2026-12-19T16:59:59Z"))).toContain('"name":"one night"');
    expect(homeEventsJsonLd(events, Date.parse("2026-12-19T17:00:00Z"))).toBeNull();
  });
});

describe("faqPageJsonLd", () => {
  it("emits a FAQPage node matching the provided questions and answers", () => {
    const items = [
      { question: "The Hot mở cửa mấy giờ?", answer: "Mỗi ngày từ 16:30 tới 24:00." },
      { question: "The Hot ở đâu?", answer: "28 Sương Nguyệt Ánh, P. Lâm Viên, Đà Lạt." },
    ];
    const parsed = JSON.parse(faqPageJsonLd(items, "vi"));
    expect(parsed["@graph"]).toEqual([
      {
        "@type": "FAQPage",
        "@id": expect.stringMatching(/\/hoi-dap#faq$/),
        url: expect.stringMatching(/\/hoi-dap$/),
        inLanguage: "vi-VN",
        mainEntity: [
          {
            "@type": "Question",
            name: "The Hot mở cửa mấy giờ?",
            acceptedAnswer: { "@type": "Answer", text: "Mỗi ngày từ 16:30 tới 24:00." },
          },
          {
            "@type": "Question",
            name: "The Hot ở đâu?",
            acceptedAnswer: { "@type": "Answer", text: "28 Sương Nguyệt Ánh, P. Lâm Viên, Đà Lạt." },
          },
        ],
      },
    ]);

    const enParsed = JSON.parse(faqPageJsonLd([{ question: "Where is The Hot?", answer: "28 Suong Nguyet Anh, Lam Vien Ward, Da Lat." }], "en"));
    expect(enParsed["@graph"][0].url).toMatch(/\/en\/faq$/);
    expect(enParsed["@graph"][0].inLanguage).toBe("en");
  });
});

function scheduledEvent(title: string, startsAt: string, endsAt?: string): HomeEvent {
  return {
    id: title,
    title,
    poster: "/event.jpg",
    posterAlt: title,
    tags: [],
    timing: { kind: "scheduled", startsAt, endsAt },
  };
}
