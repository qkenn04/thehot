import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: unknown }) => <a href={href}>{children as string}</a>,
}));

import { formatNoBreak } from "./noBreak";
import { PostBody } from "./PostBody";

describe("formatNoBreak", () => {
  it("inserts non-breaking spaces before currency symbols and inside phone numbers", () => {
    expect(formatNoBreak("Tháp Sapporo 638.000 ₫. Gọi 0967 539 939.")).toBe(
      "Tháp Sapporo 638.000\u00A0₫. Gọi 0967\u00A0539\u00A0939.",
    );
    expect(formatNoBreak("From 100,000 ₫ - 300,000 ₫")).toBe(
      "From 100,000\u00A0₫ - 300,000\u00A0₫",
    );
  });
});

describe("PostBody tables", () => {
  it("adds mobile quantity multiplier only when column 2 is Số lượng", () => {
    const html = renderToStaticMarkup(
      <PostBody
        body={`
| Món | Số lượng | Đơn giá | Thành tiền |
| --- | --- | --- | --- |
| Tiger Crystal | 12 | 20.000 ₫ | 240.000 ₫ |
| Da ếch rang muối | 1 | 59.000 ₫ | 59.000 ₫ |
`}
      />,
    );
    expect(html).toContain('class="sm:hidden"> × 12</span>');
    expect(html).not.toContain("× 1<");
    expect(html).toContain("240.000\u00A0₫");
  });

  it("does not add quantity multiplier when column 2 is Guests and preserves right alignment on headers", () => {
    const html = renderToStaticMarkup(
      <PostBody
        body={`
| Set | Guests | Beer included | Set price |
| --- | ---: | ---: | ---: |
| Kickoff set for 4 | 4 | 6 Tiger beers | 693,000 ₫ |
| Sharing set 1 for 6 | 6 | 8 Tiger beers | 1,159,000 ₫ |
`}
      />,
    );
    expect(html).not.toContain("× 4");
    expect(html).not.toContain("× 6");
    expect(html).toContain('<th scope="col" style="text-align:right">Guests</th>');
    expect(html).toContain('<th scope="col" style="text-align:right">Set price</th>');
    expect(html).toContain('data-label="Guests"');
    expect(html).toContain("693,000\u00A0₫");
  });
});
