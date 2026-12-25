import { describe, expect, it } from "vitest";
import { menuGroups } from "../../nokto/menu/data";
import { site } from "../../nokto/site";
import { getPost, getPosts, postSlugs } from "./posts";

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
    ["late-night-dining-dalat", 1115000, [4], 1],
    ["chill-beer-garden-dalat", 924000, [3], 1],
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
          expect(description, name).toBe(item?.description?.toLocaleLowerCase("vi"));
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
    expect(post.perPerson).toBe(totals[0] / people[0]);
  });
});

it("lists the newest posts first per locale and keeps declaration order for ties", () => {
  expect(getPosts("en").map(({ href }) => href)).toEqual([
    "/en/blog/da-lat-evening-table-guide",
    "/en/blog/da-lat-beer-garden-guide",
    "/en/blog/da-lat-group-dinner-nhau",
  ]);
  expect(getPosts("vi").map(({ href }) => href)).toEqual([
    "/blog/chill-beer-garden-dalat",
    "/blog/late-night-dining-dalat",
    "/blog/dalat-evening-seating-guide",
    "/blog/dinner-with-friends-dalat",
    "/blog/dalat-beer-guide",
    "/blog/dalat-group-dining-combos",
  ]);
});

it("checks English price tables against the current menu", () => {
  const beer = getPost("da-lat-beer-garden-guide");
  const dinner = getPost("da-lat-group-dinner-nhau");
  expect(beer.people).toBeUndefined();
  expect(beer.perPerson).toBeUndefined();
  const tables = [
    [beer, [["Tiger Crystal", 1], ["Tháp Sapporo", 1]]],
    [dinner, [["Kèo nhập cuộc", 4], ["Lật kèo 1", 6]]],
  ] as const;
  const format = new Intl.NumberFormat("en-US");
  function listedPrice(name: string) {
    const item = items.get(name);
    if (!item) throw new Error(`Missing menu item: ${name}`);
    return item.price;
  }
  for (const [post, menu] of tables) {
    const rows = readTables(post.body).flatMap(([, , ...rows]) => rows);
    expect(rows).toHaveLength(menu.length);
    for (const [index, [name, count]] of menu.entries()) {
      const price = listedPrice(name);
      expect(rows[index][0]).toBe(items.get(name)?.en.name);
      expect(rows[index].at(-1)).toBe(`${format.format(price)} ₫`);
      if (count > 1) {
        expect(rows[index][1]).toBe(String(count));
        expect(post.body).toContain(`${format.format(Math.round(price / count))} ₫`);
      }
    }
    const catalogPrices = menu.flatMap(([name, count]) => [
      listedPrice(name), Math.round(listedPrice(name) / count),
    ]);
    expect([...post.body.matchAll(/(\d[\d,]*) ₫/g)].every(([, price]) =>
      catalogPrices.includes(Number(price.replaceAll(",", ""))),
    )).toBe(true);
    expect(post.body).toContain(site.address.street.split(",")[0]);
    expect(post.body).toContain(site.hours.opens);
    expect(site.hours.closes).toBe("24:00");
    expect(post.body).toContain("midnight");
    expect(post.title.length).toBeLessThan(60);
    expect(post.description.length).toBeGreaterThanOrEqual(120);
    expect(post.description.length).toBeLessThanOrEqual(160);
  }
  expect(dinner.people).toEqual([4]);
  expect(dinner.perPerson).toBe(listedPrice("Kèo nhập cuộc") / 4);
});
