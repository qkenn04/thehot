import { spawnSync } from "node:child_process";
import { closeSync, mkdtempSync, openSync, mkdirSync, readFileSync, unlinkSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

let root: string;
let fixtures: string;
let snapshot: string;
let archive: string;
let review: string;
let dates: Record<string, string>;
const poster = Buffer.of(0xff, 0xd8, 0xff, 0xd9);
const caption = "Đêm nhạc DJ\nNgày: 10/01/2027\nCaption cũ";

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "thehot-worker-test-"));
  fixtures = join(root, "fixtures");
  snapshot = join(root, "events.json");
  archive = join(root, "archive", "2027", "01", "events.json");
  review = join(root, "review.json");
  dates = {};
  mkdirSync(fixtures);
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

function addPost(code: string, text: string, postedAt: string, image = poster) {
  dates[code] = postedAt;
  writeFileSync(join(fixtures, `${code}.txt`), text);
  writeFileSync(join(fixtures, `${code}.jpg`), image);
  writeFileSync(join(fixtures, "posted-at.json"), JSON.stringify(dates));
}

function run(now = "2027-01-03T00:00:00Z") {
  const log = join(root, "stderr.log");
  const stderr = openSync(log, "w");
  try {
    const result = spawnSync(process.execPath, ["scripts/events-worker/run.ts"], {
      stdio: ["ignore", "ignore", stderr],
      env: {
        ...process.env,
        PATH: "",
        EVENTS_DATA_DIR: root,
        EVENTS_STAGING_DIR: root,
        EVENTS_FIXTURE_DIR: fixtures,
        EVENTS_FIXTURE_NOW: now,
      },
    });
    return { status: result.status, stderr: readFileSync(log, "utf8") };
  } finally {
    closeSync(stderr);
  }
}

function storedPoster() {
  const { events } = JSON.parse(readFileSync(archive, "utf8"));
  return join(archive, "..", "images", events[0].imageFile);
}

it("repairs a missing archive poster with identical bytes without rewriting JSON", () => {
  addPost("aaa111", caption, "2027-01-01T00:00:00Z");
  expect(run().status).toBe(0);
  const path = storedPoster();
  const original = readFileSync(archive);
  unlinkSync(path);
  expect(run("2027-01-11T00:00:00Z").status).toBe(0);
  expect(readFileSync(path)).toEqual(poster);
  expect(readFileSync(archive)).toEqual(original);
});

it("warns for a missing past poster when the new bytes do not match its hash", () => {
  addPost("aaa111", caption, "2027-01-01T00:00:00Z");
  expect(run().status).toBe(0);
  const original = readFileSync(archive);
  unlinkSync(storedPoster());
  addPost("aaa111", caption, "2027-01-01T00:00:00Z", Buffer.of(0xff, 0xd8, 0xff, 0x0a, 0xd9));
  const result = run("2027-01-11T00:00:00Z");
  expect(result.status).toBe(0);
  expect(result.stderr).toMatch(/poster.*aaa111/i);
  expect(readFileSync(archive)).toEqual(original);
});

it("rejects a malformed review before publishing any changes", () => {
  addPost("aaa111", caption, "2027-01-01T00:00:00Z");
  expect(run().status).toBe(0);
  const archiveBefore = readFileSync(archive);
  const snapshotBefore = readFileSync(snapshot);
  writeFileSync(review, "{");
  addPost("aaa111", caption.replace("cũ", "mới"), "2027-01-01T00:00:00Z");
  const result = run("2027-01-04T00:00:00Z");
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("validating review");
  expect(readFileSync(archive)).toEqual(archiveBefore);
  expect(readFileSync(snapshot)).toEqual(snapshotBefore);
});

it("puts the newer post first in both outputs even when the older post is read first", () => {
  addPost("aaa111", caption, "2027-01-01T00:00:00Z");
  addPost("bbb222", caption, "2027-01-02T00:00:00Z");
  expect(run().status).toBe(0);
  expect(JSON.parse(readFileSync(snapshot, "utf8")).events[0].id).toBe("bbb222");
  expect(JSON.parse(readFileSync(archive, "utf8")).events[0].id).toBe("bbb222");
});

it("stores the normalized first line for posts that need review", () => {
  addPost("aaa111", "𝐃𝐉 tối nay\nĐiểm 9.12", "2027-01-01T00:00:00Z");
  expect(run().status).toBe(0);
  expect(JSON.parse(readFileSync(review, "utf8"))[0].firstLine).toBe("DJ tối nay");
});

it("rejects malformed posts before opening Chrome or changing the archive and snapshot", async () => {
  addPost("aaa111", caption, "2027-01-01T00:00:00Z");
  expect(run().status).toBe(0);
  const archiveBefore = readFileSync(archive);
  const snapshotBefore = readFileSync(snapshot);
  writeFileSync(join(root, "posts.json"), "{");
  vi.stubEnv("EVENTS_DATA_DIR", root);
  vi.stubEnv("EVENTS_STAGING_DIR", root);
  vi.stubEnv("EVENTS_FIXTURE_DIR", "");
  const scrape = await import("./scrape.ts");
  const scrapePosts = vi.spyOn(scrape, "scrapePosts").mockImplementation(() => {
    throw new Error("Unexpected Chrome launch");
  });
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const exitCode = process.exitCode;
  try {
    await import("./run.ts");
    expect(process.exitCode).toBe(1);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("failed while validating posts: "));
    expect(scrapePosts).not.toHaveBeenCalled();
    expect(readFileSync(archive)).toEqual(archiveBefore);
    expect(readFileSync(snapshot)).toEqual(snapshotBefore);
  } finally {
    process.exitCode = exitCode;
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  }
});
