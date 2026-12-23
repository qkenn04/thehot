import en from "../../../../../messages/en.json";
import { addressForLocale, hotImage, pendingFacts, site } from "@/components/sites/nokto/site";

export const landingTitle = "Quán nhậu Đà Lạt";
export const landingIntro = `Quán nhậu ngoài trời ở ${site.address.display}, mở cửa từ ${site.hours.opens} đến ${site.hours.closes}. Mồi bén, bia lạnh, nhạc lên cho cả hội.`;

export const venueDetails = [
  { label: "Địa chỉ", value: site.address.display },
  { label: "Giờ mở cửa", value: site.hours.display },
  { label: "Mỗi khách thường chi", value: pendingFacts.priceRange },
  { label: "Chỗ ngồi", value: "Ngoài trời" },
  { label: "Dịp phù hợp", value: "Tan làm · Sinh nhật · Họp mặt bạn bè", fullWidth: true },
];

export type LandingPhoto = {
  src: string;
  alt: string;
};

export const heroPhoto = hotImage("space.jpg");

export const photos: readonly LandingPhoto[] = [
  {
    src: hotImage("hero-video-poster.jpg"),
    alt: "Toàn cảnh The Hot Beer Garden với bàn ghế ngoài trời",
  },
  {
    src: hotImage("about-video-poster.jpg"),
    alt: "Bảng tên The Hot Beer Garden buổi tối",
  },
  {
    src: hotImage("night.jpg"),
    alt: "Không khí buổi tối tại sân khấu The Hot Beer Garden",
  },
  {
    src: hotImage("friends.jpg"),
    alt: "Nhân viên bưng bia cho khách",
  },
  {
    src: hotImage("kitchen.jpg"),
    alt: "Món ăn được phục vụ tại The Hot Beer Garden",
  },
  {
    src: hotImage("kitchen-video-poster.jpg"),
    alt: "Đầu bếp The Hot đang nấu",
  },
  {
    src: hotImage("welcome.jpg"),
    alt: "Quầy pha chế ở The Hot Beer Garden",
  },
];

export const directions = [
  { from: "Quảng trường Lâm Viên", byCar: "Ô tô khoảng 5 đến 6 phút · 2,0 km", onFoot: "Đi bộ khoảng 29 phút" },
  { from: "Hồ Xuân Hương", byCar: "Ô tô khoảng 6 phút · 2,4 km", onFoot: "Đi bộ khoảng 33 phút" },
  { from: "Chợ Đà Lạt", byCar: "Ô tô khoảng 13 đến 14 phút · 3,7 km", onFoot: "Đi bộ khoảng 45 phút" },
];

export const artists = [
  "DJ Peter", "DJ Lofear", "DJ Forte", "DJ Lily", "MC Boiz", "MC Sai D.O.C", "Huy Violin", "Bạch Quệ", "Pia House",
];

type Question = { question: string; answer: string; link?: { label: string; href: string } };

export const questions: Question[] = [
  { question: "Quán mở cửa mấy giờ?", answer: `Từ ${site.hours.opens} đến ${site.hours.closes}.` },
  { question: "Quán có chỗ ngồi ngoài trời không?", answer: "Có." },
  { question: "Đặt bàn bằng cách nào?", answer: `Gửi biểu mẫu trên website, gọi ${site.phone} hoặc nhắn Facebook ${site.social}.` },
  { question: "Đi nhóm đông có đặt riêng được không?", answer: "Báo trước để quán sắp chỗ. Có thể chọn khu ngoài trời hoặc gần sân khấu." },
  { question: "Mỗi khách thường chi bao nhiêu?", answer: `Khoảng ${pendingFacts.priceRange}.` },
  { question: "Quán có nhạc sống không?", answer: "Có. Xem lịch biểu diễn trên ", link: { label: "trang chủ", href: "/#events" } },
];

const english = en.landing;
const englishFaq = english.faq;

export const landingContent: Record<"vi" | "en", {
  title: string;
  intro: string;
  venueDetails: typeof venueDetails;
  photos: readonly LandingPhoto[];
  directions: typeof directions;
  questions: Question[];
}> = {
  vi: { title: landingTitle, intro: landingIntro, venueDetails, photos, directions, questions },
  en: {
    title: english.title,
    intro: english.intro.replace("{address}", addressForLocale("en")),
    venueDetails: [
      { label: en.common.addressLabel, value: addressForLocale("en") },
      { label: en.common.hoursLabel, value: site.hours.display },
      { label: english.details.spend, value: pendingFacts.priceRange?.replaceAll(".", ",") },
      { label: english.details.seating, value: english.details.outdoors },
      { label: english.details.occasions, value: english.details.occasionsValue },
    ],
    photos: photos.map((photo, index) => ({ ...photo, alt: Object.values(english.photos)[index] })),
    directions: [english.directions.square, english.directions.lake, english.directions.market].map(({ name, car, walk }) => ({
      from: name, byCar: car, onFoot: walk,
    })),
    questions: [
      englishFaq.hours, englishFaq.seating, englishFaq.booking, englishFaq.groups, englishFaq.spend,
      { ...englishFaq.music, link: { label: englishFaq.music.link, href: "/#events" } },
    ],
  },
};
