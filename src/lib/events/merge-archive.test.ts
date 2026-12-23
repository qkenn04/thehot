import { expect, it } from "vitest";
import { mergeArchive } from "./merge-archive";
import type { ArchiveMonthFile, ParsedEvent } from "./schema";

function event(day: string, code: string): ParsedEvent {
  return {
    id: code, title: "Đêm nhạc", startsAt: `${day}T00:00:00+07:00`, dateOnly: true,
    imageFile: `${code}-0123456789abcdef.jpg`, sourceUrl: `https://www.instagram.com/p/${code}/`,
  };
}

it("keeps past entries, skips dates inside a previous month's event and preserves curated fields on refresh", () => {
  const previous = { ...event("2026-12-31", "previous"), endsAt: "2027-01-02T00:00:00+07:00" };
  const curated = { ...event("2027-01-03", "curated"), title: "Tên đã sửa", subtitle: "DJ", hidden: true as const };
  const updatedAt = "2027-01-01T00:00:00Z";
  const stored = new Map<string, ArchiveMonthFile>([
    ["2026-12", { updatedAt, events: [previous] }],
    ["2027-01", { updatedAt, events: [curated] }],
  ]);
  const newest = { ...event("2027-01-03", "newest"), captionBody: "Caption mới" };
  const posts = [newest, event("2027-01-03", "olderpost"), event("2027-01-01", "covered"), event("2026-12-31", "pastpost")];
  const changes = mergeArchive(stored, posts, "2027-01-01", updatedAt);
  expect([...changes.keys()]).toEqual(["2027-01"]);
  expect(changes.get("2027-01")?.events).toEqual([{
    ...curated, imageFile: newest.imageFile, sourceUrl: newest.sourceUrl, captionBody: newest.captionBody,
  }]);
  expect(mergeArchive(new Map([...stored, ...changes]), posts, "2027-01-01", "2027-01-01T01:00:00Z").size).toBe(0);
});
