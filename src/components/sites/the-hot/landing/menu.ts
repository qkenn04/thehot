import type { MenuContent } from "@/components/sites/nokto/menu/data";
import { site } from "@/components/sites/nokto/site";

const dishNames = [
  "Răng mực sốt bơ cay",
  "Sụn gà rang muối",
  "Gỏi bò Thái Lan",
  "Ba chỉ heo trộn thính",
  "Mì trộn tứ vị",
  "Khoai lang kén",
  "Xà lách trộn trái cây Đà Lạt",
  "Hàu nướng mỡ hành",
  "Cá lóc nướng Hoả Diệm Sơn",
];

export const orderGroupDishes = [
  ["Khoai lang kén lắc phô mai", "Khổ qua chà bông", "Gỏi xoài cá khô bò"],
  ["Nọng heo nướng Tây Bắc", "Gà nướng ngũ vị kèm xôi gấc", "Sườn nướng cao bồi"],
  ["Răng mực chiên mắm", "Mực một nắng cháy tỏi", "Tôm sú nướng muối ớt"],
  ["Cơm chiên tóp mỡ", "Lẩu ếch măng cay", "Lẩu bắp bò riêu tôm"],
];

const tableOrders: ReadonlyArray<{ people: number; lines: ReadonlyArray<readonly [string, number]> }> = [
  { people: 2, lines: [["Đậu hũ lướt ván", 1], ["Nọng heo nướng Tây Bắc", 1], ["Cơm chiên tóp mỡ", 1], ["Tiger Crystal", 4]] },
  {
    people: 5,
    lines: [
      ["Gỏi bò tái chanh bóp cà pháo", 1], ["Bò lúc lắc", 1], ["Mực một nắng cháy tiêu xanh", 1],
      ["Tôm sốt Thái", 1], ["Lẩu bắp bò riêu tôm", 1], ["Tiger Crystal", 10],
    ],
  },
];

const comboNames = ["Kèo nhập cuộc", "Kèo tụ hội", "Kèo tới bến", "Lật kèo 1", "Lật kèo 2"];
const drinkNames = ["Heineken", "Tiger Crystal", "Strongbow Dâu"];

export function pickLandingItems(menu: MenuContent, english = false) {
  const numberFormat = new Intl.NumberFormat(english ? "en-GB" : "vi-VN");
  const items = menu.groups.flatMap(({ categories }) => categories.flatMap(({ items }) => items));

  const formatPrice = (value: number) => `${numberFormat.format(value)}\u00A0${site.currency.symbol}`;

  function pick(name: string) {
    const item = items.find((item) => item.name === name);
    if (!item) throw new Error(`Missing landing menu item: ${name}`);
    return { ...item, displayName: english ? item.en.name : item.name, price: formatPrice(item.price), amount: item.price };
  }

  return {
    dishes: dishNames.map(pick),
    combos: comboNames.map((name) => {
      const item = pick(name);
      const [, people, description] = item.description?.match(/^Combo (\d+ người): (.+)$/) ?? [];
      if (!people || !description) throw new Error(`Invalid landing combo description: ${name}`);
      return {
        name: item.displayName,
        price: item.price,
        people,
        description: english ? item.en.description : description.charAt(0).toLocaleUpperCase("vi-VN") + description.slice(1),
      };
    }),
    drinks: drinkNames.map(pick),
    orderGroups: orderGroupDishes.map((names) => names.map(pick)),
    tables: tableOrders.map(({ people, lines }) => {
      const rows = lines.map(([name, quantity]) => {
        const item = pick(name);
        return { name: item.displayName, quantity, amount: item.amount * quantity };
      });
      const total = rows.reduce((sum, row) => sum + row.amount, 0);
      return {
        people,
        rows: rows.map((row) => ({ ...row, amount: formatPrice(row.amount) })),
        total: formatPrice(total),
        perPerson: formatPrice(total / people),
      };
    }),
  };
}
