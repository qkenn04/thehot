import { describe, expect, it } from "vitest";
import { menuGroups } from "./data";
import { searchMenu } from "./menuSearch";

function results(query: string, locale: "vi" | "en" = "vi") {
  return searchMenu(menuGroups, { query, locale });
}

describe("menu search", () => {
  it.each(["ech", "ẾCH"])("finds four frog dishes across both menu groups for %s", (query) => {
    expect(results(query).map(({ groupId, items }) => [groupId, items.map(({ name }) => name)])).toEqual([
      ["an_choi", ["Da ếch rang muối"]],
      ["premium", ["Ếch xào sả ớt", "Ếch rang lá chanh", "Lẩu ếch măng cay"]],
    ]);
  });

  it("matches each query word as a prefix and searches both names in English", () => {
    for (const [query, locale] of [[" dau   hu ", "vi"], ["dau hu", "en"]] as const) {
      expect(results(query, locale).flatMap(({ items }) => items.map(({ name }) => name))).toEqual(["Đậu hũ lướt ván"]);
    }
    expect(results("TOF", "en")[0]?.items[0]?.name).toBe("Đậu hũ lướt ván");
    expect(results("tofu")).toEqual([]);
    expect(results("ướt")).toEqual([]);
    expect(results("xyzabc")).toEqual([]);
  });

  it("puts exact words before normalized words and other prefixes", () => {
    for (const { items } of results("ga")) {
      const names = items.map(({ name }) => name);
      const chicken = names.findIndex(name => name.toLowerCase().split(/[^\p{L}]+/u).includes("gà"));
      expect(chicken).toBeGreaterThanOrEqual(0);
      if (names.includes("Gân bò xào sa tế")) expect(chicken).toBeLessThan(names.indexOf("Gân bò xào sa tế"));
    }
    const names = results("bò").flatMap(({ items }) => items.map(({ name }) => name));
    expect(names.indexOf("Gỏi bò Thái Lan")).toBeLessThan(names.indexOf("Bắp sốt bơ cay"));
    expect(results("bò")[0]?.items[0]?.name).toBe("Gỏi bò Thái Lan");
  });

  it.each([["spicy", 13], ["filling", 16]] as const)("returns the %s tag only and combines it with text", (tag, count) => {
    const matches = searchMenu(menuGroups, { query: "", tag, locale: "vi" }).flatMap(({items}) => items);
    expect(matches).toHaveLength(count);
    expect(matches.every(item => item.tags?.includes(tag))).toBe(true);
    const frogs = searchMenu(menuGroups, { query: "ech", tag, locale: "vi" }).flatMap(({items}) => items.map(({name}) => name));
    expect(frogs).toEqual(tag === "spicy" ? ["Ếch xào sả ớt", "Lẩu ếch măng cay"] : ["Lẩu ếch măng cay"]);
  });
});
