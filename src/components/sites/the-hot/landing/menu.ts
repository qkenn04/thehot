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

const comboNames = ["Kèo nhập cuộc", "Kèo tụ hội", "Kèo tới bến", "Lật kèo 1", "Lật kèo 2"];
const drinkNames = ["Heineken", "Tiger Crystal", "Strongbow Dâu"];

export function pickLandingItems(menu: MenuContent, english = false) {
  const numberFormat = new Intl.NumberFormat(english ? "en-GB" : "vi-VN");
  const items = menu.groups.flatMap(({ categories }) => categories.flatMap(({ items }) => items));

  function pick(name: string) {
    const item = items.find((item) => item.name === name);
    if (!item) throw new Error(`Missing landing menu item: ${name}`);
    return { ...item, displayName: english ? item.en.name : item.name, price: `${numberFormat.format(item.price)}\u00A0${site.currency.symbol}` };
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
  };
}
