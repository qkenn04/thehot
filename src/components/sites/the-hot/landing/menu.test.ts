import { describe, expect, it } from "vitest";
import { menu } from "@/components/sites/nokto/menu/data";
import { pickLandingItems } from "./menu";

describe("pickLandingItems", () => {
  it("reads the featured dishes, combos and drinks from the live menu", () => {
    const { dishes, combos, drinks } = pickLandingItems(menu);
    expect(dishes.map(({ name, price }) => [name, price])).toEqual([
      ["Răng mực sốt bơ cay", "99.000\u00A0₫"],
      ["Sụn gà rang muối", "99.000\u00A0₫"],
      ["Gỏi bò Thái Lan", "99.000\u00A0₫"],
      ["Ba chỉ heo trộn thính", "99.000\u00A0₫"],
      ["Mì trộn tứ vị", "99.000\u00A0₫"],
      ["Khoai lang kén", "39.000\u00A0₫"],
      ["Xà lách trộn trái cây Đà Lạt", "122.000\u00A0₫"],
      ["Hàu nướng mỡ hành", "213.000\u00A0₫"],
      ["Cá lóc nướng Hoả Diệm Sơn", "380.000\u00A0₫"],
    ]);
    expect(combos.map(({ name, people, price }) => [name, people, price])).toEqual([
      ["Kèo nhập cuộc", "4 người", "693.000\u00A0₫"],
      ["Kèo tụ hội", "4 người", "756.000\u00A0₫"],
      ["Kèo tới bến", "4 người", "756.000\u00A0₫"],
      ["Lật kèo 1", "6 người", "1.159.000\u00A0₫"],
      ["Lật kèo 2", "6 người", "1.159.000\u00A0₫"],
    ]);
    expect(combos[0]?.description).toBe(
      "Nem chả trộn chua cay, bắp xào tép đồng, nọng heo nướng Tây Bắc và 6 bia Tiger.",
    );
    expect(drinks.map(({ name, price }) => [name, price])).toEqual([
      ["Heineken", "23.000\u00A0₫"],
      ["Tiger Crystal", "20.000\u00A0₫"],
      ["Strongbow Dâu", "32.000\u00A0₫"],
    ]);
  });

  it("reflects a changed dish and combo price", () => {
    const fixture = structuredClone(menu);
    for (const { categories } of fixture.groups) {
      for (const { items } of categories) {
        for (const item of items) {
          if (item.name === "Răng mực sốt bơ cay") item.price = 123000;
          if (item.name === "Kèo nhập cuộc") item.price = 712000;
        }
      }
    }
    const { dishes, combos } = pickLandingItems(fixture);
    expect(dishes[0]?.price).toBe("123.000\u00A0₫");
    expect(combos[0]?.price).toBe("712.000\u00A0₫");
  });

  it("fails when a featured item is missing", () => {
    const fixture = structuredClone(menu);
    for (const { categories } of fixture.groups) {
      for (const category of categories) {
        category.items = category.items.filter(({ name }) => name !== "Cá lóc nướng Hoả Diệm Sơn");
      }
    }
    expect(() => pickLandingItems(fixture)).toThrow("Cá lóc nướng Hoả Diệm Sơn");
  });
});

describe("landing table estimates", () => {
  it("adds up each table from the live menu", () => {
    const { tables } = pickLandingItems(menu);
    expect(tables.map(({ people, total, perPerson }) => [people, total, perPerson])).toEqual([
      [2, "426.000\u00A0₫", "213.000\u00A0₫"],
      [5, "1.420.000\u00A0₫", "284.000\u00A0₫"],
    ]);
  });

  it.each(["Khổ qua chà bông", "Đậu hũ lướt ván"])("fails when %s is missing", (missing) => {
    const fixture = structuredClone(menu);
    for (const { categories } of fixture.groups) {
      for (const category of categories) category.items = category.items.filter(({ name }) => name !== missing);
    }
    expect(() => pickLandingItems(fixture)).toThrow(missing);
  });
});
