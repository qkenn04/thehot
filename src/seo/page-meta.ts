import openGraphCard from "../../public/opengraph-image.png";
import twitterCard from "../../public/twitter-image.png";
import en from "../../messages/en.json";
import type { Locale } from "@/i18n/routing";
import { eventMonthDescription } from "./event-month-description";
import { isLocalizedPage, localizedPages, pageAlternates } from "./alternates";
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
      "Menu The Hot Beer Garden Đà Lạt: mồi từ 39.000\u00A0₫, combo cho 4 và 6 người kèm bia, lẩu, mẹt, rượu và tháp bia. Giá đã gồm VAT. Lật menu, chốt món rồi đặt bàn.",
  },
  "/menu/list": {
    title: "Bảng giá món nhậu & bia",
    description:
      "Bảng giá The Hot Đà Lạt: mồi từ 39.000\u00A0₫, combo cho 4 và 6 người kèm bia Tiger, lẩu, mẹt, món heo, bò, gà, tôm, rượu và vang. Giá đã gồm VAT.",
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
    title: "Thông tin đặt bàn",
    description: `The Hot Beer Garden Đà Lạt mở cửa từ ${site.hours.opens} tại ${site.address.street}. Cách đặt bàn, nhóm đông, giá và ưu đãi bia. Hotline ${site.phone}.`,
  },
  "/privacy": {
    title: "Bảo mật thông tin",
    description: `Chính sách bảo mật của ${brandName}: thông tin trong biểu mẫu đặt bàn, cookie, thống kê truy cập và cách liên hệ hỗ trợ.`,
  },
  "/faq": {
    title: "Hỏi đáp",
    description: `Hỏi đáp về ${brandName}: giờ mở cửa ${site.hours.opens} tới ${site.hours.closes}, địa chỉ 28 Sương Nguyệt Ánh, cách đặt bàn và giá món từ 39.000\u00A0₫.`,
  },
  "/events": {
    title: "Sự kiện",
    description: `Lịch sự kiện và các đêm nhạc đã qua tại ${brandName}, 28 Sương Nguyệt Ánh, P. Lâm Viên, Đà Lạt.`,
  },
} as const satisfies Record<string, PageMeta>;

export type PagePath = keyof typeof pageMeta;

const vietnameseHomeAlt = "The Hot Beer Garden Đà Lạt — Đà Lạt lên đèn, The Hot lên mood.";

function shareImage(path: string, { src, width, height }: typeof openGraphCard, alt: string) {
  return { url: `${path}?${src.split("/").at(-1)}`, width, height, alt };
}

export function twitterImage(alt = vietnameseHomeAlt) {
  return shareImage("/twitter-image.png", twitterCard, alt);
}

function openGraphImage(alt: string = site.rootTitle) {
  return shareImage("/opengraph-image.png", openGraphCard, alt);
}

export function homeMetadata(locale: Locale): Metadata {
  const alternates = pageAlternates("/", locale);
  if (locale === "vi") {
    return {
      alternates,
      openGraph: {
        title: site.rootTitle, description: site.rootDescription, url: "/", type: "website", locale: "vi_VN",
        siteName: site.name, images: [openGraphImage(vietnameseHomeAlt)],
      },
    };
  }
  const { title, description, socialTitle, socialDescription } = en.meta.home;
  const image = openGraphImage(en.meta.share.homeAlt);
  return {
    title: { absolute: title },
    description,
    alternates,
    openGraph: { title: socialTitle, description: socialDescription, url: "/en", type: "website", images: [image], locale: en.meta.social.locale, siteName: site.name },
    twitter: { card: "summary_large_image", title: socialTitle, description: socialDescription, images: [twitterImage(image.alt)] },
  };
}

export function pageMetadata(path: PagePath, locale: Locale = "vi"): Metadata {
  if (locale === "en" && isLocalizedPage(path)) {
    const { title, description } = path === "/blog"
      ? {
          title: "Da Lat Beer and Group Dining Blog | The Hot",
          description: "Read The Hot Beer Garden’s guides to an evening out in Da Lat, Vietnamese nhậu, beer prices and sharing meals with groups of four or six.",
        }
      : en.meta[localizedPages[path]];
    const alternates = pageAlternates(path, locale);
    return {
      title: { absolute: title },
      description,
      alternates,
      twitter: { card: "summary_large_image", images: [twitterImage(en.meta.share.innerAlt)] },
      openGraph: {
        title, description, url: alternates.canonical, type: "website", locale: en.meta.social.locale,
        images: [openGraphImage(en.meta.share.innerAlt)],
      },
    };
  }
  const { title, description, absoluteTitle }: PageMeta = pageMeta[path];
  return {
    title: absoluteTitle ? { absolute: absoluteTitle } : title,
    description,
    alternates: isLocalizedPage(path) ? pageAlternates(path, locale) : { canonical: path },
    openGraph: { title: absoluteTitle ?? `${title} | ${brandName}`, description, url: path, type: "website", locale: "vi_VN", images: [openGraphImage()] },
  };
}

export function blogPostMetadata(post: BlogArticle): Metadata {
  const { title, description, href, image, published, updated, locale } = post;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: href },
    openGraph: { title, description, url: href, type: "article", locale: locale === "en" ? en.meta.social.locale : "vi_VN", images: [image], publishedTime: published, modifiedTime: updated },
  };
}

export function eventMonthMetadata(slug: string, label: string, titles: readonly string[], locale: Locale = "vi"): Metadata {
  const path = `/events/${slug}`;
  const alternates = pageAlternates(path, locale);
  const title = locale === "en" ? `${label} events` : `Sự kiện ${label.toLowerCase()}`;
  const description = eventMonthDescription(label, titles, locale);
  return {
    title,
    description,
    alternates,
    twitter: {
      card: "summary_large_image",
      images: [twitterImage(locale === "en" ? en.meta.share.innerAlt : vietnameseHomeAlt)],
    },
    openGraph: {
      title: `${title} | ${brandName}`,
      description,
      url: alternates.canonical,
      type: "website",
      locale: locale === "en" ? en.meta.social.locale : "vi_VN",
      images: [openGraphImage(locale === "en" ? en.meta.share.innerAlt : site.rootTitle)],
    },
  };
}
