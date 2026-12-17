import { describe, expect, it } from "vitest";
import { menuGroups } from "../../nokto/menu/data";
import { getPost, postSlugs } from "./posts";

const categories = menuGroups.flatMap((group) => group.categories);
const items = new Map(categories.flatMap((category) => category.items).map((item) => [item.name, item]));
const combos = categories.find((category) => category.name === "Combo")?.items ?? [];

const money = (value: string) => {
  expect(value).toMatch(/^\d{1,3}(\.\d{3})* ₫$/);
  return Number(value.replaceAll(".", "").replace(" ₫", ""));
};

function readTables(markdown: string) {
  return [...markdown.matchAll(/^(?:\|.*\|\r?\n?)+/gm)].map(([table]) =>
    table.trim().split("\n").map((line) => line.trim().slice(1, -1).split("|").map((cell) => cell.trim())),
  );
}

describe("Blog menu prices", () => {
  it.each([
    ["dinner-with-friends-dalat", 1174000, [4], 1],
    ["dalat-beer-guide", 927000, [4], 1],
    ["dalat-group-dining-combos", 1832000, [4, 6], 2],
  ] as const)("%s matches menu prices and its per-person amount", (slug, expectedTotal, people, tableCount) => {
    expect(postSlugs).toContain(slug);
    const post = getPost(slug);
    const tables = readTables(post.body);
    expect(post.people).toEqual(people);
    expect(tables).toHaveLength(tableCount);

    const totals = tables.map(([headings, , ...rows]) => {
      if (headings[0] === "Combo") {
        expect(rows.map(([name]) => name)).toEqual(combos.map(({ name }) => name));
        return Math.min(...rows.map(([name, people, dishes, beer, price]) => {
          const item = items.get(name);
          expect(money(price), name).toBe(item?.price);
          const description = `Combo ${people}: ${dishes} và ${beer}.`.toLocaleLowerCase("vi");
          expect(description, name).toBe(item?.description?.toLocaleLowerCase("vi").replaceAll("bò xào luklak", "bò lúc lắc"));
          return money(price);
        }));
      }

      expect(headings).toEqual(["Món", "Số lượng", "Đơn giá", "Thành tiền"]);
      const totalRow = rows.pop();
      const total = rows.reduce((sum, [dish, count, price, subtotal]) => {
        const quantity = Number(count);
        expect(quantity, dish).toBeGreaterThan(0);
        expect(Number.isInteger(quantity), dish).toBe(true);
        expect(money(price), dish).toBe(items.get(dish)?.price);
        expect(money(subtotal), dish).toBe(quantity * money(price));
        return sum + money(subtotal);
      }, 0);
      expect(totalRow?.[0]).toBe("Tổng cộng");
      expect(money(totalRow?.[3] ?? "")).toBe(total);
      expect(total).toBe(expectedTotal);
      return total;
    });
    expect(post.perPerson).toBe(totals[0] / post.people[0]);
  });
});
