import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { GET } from "./route";

it("serves a valid archived poster with JPEG headers and rejects invalid paths", async () => {
  const root = await mkdtemp(join(tmpdir(), "thehot-archive-poster-"));
  vi.stubEnv("EVENTS_DATA_DIR", root);
  try {
    const poster = "post-code-0123456789abcdef.jpg";
    const images = join(root, "archive", "2026", "12", "images");
    await mkdir(images, { recursive: true });
    const jpeg = Uint8Array.of(0xff, 0xd8, 0xff, 0xd9);
    await writeFile(join(images, poster), jpeg);
    const request = new Request("http://localhost/api/event-image");
    const response = await GET(request, { params: Promise.resolve({ name: "2026", month: "12", poster }) });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/jpeg");
    expect(response.headers.get("cache-control")).toBe("public, max-age=86400");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(jpeg);

    for (const params of [
      { name: "..", month: "12", poster },
      { name: "2026", month: "13", poster },
      { name: "2026", month: "12", poster: `../${poster}` },
    ]) {
      expect((await GET(request, { params: Promise.resolve(params) })).status).toBe(404);
    }
  } finally {
    vi.unstubAllEnvs();
    await rm(root, { recursive: true, force: true });
  }
});
