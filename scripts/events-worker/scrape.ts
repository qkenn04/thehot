import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Response } from "playwright-core";
import { postCodePattern } from "../../src/lib/events/schema.ts";

const instagram = "https://www.instagram.com";
const profileUrl = new URL("/thehot.dalat/", instagram);
const profileUsername = profileUrl.pathname.split("/")[1];
const maxPosts = 12;
const pageTimeout = 12_000;

export class InstagramLoginRedirectError extends Error {}

function checkInstagramPage(response: Response | null, pageType: "profile" | "embed") {
  if (response && new URL(response.url()).pathname.startsWith("/accounts/login")) {
    throw new InstagramLoginRedirectError("Instagram redirected to login");
  }

  if (!response?.ok()) throw new Error(`Instagram ${pageType} request failed`);
}

type CaptionedPost = {
  code: string;
  caption: string;
  loadImage: () => Promise<Buffer>;
};

function normalizeCaption(caption: string, username: string | null): string {
  const text = caption.trimStart();
  const [firstLine] = text.split("\n", 1);
  if (username && firstLine.trim().toLowerCase() === username) {
    return text.slice(firstLine.length).trimStart();
  }
  return text;
}

export async function* scrapePosts(signal: AbortSignal): AsyncGenerator<CaptionedPost> {
  const { chromium } = await import("playwright-core");
  const browser = await chromium.launch({ args: ["--no-sandbox"], timeout: pageTimeout });
  const closeBrowser = () => { void browser.close().catch(() => {}); };
  signal.addEventListener("abort", closeBrowser, { once: true });

  try {
    signal.throwIfAborted();
    const page = await browser.newPage();
    page.setDefaultTimeout(pageTimeout);
    const profile = await page.goto(profileUrl.href, { waitUntil: "domcontentloaded" });
    checkInstagramPage(profile, "profile");

    const links = page.locator('a[href*="/p/"]');
    await links.first().waitFor({ state: "attached" });
    const codes = new Set<string>();
    for (const href of await links.evaluateAll((anchors) => anchors.map((a) => a.getAttribute("href")))) {
      const code = href?.match(/\/p\/([^/?#]+)/)?.[1];
      if (code && postCodePattern.test(code)) codes.add(code);
      if (codes.size === maxPosts) break;
    }

    for (const code of codes) {
      signal.throwIfAborted();
      const embed = await page.goto(`${instagram}/p/${code}/embed/captioned/`, { waitUntil: "domcontentloaded" });
      checkInstagramPage(embed, "embed");

      await page.waitForTimeout(2_000);
      const { caption, hasUsernameElement } = await page.locator(".Caption").evaluate((element: HTMLElement) => {
        if (!element.innerText.trim()) throw new Error("Instagram embed caption is empty");
        const username = element.querySelector(".CaptionUsername");
        username?.remove();
        return { caption: element.innerText, hasUsernameElement: username !== null };
      });

      yield {
        code,
        caption: normalizeCaption(caption, hasUsernameElement ? null : profileUsername),
        loadImage: async () => {
          const url = await page.locator("img.EmbeddedMediaImage").evaluate((image) => image instanceof HTMLImageElement ? image.currentSrc || image.src : "");
          if (!url) throw new Error("Instagram embed image is missing");

          const response = await page.request.get(url, { timeout: pageTimeout });
          try {
            if (!response.ok() || !response.headers()["content-type"]?.startsWith("image/jpeg")) {
              throw new Error("Instagram image is unavailable as JPEG");
            }
            return await response.body();
          } finally {
            await response.dispose();
          }
        },
      };
    }
  } finally {
    signal.removeEventListener("abort", closeBrowser);
    await browser.close();
  }
}

export async function* fixturePosts(dir: string, signal: AbortSignal): AsyncGenerator<CaptionedPost> {
  const names = await readdir(dir);
  const codes = names.sort()
    .filter((name) => name.endsWith(".txt"))
    .map((name) => name.slice(0, -4))
    .filter((code) => postCodePattern.test(code))
    .slice(0, maxPosts);

  for (const code of codes) {
    const caption = await readFile(join(dir, `${code}.txt`), { encoding: "utf8", signal });
    yield {
      code,
      caption: normalizeCaption(caption, profileUsername),
      loadImage: () => readFile(join(dir, `${code}.jpg`), { signal }),
    };
  }
}
