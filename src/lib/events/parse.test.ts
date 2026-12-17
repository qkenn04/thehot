import { describe, expect, it } from "vitest";
import { parseEventPost } from "./parse";
import { eventsFileSchema } from "./schema";

const code = "DgzDgtzzgnn";
const imageFile = "dgzdgtzzgnn.jpg";

function parse(caption: string) {
  return parseEventPost({ code, caption, imageFile });
}

describe("parseEventPost", () => {
  it("reads a time and strips the leading emoji without losing Vietnamese letters", () => {
    expect(parse("🔥 Đêm nhạc Đà Lạt\nNgày: 19/12/2026 20:00\n#sukien")).toEqual({
      id: code,
      title: "Đêm nhạc Đà Lạt",
      startsAt: "2026-12-19T20:00:00+07:00",
      dateOnly: false,
      imageFile,
      sourceUrl: "https://www.instagram.com/p/DgzDgtzzgnn/",
    });
  });

  it("extracts the caption body after the date and strips the event marker", () => {
    expect(parse("Đêm nhạc\r\nDòng trước ngày\r\nNgày: 19/12/2026 20:00\r\n\r\nNhạc sống tối nay.\r\nMời bạn ghé quán!\r\n#SuKien"))
      .toMatchObject({ captionBody: "Nhạc sống tối nay.\r\nMời bạn ghé quán!" });
  });

  it("reads a date without a time and accepts mixed case in the hashtag", () => {
    expect(parse("Đêm nhạc\nNgày: 29/02/2028\n#SuKien")).toMatchObject({
      startsAt: "2028-02-29T00:00:00+07:00",
      dateOnly: true,
    });
  });

  it.each([
    "Poster\nNgày: 31/02/2026\n#sukien",
    "Poster\nNgày: 19/12/2026 25:00\n#sukien",
    "Poster\nNgày: 19/12/2026",
    "Poster\n19/12/2026\n#sukien",
  ])("rejects %j", (caption) => {
    expect(parse(caption)).toBeNull();
  });
});

describe("eventsFileSchema", () => {
  const event = parse("Poster\nNgày: 19/12/2026\n#sukien");
  const file = { fetchedAt: "2026-12-17T08:00:00.000Z", events: [event] };

  it("accepts the parser output and caps the file at 50 events", () => {
    expect(eventsFileSchema.safeParse(file).success).toBe(true);
    expect(eventsFileSchema.safeParse({ ...file, events: Array(51).fill(event) }).success).toBe(false);
  });

  it.each([
    { startsAt: "2026-02-31T00:00:00+07:00" },
    { startsAt: "2026-12-19T20:00:00+07:00" },
    { imageFile: "DgzDgtzzgnn.jpg" },
    { sourceUrl: "https://example.com/p/DgzDgtzzgnn/" },
    { unknownField: true },
  ])("rejects an event with %j", (fields) => {
    expect(eventsFileSchema.safeParse({ ...file, events: [{ ...event, ...fields }] }).success).toBe(false);
  });
});
