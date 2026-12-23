import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";

let root: string;

function write(path: string, content = "") {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

function check() {
  return spawnSync("python3", [resolve("scripts/check-links.py"), root], { encoding: "utf8" });
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "check-links-"));
  write("seo/sitemap-pages.json", JSON.stringify({ pages: [{ path: "/" }, { path: "/menu/list" }] }));
  write("public/images/night.jpg");
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

it("accepts site routes and public files in blog posts", () => {
  write("src/content/blog/post.md", "[Trang chủ](/) [Combo](/menu/list#combo) ![Quán](/images/night.jpg)");
  expect(check()).toMatchObject({ status: 0 });
});

it("reports a blog link to a page that does not exist", () => {
  write("src/content/blog/post.md", "[Menu](/menu/lits)");
  const result = check();
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("src/content/blog/post.md:1: không có trang /menu/lits");
});

it("still checks repository paths in documentation", () => {
  write("docs/guide.md", "[Menu](/menu/list)");
  expect(check().status).toBe(1);
});
