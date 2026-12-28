import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { expect, it } from "vitest";

const SIZE_PROPERTY = /^(?:font-size|height|min-height|padding(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|gap|row-gap|column-gap|--[\w-]+)$/;
const SCREEN_UNIT = /(?<=[\d.])(?:vw|svw|dvw|vmax|cqw|cqi)\b/;
const CAP_UNIT = /[\d.](?:px|rem)\b/;

function closingParen(value: string, open: number) {
  let depth = 0;
  for (let index = open; index < value.length; index += 1) {
    if (value[index] === "(") depth += 1;
    else if (value[index] === ")" && --depth === 0) return index;
  }
  return value.length - 1;
}

function withoutCapped(value: string): string {
  for (const match of value.matchAll(/(?<![\w-])(?:min|clamp)\(/g)) {
    const end = closingParen(value, match.index + match[0].length - 1);
    if (CAP_UNIT.test(value.slice(match.index, end))) {
      return value.slice(0, match.index) + withoutCapped(value.slice(end + 1));
    }
  }
  return value;
}

function findUncapped(css: string) {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, comment => comment.replace(/[^\n]/g, " "));
  return [...code.matchAll(/(?<=[{;]\s*)([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)]
    .filter(([, property, value]) => SIZE_PROPERTY.test(property) && SCREEN_UNIT.test(withoutCapped(value)))
    .map(match => ({ line: code.slice(0, match.index).split("\n").length, declaration: `${match[1]}: ${match[2].trim()}` }));
}

it("reports screen-relative sizes without a px or rem cap", () => {
  const css = [
    "a {",
    "  font-size: 2.81cqw;",
    "  --s: calc(3.65 * var(--u));",
    "  --u: min(100cqi / 712, 1.3px);",
    "  height: clamp(2rem, calc(1rem + min(4vw, 3vh)), 5rem);",
    "  margin-top: min(4vw, 3vh);",
    "  padding: max(1rem, 4dvw);",
    "  width: 50vw;",
    "}",
  ].join("\n");
  expect(findUncapped(css).map(found => found.line)).toEqual([2, 6, 7]);
});

it("keeps every screen-relative size in the stylesheets capped", () => {
  const source = join(process.cwd(), "src");
  const uncapped = readdirSync(source, { recursive: true, encoding: "utf8" })
    .filter(file => file.endsWith(".css"))
    .toSorted()
    .flatMap(file => findUncapped(readFileSync(join(source, file), "utf8"))
      .map(({ line, declaration }) => `${relative(process.cwd(), join(source, file))}:${line} ${declaration}`));
  expect(uncapped).toEqual([]);
});
