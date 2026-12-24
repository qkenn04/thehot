import { mkdir, readdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Page, Response } from "playwright-core";
import { postCodePattern } from "../../src/lib/events/schema.ts";

import { readPosts, type CaptionedPost, type readStoredPosts } from "./posts.ts";

const instagram = "https://www.instagram.com";
const profileUrl = new URL("/thehot.dalat/", instagram);
const maxPosts = 12;
const pageTimeout = 15_000;

export class InstagramReadError extends Error {}

async function openChrome(headless: boolean) {
  const profile = process.env.EVENTS_CHROME_PROFILE?.trim() || join(homedir(), ".local/share/thehot-events/chrome-profile");
  await mkdir(profile, { recursive: true, mode: 0o700 });
  const { chromium } = await import("playwright-core");
  return chromium.launchPersistentContext(profile, {
    channel: "chrome",
    headless,
    locale: "en-US",
    viewport: { width: 1280, height: 1000 },
    ignoreDefaultArgs: ["--password-store=basic", "--use-mock-keychain"],
    args: ["--password-store=gnome-libsecret"],
    timeout: pageTimeout,
  });
}

export async function login() {
  const browser = await openChrome(false);
  try {
    await (browser.pages()[0] ?? await browser.newPage()).goto(`${instagram}/accounts/login/`);
    await browser.waitForEvent("close", { timeout: 0 });
  } finally {
    await browser.close();
  }
}

async function checkAccess(page: Page) {
  const pathname = new URL(page.url()).pathname;
  const login = /^\/(?:accounts\/login|challenge|checkpoint)(?:\/|$)/.test(pathname);
  const loginControl = page.getByRole("link", { name: /^(?:log in|đăng nhập)$/i })
    .or(page.getByRole("button", { name: /^(?:log in|đăng nhập)$/i }));
  if (login || await loginControl.first().isVisible()) {
    throw new InstagramReadError("Instagram yêu cầu đăng nhập hoặc xác minh");
  }
  if (await page.getByText(/^(?:age-restricted content|nội dung (?:bị )?giới hạn độ tuổi)/i).first().isVisible()) {
    throw new InstagramReadError("Instagram báo bài bị giới hạn tuổi");
  }
}

export async function openPage(page: Page, url: string) {
  const pathname = new URL(url).pathname;
  const httpError = (status: number) => new InstagramReadError(`Instagram trả HTTP ${status} khi mở ${pathname}`);
  let failedStatus: number | undefined;
  const observe = (response: Response) => {
    const request = response.request();
    if (response.status() >= 400 && request.isNavigationRequest() && request.frame() === page.mainFrame()) {
      failedStatus = response.status();
    }
  };
  page.on("response", observe);
  let response: Response | null;
  try {
    response = await page.goto(url, { waitUntil: "domcontentloaded" });
  } catch (error) {
    if (failedStatus !== undefined) throw httpError(failedStatus);
    throw error;
  } finally {
    page.off("response", observe);
  }
  if (response && response.status() >= 400) throw httpError(response.status());
  await checkAccess(page);
  if (!response?.ok() || new URL(page.url()).pathname !== pathname) {
    throw new InstagramReadError("Instagram không mở được trang yêu cầu");
  }
}

async function readPost(page: Page, code: string) {
  await openPage(page, `${instagram}/p/${code}/`);
  const clock = page.locator("time[datetime]").first();
  try {
    await clock.waitFor({ state: "attached" });
  } catch {
    await checkAccess(page);
    throw new InstagramReadError(`Không tìm thấy thời điểm đăng bài ${code}`);
  }
  await checkAccess(page);

  return clock.evaluate((time, { code, profileName }) => {
    const og = (property: string) => document.querySelector<HTMLMetaElement>(`meta[property="og:${property}"]`)?.content;
    const summary = og("description")?.match(/\bon [^:\n]+:\s*["“]([\s\S]*)["”]\.?$/u)?.[1]?.trim();
    const prefix = summary?.replace(/\s+/g, " ").slice(0, 45);
    const main = time.closest("main, [role=main]") ?? document.body;
    const spans = [...main.querySelectorAll<HTMLElement>("h1, span")];
    const caption = (prefix && spans.find((span) =>
      !span.querySelector("span") && span.innerText?.trim().replace(/\s+/g, " ").startsWith(prefix),
    )?.innerText.trim()) || summary || spans.find((span) =>
      !span.querySelector("span") && span.innerText?.includes("\n") && span.innerText.trim() !== profileName,
    )?.innerText.trim() || "";

    const postPath = `/p/${code}/`;
    const ogUrl = og("url");
    const metaImage = ogUrl && new URL(ogUrl, location.href).pathname === postPath ? og("image") : undefined;
    let poster = metaImage;
    for (let scope = time.parentElement; !poster && scope && main.contains(scope); scope = scope.parentElement) {
      poster = [...scope.querySelectorAll("img")].find((img) => {
        const href = img.closest("a[href]")?.getAttribute("href");
        return img.width >= 250 && img.height >= 250 && (!href || href === postPath);
      })?.src;
    }
    return { caption, postedAt: time.getAttribute("datetime") ?? "", poster };
  }, { code, profileName: profileUrl.pathname.split("/")[1] });
}

