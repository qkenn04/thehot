import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "./route";

const image = Uint8Array.of(0xff, 0xd8, 0xff, 0xd9);
let dataDir: string;

beforeEach(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "thehot-event-images-"));
  vi.stubEnv("EVENTS_DATA_DIR", dataDir);
  await mkdir(join(dataDir, "images"));
  await writeFile(join(dataDir, "images", "test-poster.jpg"), image);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(dataDir, { force: true, recursive: true });
});

function getImage(name: string) {
  return GET(new Request("http://localhost/api/event-image"), { params: Promise.resolve({ name }) });
}

it("serves a JPEG with one day of public caching", async () => {
  const response = await getImage("test-poster.jpg");

  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("image/jpeg");
  expect(response.headers.get("cache-control")).toBe("public, max-age=86400");
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(image);
});

it.each(["../test-poster.jpg", "test..poster.jpg", "test-poster.png", "missing-poster.jpg"])(
  "returns 404 for %s",
  async (name) => {
    expect((await getImage(name)).status).toBe(404);
  },
);
