import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { getHeadings } from "./headings";
import { PostBody } from "./PostBody";
import { getPost, type PostSlug } from "./posts";

vi.mock("@/i18n/navigation", () => ({ Link: "a" }));

describe("blog headings", () => {
  it("creates Vietnamese ids, deduplicates them and skips lower headings and fenced code", () => {
    expect(getHeadings([
      "## Câu hỏi thường gặp",
      "### Câu hỏi nhỏ",
      "```md",
      "## Khách nói gì",
      "```",
      "~~~markdown",
      "## Mẫu",
      "~~~",
      "## Giờ đến và không gian tại The Hot",
      "## Câu hỏi thường gặp",
      "## Câu hỏi thường gặp",
    ].join("\n"))).toEqual([
      { id: "cau-hoi-thuong-gap", text: "Câu hỏi thường gặp" },
      { id: "gio-den-va-khong-gian-tai-the-hot", text: "Giờ đến và không gian tại The Hot" },
      { id: "cau-hoi-thuong-gap-2", text: "Câu hỏi thường gặp" },
      { id: "cau-hoi-thuong-gap-3", text: "Câu hỏi thường gặp" },
    ]);
  });

  it.each<[PostSlug, number]>([
    ["dalat-group-dining-combos", 7],
    ["dinner-with-friends-dalat", 5],
    ["dalat-beer-guide", 7],
  ])("matches the %s article's %i rendered headings", (slug, count) => {
    const { body } = getPost(slug);
    const headings = getHeadings(body);
    const html = renderToStaticMarkup(<PostBody body={body} />);
    expect(headings).toHaveLength(count);
    expect(Array.from(html.matchAll(/<h2[^>]*\bid="([^"]+)"[^>]*>(.*?)<\/h2>/g), ([, id, text]) => ({ id, text }))).toEqual(headings);
  });
});
