import { describe, expect, it } from "vitest";
import { needsEventReview, parseEventPost } from "./parse";
import { eventsFileSchema } from "./schema";

const code = "DgzDgtzzgnn";
const imageFile = "dgzdgtzzgnn.jpg";

function parse(caption: string, postedAt = "2026-12-17T08:00:00Z") {
  return parseEventPost({ code, caption, imageFile, postedAt });
}

describe("parseEventPost", () => {
  it("reads an explicit time and preserves Vietnamese letters and caption text", () => {
    expect(parse("🔥 Đêm nhạc Đà Lạt\nNgày: 19/12/2026 20:00\n\nMời bạn ghé quán!")).toEqual({
      id: code,
      title: "Đêm nhạc Đà Lạt",
      captionBody: "Mời bạn ghé quán!",
      startsAt: "2026-12-19T20:00:00+07:00",
      dateOnly: false,
      imageFile,
      sourceUrl: "https://www.instagram.com/p/DgzDgtzzgnn/",
    });
  });

  it("uses the date in Vietnam, rolls December into January and ignores opening hours", () => {
    expect(parse("Đêm nhạc\nHẹn gặp bạn 03/01. Mở cửa 17h30.", "2026-12-31T18:00:00Z")).toMatchObject({
      startsAt: "2027-01-03T00:00:00+07:00",
      dateOnly: true,
    });
    expect(parse("Đêm nhạc 01/01", "2026-12-31T18:00:00Z")?.startsAt).toBe("2027-01-01T00:00:00+07:00");
    expect(parse("Đêm nhạc 31/12", "2026-12-31T18:00:00Z")).toBeNull();
  });

  it("accepts the sixtieth day and a valid leap day", () => {
    expect(parse("Đêm nhạc 15/02", "2026-12-17T08:00:00Z")?.startsAt).toBe("2027-02-15T00:00:00+07:00");
    expect(parse("Đêm nhạc 29/02/2028", "2028-01-01T08:00:00Z")?.startsAt).toBe("2028-02-29T00:00:00+07:00");
  });

  it.each([
    "Poster\n32/13",
    "Poster\n31/02/2027",
    "Poster\nNgày: 19/12/2026 25:00",
    "Poster\n16/12/2026",
    "Poster\n16/02/2027",
    "Poster\nHotline 0967 539 939 hoặc 0909/12/2026",
    "Poster\nTối nay gặp nhau",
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

it("reads a dotted date from the Burning Sound caption", () => {
  expect(parse("🔥 THE HOT BURNING SOUND #1: Thợ Hát DUY MẠNH | 16.08 🔥\nMở màn chuỗi đêm nhạc Burning Sound", "2025-08-08T08:31:40Z")?.startsAt)
    .toBe("2025-08-16T00:00:00+07:00");
});

it("normalizes styled letters and resolves a Saturday in Vietnam", () => {
  expect(parse("𝗧𝗵𝘂̛́ 7 này, The Hot lên nhạc với dàn line-up cực cháy:\nDJ Peter | DJ Forte | DJ Lofear")?.startsAt)
    .toBe("2026-12-19T00:00:00+07:00");
  expect(parse("Thứ 7 này, 05/12, The Hot lên nhạc với dàn line-up cực cháy", "2026-12-01T09:00:00Z")?.startsAt)
    .toBe("2026-12-05T00:00:00+07:00");
});

it("leaves relative announcements and closures out of publication", () => {
  expect(parse("VINA HOT TỐI NAY\nDJ Peter")).toBeNull();
  expect(parse("29/09: THE HOT TẠM OFF 1 NGÀY!", "2026-09-29T00:00:00Z")).toBeNull();
  expect(parse("DJ Peter\nGiá 19.12k, mở cửa 19.12:00")).toBeNull();
});

it.each(["Điểm 9.12", "Giờ mở cửa 20.12"])("does not publish a dotted number in %s", (line) => {
  const caption = `DJ tối nay\n${line}`;
  expect(parse(caption, "2026-12-08T00:00:00Z")).toBeNull();
  expect(needsEventReview(caption)).toBe(true);
});

it("normalizes the title and body of an event caption", () => {
  expect(parse("𝐇𝐀𝐋𝐋𝐎𝐖𝐄𝐄𝐍 𝐍𝐈𝐆𝐇𝐓\nNgày: 31/10/2026\n𝐃𝐉 Peter", "2026-10-24T00:00:00Z"))
    .toMatchObject({ title: "HALLOWEEN NIGHT", captionBody: "DJ Peter" });
});
