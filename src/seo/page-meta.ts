import type { Metadata } from "next";
import type { BlogArticle } from "@/components/sites/the-hot/blog/posts";
import { site } from "@/components/sites/nokto/site";
import { landingIntro, landingTitle } from "@/components/sites/the-hot/landing/content";

// Search-facing titles and descriptions for every page. They are tuned for search results, so they live here and not
// in the page content: the visible headings (e.g. "Thông tin đặt bàn") and the slogan stay in the UI modules.

/** "The Hot Beer Garden Đà Lạt": the root layout appends " | <brandName>" to every inner-page title. */
export const brandName = `${site.name} ${site.location}`;

/** The home `<title>`. Home Open Graph/Twitter keep the slogan title (`site.rootTitle`), set in the root layout. */
export const homeTitle = `${brandName} | Quán nhậu chill, bia lạnh`;

/** `title` also names the breadcrumb. `absoluteTitle` overrides the layout template for search and sharing. */
type PageMeta = { title: string; description: string; absoluteTitle?: string };

export const pageMeta = {
  "/blog": {
    title: "Bài viết",
    absoluteTitle: `Bài viết ăn uống Đà Lạt | ${site.name}`,
    description:
      "Gợi ý gọi món, giá và cách đặt bàn cho nhóm bạn ở The Hot Beer Garden Đà Lạt: ăn tối, quán bia, combo 4 và 6 người.",
  },
  "/menu": {
    title: "Menu",
    absoluteTitle: `Thực đơn quán nhậu ${site.location} | ${site.name}`,
    description:
      "Menu The Hot Beer Garden Đà Lạt: mồi từ 39K, combo cho 4 và 6 người kèm bia, lẩu, mẹt, rượu và tháp bia. Giá đã gồm VAT. Lật menu, chốt món rồi đặt bàn.",
  },
  "/menu/list": {
    title: "Bảng giá món nhậu & bia",
    description:
      "Bảng giá The Hot Đà Lạt: mồi từ 39.000₫, combo cho 4 và 6 người kèm bia Tiger, lẩu, mẹt, món heo, bò, gà, tôm, rượu và vang. Giá đã gồm VAT.",
  },
  "/beer-garden": {
    title: landingTitle,
    absoluteTitle: `${landingTitle} ngoài trời | ${site.name}`,
    description: landingIntro,
  },
  "/about": {
    title: "Về The Hot",
    absoluteTitle: `Về ${brandName}`,
    description: `The Hot là beer garden cho hội bạn ở Đà Lạt: chỗ ngồi ngoài trời, mồi bén, bia lạnh, nhạc lên. Ghé ${site.address.street} từ ${site.hours.opens}.`,
  },
  "/reservation": {
    title: "Đặt bàn quán nhậu cho hội bạn",
    description: `Đặt bàn quán nhậu ${brandName}: chọn ngày, số khách, giờ rồi gửi, hoặc gọi ${site.phone} để chốt bàn cho hội bạn.`,
  },
  "/terms": {
    title: "Giờ mở cửa & địa chỉ",
    description: `The Hot Beer Garden Đà Lạt mở cửa từ ${site.hours.opens} tại ${site.address.street}. Cách đặt bàn, nhóm đông, giá và ưu đãi bia. Hotline ${site.phone}.`,
  },
  "/privacy": {
    title: "Bảo mật thông tin",
    description: `Chính sách bảo mật của ${brandName}: thông tin trong biểu mẫu đặt bàn, cookie, thống kê truy cập và cách liên hệ hỗ trợ.`,
  },
} as const satisfies Record<string, PageMeta>;

export type PagePath = keyof typeof pageMeta;

/**
 * Share card for inner pages: the home card (`src/app/opengraph-image.png`, 1200×630). Next.js only applies that file
 * to pages without their own `openGraph`, and every inner page sets one, so it is listed here explicitly; without it
 * Facebook, Messenger and Zalo show links to /menu etc. with no image.
 */
const shareImage = { url: "/opengraph-image.png", width: 1200, height: 630, alt: site.rootTitle } as const;

/**
 * Title, description, canonical and Open Graph for an inner page. The layout's title template does not reach Open
 * Graph, so the full title is spelled out there; Twitter copies both from Open Graph (see the root layout).
 */
export function pageMetadata(path: PagePath): Metadata {
  const { title, description, absoluteTitle }: PageMeta = pageMeta[path];
  return {
    title: absoluteTitle ? { absolute: absoluteTitle } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title: absoluteTitle ?? `${title} | ${brandName}`, description, url: path, type: "website", images: [shareImage] },
  };
}

export function blogPostMetadata(post: BlogArticle): Metadata {
  const { title, description, href, image, published, updated } = post;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: href },
    openGraph: { title, description, url: href, type: "article", images: [image], publishedTime: published, modifiedTime: updated },
  };
}
