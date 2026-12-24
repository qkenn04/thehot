import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { parseEventPost } from "../../src/lib/events/parse.ts";
import { mergeArchive } from "../../src/lib/events/merge-archive.ts";
import { readPosts, readStoredPosts } from "./posts.ts";

const signal = new AbortController().signal;
const poster = Buffer.of(0xff, 0xd8, 0xff, 0xd9);
const caption = "Đêm nhạc DJ\nNgày: 10/01/2027";
const postedAt = "2027-01-01T00:00:00Z";
const loadImage = vi.fn(async () => poster);
const open = vi.fn(async (code: string) => ({ code, caption, postedAt, loadImage }));
let root: string;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "thehot-posts-"));
  open.mockClear();
  loadImage.mockClear();
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

async function read(codes: string[], archivePoster: (code: string) => Promise<Buffer | null | undefined> = async () => undefined) {
  return Array.fromAsync(readPosts(root, codes, await readStoredPosts(root), open, archivePoster, signal));
}

it("opens zero existing posts and exactly one new post, then prunes old entries and posters", async () => {
  await read(["aaa111", "bbb222"]);
  open.mockClear();
  expect(await read(["aaa111", "bbb222"])).toMatchObject([{ code: "aaa111", caption, postedAt }, { code: "bbb222", caption, postedAt }]);
  expect(open).not.toHaveBeenCalled();
  await read(["bbb222", "ccc333"]);
  expect(open.mock.calls).toEqual([["ccc333"]]);
  expect([...await readStoredPosts(root)].map(([code]) => code)).toEqual(["bbb222", "ccc333"]);
  await expect(readFile(join(root, "posts", "aaa111.jpg"))).rejects.toMatchObject({ code: "ENOENT" });
});

it("retains the first post and its poster when the second post fails", async () => {
  open.mockImplementationOnce(async (code) => ({ code, caption, postedAt, loadImage }));
  open.mockRejectedValueOnce(new Error("Blocked"));
  await expect(read(["aaa111", "bbb222"])).rejects.toThrow("Blocked");
  expect((await readStoredPosts(root)).get("aaa111")).toEqual({ code: "aaa111", caption, postedAt });
  open.mockClear();
  await read(["aaa111"]);
  expect(open).not.toHaveBeenCalled();
});

it("uses an archive poster on the first run and reopens a post if that poster goes missing", async () => {
  await read(["aaa111"], async () => poster);
  expect(open.mock.calls).toEqual([["aaa111"]]);
  expect(loadImage).not.toHaveBeenCalled();
  open.mockClear();
  await read(["aaa111"], async () => null);
  expect(open.mock.calls).toEqual([["aaa111"]]);
  expect(loadImage).toHaveBeenCalledOnce();
});

it("stops reopening a post whose archive poster cannot be repaired", async () => {
  await read(["aaa111"], async () => null);
  open.mockClear();
  const [post] = await read(["aaa111"], async () => null);
  expect(open).not.toHaveBeenCalled();
  expect(await post.loadImage()).toEqual(poster);
});

it("keeps both posts for the snapshot even when the archive keeps one per day", async () => {
  const codes = ["aaa111", "bbb222"];
  const first = await read(codes);
  const events = first.flatMap((post) => parseEventPost({ ...post, imageFile: "poster.jpg" }) ?? []);
  const changes = mergeArchive(new Map(), events, "2027-01-03", postedAt);
  const archived = changes.get("2027-01")?.events.map((event) => event.id);
  expect(archived).toEqual(["aaa111"]);
  open.mockClear();
  const second = await read(codes, async (code) => archived?.includes(code) ? poster : undefined);
  expect(second.map(({ code, caption, postedAt }) => ({ code, caption, postedAt })))
    .toEqual(first.map(({ code, caption, postedAt }) => ({ code, caption, postedAt })));
  for (const post of second) expect(await post.loadImage()).toEqual(poster);
  expect(open).not.toHaveBeenCalled();
});

it("rejects a cache with an invalid date", async () => {
  await writeFile(join(root, "posts.json"), JSON.stringify([{ code: "aaa111", caption, postedAt: "invalid" }]));
  await expect(read(["aaa111"])).rejects.toThrow();
  expect(open).not.toHaveBeenCalled();
});
