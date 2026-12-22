import { readFileSync } from "node:fs";
import { join } from "node:path";

const datesFile = "src/generated/sitemap-lastmod.json";

/** Per-page dates of the last commit touching the page, written by ci/sitemap-lastmod.sh (Jenkins runs it before the build). */
export function lastModifiedByPath(): Record<string, string> {
  let dates: unknown;
  try {
    dates = JSON.parse(readFileSync(join(process.cwd(), datesFile), "utf8"));
  } catch {
    // Not generated (local build without the script): leave <lastmod> out rather than invent a date.
    console.warn(`sitemap: cannot read ${datesFile}, <lastmod> omitted (run bash ci/sitemap-lastmod.sh).`);
    return {};
  }
  const entries = typeof dates === "object" && dates !== null && !Array.isArray(dates) ? Object.entries(dates) : [];
  const valid = entries.filter((entry): entry is [string, string] => typeof entry[1] === "string");
  if (entries.length === 0 || valid.length < entries.length) {
    // The script always writes { "<path>": "<ISO date>", ... }; anything else is a bug there, not a reason to fail the build.
    console.warn(`sitemap: ${datesFile} is not an object of date strings, <lastmod> omitted where missing (run bash ci/sitemap-lastmod.sh).`);
  }
  return Object.fromEntries(valid);
}
