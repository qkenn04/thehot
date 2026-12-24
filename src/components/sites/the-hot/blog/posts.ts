import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { hotImage } from "../../nokto/site";

import index from "@/content/blog/index.json";
import { localizedPath } from "@/seo/alternates";
import { routing, type Locale } from "@/i18n/routing";

const localeSchema = z.enum(routing.locales);
const indexEntrySchema = z.object({
  locale: localeSchema,
  file: z.string().min(1),
  heroPosition: z.string().min(1).optional(),
  cardPosition: z.string().min(1).optional(),
});

export type PostSlug = keyof typeof index;
export const postSlugs = Object.keys(index) as PostSlug[];

export function postLocale(slug: PostSlug): Locale {
  return localeSchema.parse(index[slug].locale);
}

const partySize = z.number().int().positive();
const frontMatterSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  people: z.union([z.tuple([partySize]), z.tuple([partySize, partySize])]).optional(),
  perPerson: z.number().int().positive().optional(),
  published: z.iso.date(),
  updated: z.iso.date(),
}).refine(({ people, perPerson }) => (people === undefined) === (perPerson === undefined));

export function getPost(slug: PostSlug) {
  const raw = readFileSync(join(process.cwd(), "src", "content", "blog", `${slug}.md`), "utf8");
  const [, frontMatter, body] = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]+)$/.exec(raw) ?? [];
  if (!frontMatter || !body?.trim()) throw new Error(`Missing front matter or body in ${slug}.md`);

  const fields = frontMatter.trim().split(/\r?\n/).map((line) => {
    const separator = line.indexOf(":");
    return [line.slice(0, separator), JSON.parse(line.slice(separator + 1))];
  });

  const entry = indexEntrySchema.parse(index[slug]);

  return {
    ...frontMatterSchema.parse(Object.fromEntries(fields)),
    slug,
    locale: entry.locale,
    href: localizedPath(`/blog/${slug}`, entry.locale),
    image: hotImage(entry.file),
    heroPosition: entry.heroPosition ?? "center 24%",
    cardPosition: entry.cardPosition ?? "center 24%",
    body: body.trimStart(),
  };
}

export function getPosts(locale: Locale) {
  return postSlugs
    .filter((slug) => postLocale(slug) === locale)
    .map(getPost)
    .sort((a, b) => b.published.localeCompare(a.published));
}

export type BlogArticle = ReturnType<typeof getPost>;
