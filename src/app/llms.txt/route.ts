import { menuGroups } from "@/components/sites/nokto/menu/data";
import { site } from "@/components/sites/nokto/site";
import { getPosts } from "@/components/sites/the-hot/blog/posts";
import { localizedPath } from "@/seo/alternates";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://thehot.vn";
const priceFormat = new Intl.NumberFormat("vi-VN");
const pages = [
  { path: "/", vi: "Trang chủ", en: "Home", description: "không gian, sự kiện sắp tới, gallery" },
  { path: "/menu", vi: "Menu", en: "Menu", description: "menu dạng sách lật, gồm món ăn chơi và món premium" },
  { path: "/menu/list", vi: "Bảng giá", en: "Menu prices", description: "giá từng món, combo, bia và rượu" },
  { path: "/about", vi: "Giới thiệu", en: "About The Hot", description: "câu chuyện và không gian quán" },
  { path: site.cta.href, vi: site.cta.label, en: "Book a table", description: "chọn ngày, giờ, số người rồi gửi, quán gọi lại xác nhận" },
  { path: "/events", vi: "Sự kiện", en: "Events", description: "lịch sự kiện tại quán" },
  { path: "/faq", vi: "Hỏi đáp", en: "FAQ" },
  { path: "/beer-garden", vi: "Beer garden", en: "Beer garden in Da Lat", description: "không gian ngoài trời tại Đà Lạt" },
  { path: "/blog", vi: "Bài viết", en: "Blog" },
];

export const dynamic = "force-static";

function pageLink(title: string, path: string) {
  return `- [${title}](${new URL(path, siteUrl).href})`;
}

export function GET() {
  const categories = menuGroups.flatMap((group) => group.categories);
  const nonDishCategories = new Set(["combo", "bia-cider", "chua-say", "thap-chill-tu-do"]);
  const dishPrices = categories.filter(({ id }) => !nonDishCategories.has(id))
    .flatMap(({ items }) => items.map(({ price }) => price));
  const comboItems = categories.find(({ id }) => id === "combo")?.items;
  if (!comboItems?.length || !dishPrices.length) throw new Error("Missing dishes or combos in the menu");

  const combos = comboItems.map(({ name, price, subtitle }) => {
    const [, guests] = subtitle?.match(/^Combo for (\d+)$/) ?? [];
    if (!guests) throw new Error(`Missing guest count for combo: ${name}`);
    return { name, price, guests };
  });
  const partySizes = [...new Set(combos.map(({ guests }) => guests))];
  const bookingUrl = new URL(site.cta.href, siteUrl);

  const body = [
    `# ${site.name}`,
    "",
    `> Beer garden ngoài trời cho hội bạn tại ${site.address.display}. Mở cửa mỗi ngày từ ${site.hours.opens} tới ${site.hours.closes}. Đặt bàn tại ${bookingUrl.host}${bookingUrl.pathname}, quán gọi lại xác nhận, hoặc gọi ${site.phone}.`,
    "",
    `Mồi từ ${priceFormat.format(Math.min(...dishPrices))} VNĐ, combo cho ${partySizes.join(" và ")} người kèm bia Tiger, cùng các món lẩu, mẹt, rượu và tháp bia. Giá đã gồm VAT.`,
    "",
    "## Trang chính",
    "",
    ...pages.map(({ path, vi, description }) => pageLink(vi, path) + (description ? `: ${description}` : "")),
    "",
    "## Bài viết tiếng Việt",
    "",
    ...getPosts("vi").map(({ title, href }) => pageLink(title, href)),
    "",
    "## Trang tiếng Anh",
    "",
    ...pages.map(({ path, en }) => pageLink(en, localizedPath(path, "en"))),
    "",
    "## Bài viết tiếng Anh",
    "",
    ...getPosts("en").map(({ title, href }) => pageLink(title, href)),
    "",
    "## Combo",
    "",
    ...combos.map(({ name, guests, price }) => `- ${name} (${guests} người): ${priceFormat.format(price)} VNĐ`),
    "",
    "## Liên hệ",
    "",
    `- [Hotline](${site.phoneHref}): ${site.phone}`,
    `- [Facebook](${site.socialHref}): fanpage chính thức của quán`,
    `- [Instagram](${site.profiles.instagram}): hình ảnh không gian và hoạt động`,
    `- [TikTok](${site.profiles.tiktok}): video ngắn và không khí tại quán`,
    "",
  ].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
