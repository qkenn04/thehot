import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { archiveMonthPattern, archiveSlugPattern, archiveYearPattern, parseArchiveMonth, type ArchiveMonthFile } from "./schema.ts";

export function isMissingFile(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export function archiveMonthDir(root: string, slug: string): string {
  return join(root, "archive", slug.slice(0, 4), slug.slice(5));
}

async function directories(path: string, pattern: RegExp): Promise<string[]> {
  try {
    return (await readdir(path, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory() && pattern.test(entry.name))
      .map((entry) => entry.name);
  } catch (error) {
    if (isMissingFile(error)) return [];
    throw error;
  }
}

export async function listArchiveMonths(root: string | undefined): Promise<string[]> {
  if (!root) return [];
  const years = await directories(join(root, "archive"), archiveYearPattern);
  const months = await Promise.all(years.map(async (year) =>
    (await directories(join(root, "archive", year), archiveMonthPattern)).map((month) => `${year}-${month}`),
  ));
  return months.flat().sort().reverse();
}

export async function readArchiveMonth(root: string | undefined, slug: string) {
  if (!root || !archiveSlugPattern.test(slug)) return undefined;
  try {
    const input: unknown = JSON.parse(await readFile(join(archiveMonthDir(root, slug), "events.json"), "utf8"));
    return parseArchiveMonth(input, slug);
  } catch (error) {
    if (isMissingFile(error)) return undefined;
    throw error;
  }
}

export async function readArchive(root: string | undefined) {
  const months = new Map<string, ArchiveMonthFile>();
  const ids = new Set<string>();
  const slugs = await listArchiveMonths(root);
  const files = await Promise.all(slugs.map((slug) => readArchiveMonth(root, slug)));
  for (const [index, file] of files.entries()) {
    if (!file) continue;
    for (const event of file.events) {
      if (ids.has(event.id)) throw new Error("Duplicate archive event id");
      ids.add(event.id);
    }
    months.set(slugs[index], file);
  }
  return months;
}