export function profilePostCode(href: string | null): string | undefined {
  const url = href && URL.parse(href, profileUrl);
  if (!url || url.origin !== instagram) return undefined;

  const path = url.pathname;
  const postPath = path.startsWith(profileUrl.pathname) ? path.slice(profileUrl.pathname.length - 1) : path;
  const code = postPath.match(/^\/p\/([^/]+)\/?$/)?.[1];
  return code && postCodePattern.test(code) ? code : undefined;
}

export async function* scrapePosts(
  signal: AbortSignal,
  root: string,
  stored: Awaited<ReturnType<typeof readStoredPosts>>,
  archivePoster: (code: string) => Promise<Buffer | null | undefined>,
  onOpen: () => void,
): AsyncGenerator<CaptionedPost> {
  const browser = await openChrome(true);
  const closeBrowser = () => { void browser.close().catch(() => {}); };
  signal.addEventListener("abort", closeBrowser, { once: true });

  try {
    signal.throwIfAborted();
    const page = browser.pages()[0] ?? await browser.newPage();
    page.setDefaultTimeout(pageTimeout);
    await openPage(page, profileUrl.href);
    const links = page.locator('a[href*="/p/"]');
    try {
      await links.first().waitFor({ state: "attached" });
    } catch {
      await checkAccess(page);
      throw new InstagramReadError("Không tìm thấy bài ảnh trên trang Instagram của quán");
    }
    await checkAccess(page);

    const codes = new Set<string>();
    for (const href of await links.evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href")))) {
      const code = profilePostCode(href);
      if (code) codes.add(code);
      if (codes.size === maxPosts) break;
    }

    if (!codes.size) throw new InstagramReadError("Không tìm thấy liên kết đến bài ảnh của quán");

    yield* readPosts(root, codes, stored, async (code) => {
      onOpen();
      const { caption, postedAt, poster } = await readPost(page, code);
      if (!Number.isFinite(Date.parse(postedAt))) {
        throw new InstagramReadError(`Không đọc được ngày đăng bài ${code}`);
      }

      return {
        code,
        caption,
        postedAt: new Date(postedAt).toISOString(),
        loadImage: async () => {
          if (!poster || !/^https:\/\/[^/]+\.(?:cdninstagram\.com|fbcdn\.net)\//i.test(poster)) {
            throw new InstagramReadError(`Không tìm được poster bài ${code}`);
          }
          const response = await fetch(poster, { redirect: "error", signal });
          if (!response.ok || !response.headers.get("content-type")?.startsWith("image/jpeg")) {
            throw new InstagramReadError(`Không tải được JPEG của bài ${code}`);
          }
          return Buffer.from(await response.arrayBuffer());
        },
      };
    }, archivePoster, signal);
  } finally {
    signal.removeEventListener("abort", closeBrowser);
    await browser.close();
  }
}

export async function* fixturePosts(dir: string, signal: AbortSignal): AsyncGenerator<CaptionedPost> {
  const dates: Record<string, string> = JSON.parse(await readFile(join(dir, "posted-at.json"), { encoding: "utf8", signal }));
  const names = await readdir(dir);
  const codes = names.sort()
    .filter((name) => name.endsWith(".txt"))
    .map((name) => name.slice(0, -4))
    .filter((code) => postCodePattern.test(code))
    .slice(0, maxPosts);

  for (const code of codes) {
    if (!Number.isFinite(Date.parse(dates[code]))) throw new Error(`Missing fixture timestamp: ${code}`);
    yield {
      code,
      caption: await readFile(join(dir, `${code}.txt`), { encoding: "utf8", signal }),
      postedAt: dates[code],
      loadImage: () => readFile(join(dir, `${code}.jpg`), { signal }),
    };
  }
}
