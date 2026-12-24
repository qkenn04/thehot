import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseEventPost } from "../../src/lib/events/parse.ts";
import { fixturePosts, profilePostCode } from "./scrape.ts";

it("recognizes event dates in the original Instagram captions", async () => {
  const dir = fileURLToPath(new URL("./fixtures/", import.meta.url));
  const results: Record<string, string | null> = {};
  for await (const post of fixturePosts(dir, new AbortController().signal)) {
    const event = parseEventPost({ ...post, imageFile: `${post.code.toLowerCase()}.jpg` });
    results[post.code] = event?.startsAt ?? null;
    if (event) expect(event.dateOnly).toBe(true);
  }

  expect(results).toEqual({
    Df_jeo5BRul: null,
    DghSXZAJPzU: "2026-12-05T00:00:00+07:00",
    DgmzpZoTEGS: null,
    Dgt2Xl2BhmM: null,
    DgzDgtzzgnn: "2026-12-12T00:00:00+07:00",
    DhFfnZsTRll: "2026-12-19T00:00:00+07:00",
  });
});


it("reads photo links with or without the profile path and ignores unrelated links", () => {
  expect(profilePostCode("/thehot.dalat/p/DhFfnZsTRll/?img_index=1")).toBe("DhFfnZsTRll");
  expect(profilePostCode("/p/DhFfnZsTRll/")).toBe("DhFfnZsTRll");
  expect(profilePostCode("/thehot.dalat/reel/DhFfnZsTRll/")).toBeUndefined();
  expect(profilePostCode("/another-profile/p/DhFfnZsTRll/")).toBeUndefined();
  expect(profilePostCode("https://example.invalid/p/DhFfnZsTRll/")).toBeUndefined();
});

it("reports the main-frame HTTP response when goto rejects and removes the listener", async () => {
  const { InstagramReadError, openPage } = await import("./scrape.ts");
  const { EventEmitter } = await import("node:events");
  const page = new EventEmitter();
  const mainFrame = {};
  const url = "https://www.instagram.com/p/ABC/";
  const response = (frame: object, status: number, navigation: boolean) => ({
    status: () => status,
    url: () => url,
    request: () => ({ frame: () => frame, isNavigationRequest: () => navigation }),
  });
  const stub = Object.assign(page, {
    mainFrame: () => mainFrame,
    goto: async () => {
      page.emit("response", response(mainFrame, 429, true));
      page.emit("response", response({}, 403, true));
      page.emit("response", response(mainFrame, 500, false));
      throw new Error("net::ERR_HTTP_RESPONSE_CODE_FAILURE");
    },
  });
  const error = await openPage(stub as unknown as import("playwright-core").Page, url).catch((error: unknown) => error);
  expect(error).toBeInstanceOf(InstagramReadError);
  expect(error).toHaveProperty("message", "Instagram trả HTTP 429 khi mở /p/ABC/");
  expect(page.listenerCount("response")).toBe(0);
});
