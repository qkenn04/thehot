import en from "../../../../../messages/en.json";
import { hotImage } from "../../nokto/site";
import type { HomeEvent } from "./events";

export type GalleryCategory = "space" | "friends" | "food";
export type GalleryPhoto = {
  id: string;
  src: string;
  alt: string;
  title: string;
  caption: string;
  category: GalleryCategory;
};

export const galleryCategories = [
  { value: "all", label: "Tất cả" },
  { value: "space", label: "Không gian & nhạc" },
  { value: "friends", label: "Hội mình" },
  { value: "food", label: "Mồi bén" },
] as const;

// Actual frames from the restaurant's supplied video.
export const galleryPhotos: GalleryPhoto[] = [
  { id: "stage", src: hotImage("space.jpg"), alt: "Biểu diễn trên sân khấu The Hot Beer Garden", title: "Nhạc lên. Mood lên.", caption: "Một góc sân khấu, cả đêm lên mood.", category: "space" },
  { id: "friends", src: hotImage("friends.jpg"), alt: "Khách và nhân viên tại The Hot Beer Garden", title: "Hội mình ở đây.", caption: "Có bạn cùng bàn, câu chuyện cứ thế nối dài.", category: "friends" },
  { id: "food", src: hotImage("kitchen.jpg"), alt: "Món ăn được phục vụ tại The Hot Beer Garden", title: "Mồi bén lên bàn.", caption: "Chọn vài món hợp gu, chia nhau cả bàn.", category: "food" },
  { id: "bar", src: hotImage("welcome.jpg"), alt: "Nhân viên tại quầy The Hot Beer Garden", title: "Hẹn nhau ở The Hot.", caption: "Từ quầy đến bàn, sẵn sàng cho kèo tối nay.", category: "friends" },
  { id: "night", src: hotImage("night.jpg"), alt: "Không khí buổi tối tại sân khấu The Hot Beer Garden", title: "Đà Lạt lên đèn.", caption: "Một đêm ở The Hot, nhìn từ giữa hội bạn.", category: "space" },
];

export const galleryContent = {
  vi: galleryPhotos,
  en: galleryPhotos.map((photo) => ({ ...photo, ...en.home.photos[photo.id as keyof typeof en.home.photos] })),
};

export function localizeHomeEvent(event: HomeEvent, locale: string): HomeEvent {
  if (locale !== "en") return event;
  const { posterAlt, saxSubtitle, dynamicPoster } = en.home.events;
  const alt = event.sourceHref ? dynamicPoster.replace("{title}", event.title)
    : event.poster.endsWith("/events-2026-12.jpg") ? posterAlt.december
    : event.poster.endsWith("/events-2026-12-12.jpg") ? posterAlt.december12
    : event.poster.endsWith("/events-2026-12-05.jpg") ? posterAlt.december05
    : dynamicPoster.replace("{title}", event.title);
  return {
    ...event,
    posterAlt: alt,
    subtitle: event.subtitle === "Biểu diễn Saxophone" ? saxSubtitle : event.subtitle,
  };
}

const decemberPoster = {
  poster: hotImage("events-2026-12.jpg"),
  posterAlt: "Lịch sự kiện tháng 12 tại The Hot Beer Garden",
};

export const homeEvents: HomeEvent[] = [
  {
    id: "hot-lights-hot-nights",
    title: "Hot Lights, Hot Nights",
    subtitle: "Special game",
    ...decemberPoster,
    tags: [],
    timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-19T00:00:00+07:00", endsAt: "2026-12-20T00:00:00+07:00" },
  },
  {
    id: "oh-hot-christmas",
    title: "Oh Hot! It's Christmas It's Time",
    subtitle: "Performance Pia House",
    ...decemberPoster,
    tags: [],
    timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-24T00:00:00+07:00", endsAt: "2026-12-25T00:00:00+07:00" },
  },
  {
    id: "sax-y-night",
    title: "Sax-y Night",
    subtitle: "Biểu diễn Saxophone",
    ...decemberPoster,
    tags: [],
    timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-26T00:00:00+07:00", endsAt: "2026-12-27T00:00:00+07:00" },
  },
  {
    id: "the-hot-countdown",
    title: "The Hot Countdown",
    subtitle: "Performance Pia House",
    ...decemberPoster,
    tags: [],
    timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-31T00:00:00+07:00", endsAt: "2027-01-01T00:00:00+07:00" },
  },
  {
    id: "biet-doi-sieu-hot",
    title: "Biệt đội siêu hot",
    subtitle: "Performance Pia House",
    poster: hotImage("events-2026-12-12.jpg"),
    posterAlt: "Poster Biệt đội siêu hot ngày 12/12",
    tags: [],
    timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-12T00:00:00+07:00", endsAt: "2026-12-13T00:00:00+07:00" },
  },
  {
    id: "hoties-mua-hoi",
    title: "Hoties mùa hội",
    subtitle: "Performance Bạch Quệ",
    poster: hotImage("events-2026-12-05.jpg"),
    posterAlt: "Poster Hoties mùa hội ngày 05/12",
    tags: [],
    timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-05T00:00:00+07:00", endsAt: "2026-12-06T00:00:00+07:00" },
  },
];

export const recentEventsHref = "https://www.facebook.com/photo/?fbid=122135768073172686&set=a.122093104983172686";
