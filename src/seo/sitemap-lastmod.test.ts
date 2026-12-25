import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "vitest";

const root = resolve(import.meta.dirname, "../..");

test("lastmod follows the changed route, locale and first-parent merge", () => {
  const repo = mkdtempSync(join(tmpdir(), "sitemap-history-"));
  const git = (args: string[], date?: string) => execFileSync("git", args, {
    cwd: repo,
    env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
    stdio: "pipe",
  });
  const write = (file: string, value: unknown) => writeFileSync(join(repo, file), JSON.stringify(value));
  const dates = Array.from({ length: 8 }, (_, day) => `2026-01-0${day + 1}T00:00:00Z`);
  const commit = (day: number) => {
    git(["add", "."]);
    git(["commit", "-m", `day ${day}`], dates[day]);
  };
  const lastmod = () => {
    execFileSync("bash", [join(repo, "ci/sitemap-lastmod.sh")], { stdio: "pipe" });
    return JSON.parse(readFileSync(join(repo, "src/generated/sitemap-lastmod.json"), "utf8"));
  };
  try {
    for (const directory of ["ci", "seo", "messages"]) mkdirSync(join(repo, directory));
    copyFileSync(join(root, "ci/sitemap-lastmod.sh"), join(repo, "ci/sitemap-lastmod.sh"));
    writeFileSync(join(repo, ".gitignore"), "src/generated/\n");
    git(["init", "-b", "main"]);
    git(["config", "user.name", "Sitemap Test"]);
    git(["config", "user.email", "sitemap@example.test"]);
    git(["config", "commit.gpgsign", "false"]);
    write("seo/sitemap-pages.json", {
      sharedMessages: { vi: ["nav"], en: ["nav"] },
      pages: [
        { path: "/", sources: ["home.ts"], messages: { vi: ["home"] } },
        { path: "/events", sources: ["events.ts"], messages: { vi: ["home.events"] } },
        { path: "/faq", sources: ["faq.ts"], messages: { vi: ["faq"] } },
        { path: "/en", sources: ["home.ts"], messages: { en: ["home"] } },
        { path: "/en/faq", sources: ["faq.ts"], messages: { en: ["faq"] } },
      ],
    });
    for (const file of ["home.ts", "faq.ts", "events.ts"]) write(file, "baseline");
    const messages = { home: { title: "start", events: "event" }, faq: { title: "faq" }, nav: { title: "nav" } };
    write("messages/vi.json", messages);
    write("messages/en.json", messages);
    commit(0);
    write("messages/vi.json", { ...messages, home: { ...messages.home, title: "new vi" } });
    commit(1);
    expect(lastmod()).toEqual({ "/": dates[1], "/events": dates[0], "/faq": dates[0], "/en": dates[0], "/en/faq": dates[0] });
    write("messages/en.json", { ...messages, home: { ...messages.home, title: "new en" } });
    commit(2);
    expect(lastmod()).toMatchObject({ "/": dates[1], "/en": dates[2], "/en/faq": dates[0] });
    git(["switch", "-c", "feature"]);
    const vietnamese = { ...messages, home: { title: "new vi", events: "new event" } };
    write("messages/vi.json", vietnamese);
    commit(3);
    git(["switch", "main"]);
    git(["merge", "--no-ff", "-m", "merge feature", "feature"], dates[4]);
    expect(lastmod()).toEqual({ "/": dates[4], "/events": dates[4], "/faq": dates[0], "/en": dates[2], "/en/faq": dates[0] });
    write("messages/vi.json", { ...vietnamese, nav: { title: "new nav" } });
    write("messages/en.json", { ...messages, nav: { title: "new nav" }, home: { title: "new en", events: "event" } });
    commit(5);
    expect(Object.values(lastmod())).toEqual(Array(5).fill(dates[5]));
    write("faq.ts", "updated");
    commit(6);
    expect(lastmod()).toMatchObject({ "/": dates[5], "/faq": dates[6], "/en/faq": dates[6] });
    const reordered = { nav: { title: "new nav" }, faq: messages.faq, home: vietnamese.home };
    writeFileSync(join(repo, "messages/vi.json"), JSON.stringify(reordered, null, 2));
    commit(7);
    expect(lastmod()).toMatchObject({ "/": dates[5], "/events": dates[5], "/faq": dates[6] });
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("sitemap check rejects undeclared messages reached through an aliased component import", () => {
  const repo = mkdtempSync(join(tmpdir(), "sitemap-check-"));
  const write = (file: string, contents: string) => writeFileSync(join(repo, file), contents);
  const check = () => spawnSync(process.execPath, [join(repo, "seo/check-sitemap-pages.mjs")], { encoding: "utf8" });
  try {
    for (const directory of ["seo", "src/app/[locale]", "src/content/blog", "messages"]) {
      mkdirSync(join(repo, directory), { recursive: true });
    }
    symlinkSync(join(root, "node_modules"), join(repo, "node_modules"), "dir");
    for (const file of ["seo/check-sitemap-pages.mjs", "tsconfig.json"]) copyFileSync(join(root, file), join(repo, file));
    write("src/content/blog/index.json", "{}");
    write("src/app/[locale]/page.tsx", 'export { View as default } from "@/View";');
    write("src/app/[locale]/layout.tsx", 'import {getTranslations} from "next-intl/server"; export default async function Layout() { return (await getTranslations({namespace: "nav"}))("label"); }');
    write("src/View.tsx", 'import {useTranslations as translate} from "next-intl"; export function View() { return translate("home")("title"); }');
    for (const locale of ["vi", "en"]) write(`messages/${locale}.json`, '{"home":{"title":"hello"},"nav":{"label":"menu"}}');
    const config: {
      sharedMessages: Partial<Record<"vi" | "en", string[]>>;
      pages: { path: string; sources: string[]; messages: Partial<Record<"vi" | "en", string[]>> }[];
    } = {
      sharedMessages: { vi: ["nav"], en: ["nav"] },
      pages: [
        { path: "/", sources: ["src/app/[locale]/page.tsx"], messages: { vi: ["home"] } },
        { path: "/en", sources: ["src/app/[locale]/page.tsx"], messages: { en: ["home"] } },
      ],
    };
    write("seo/sitemap-pages.json", JSON.stringify(config));
    expect(check().status).toBe(0);
    config.pages[0].messages = {};
    write("seo/sitemap-pages.json", JSON.stringify(config));
    const missing = check();
    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain("missing message key vi:home");
    config.pages[0].messages = { vi: ["home"] };
    write("seo/sitemap-pages.json", JSON.stringify(config));
    write("src/View.tsx", 'import {useTranslations} from "next-intl"; export function View(namespace: string) { return useTranslations(namespace)("title"); }');
    const dynamic = check();
    expect(dynamic.status).toBe(1);
    expect(dynamic.stderr).toContain("translation namespace must be a string literal");

    write("src/View.tsx", 'import { home } from "../messages/en.json"; export function View() { return home.title; }');
    const crossLocale = check();
    expect(crossLocale.status).toBe(1);
    expect(crossLocale.stderr).toContain("missing message key en:home.title");
    config.pages[0].messages = { vi: ["home"], en: ["home"] };
    write("seo/sitemap-pages.json", JSON.stringify(config));
    expect(check().status).toBe(0);
    write("messages/en.json", '{"home":{"title":"hello"},"nav":{"label":"menu"},"orphan":{"title":"unused"}}');
    const orphan = check();
    expect(orphan.status).toBe(1);
    expect(orphan.stderr).toContain('No page or sharedMessages declares namespace "orphan"');
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});
