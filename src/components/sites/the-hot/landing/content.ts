import { hotImage, pendingFacts, site } from "@/components/sites/nokto/site";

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
  flipSrc: string;
  flipAlt: string;
};

export const heroPhoto = hotImage("space.jpg");

export const photos: readonly LandingPhoto[] = [
  {
    src: hotImage("hero-video-poster.jpg"),
    alt: "Toàn cảnh The Hot Beer Garden với bàn ghế ngoài trời",
    flipSrc: hotImage("about-video-poster.jpg"),
    flipAlt: "Bảng tên The Hot Beer Garden buổi tối",
  },
  {
    src: hotImage("night.jpg"),
    alt: "Không khí buổi tối tại sân khấu The Hot Beer Garden",
    flipSrc: hotImage("friends.jpg"),
    flipAlt: "Nhân viên bưng bia cho khách",
  },
  {
    src: hotImage("kitchen.jpg"),
    alt: "Món ăn được phục vụ tại The Hot Beer Garden",
    flipSrc: hotImage("kitchen-video-poster.jpg"),
    flipAlt: "Đầu bếp The Hot đang nấu",
  },
  {
    src: hotImage("welcome.jpg"),
    alt: "Quầy pha chế ở The Hot Beer Garden",
    flipSrc: hotImage("space.jpg"),
    flipAlt: "Sân khấu The Hot Beer Garden với màn hình LED",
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

export const questions = [
  { question: "Quán mở cửa mấy giờ?", answer: `Từ ${site.hours.opens} đến ${site.hours.closes}.` },
  { question: "Quán có chỗ ngồi ngoài trời không?", answer: "Có." },
  { question: "Đặt bàn bằng cách nào?", answer: `Gửi biểu mẫu trên website, gọi ${site.phone} hoặc nhắn Facebook ${site.social}.` },
  { question: "Đi nhóm đông có đặt riêng được không?", answer: "Báo trước để quán sắp chỗ. Có thể chọn khu ngoài trời hoặc gần sân khấu." },
  { question: "Mỗi khách thường chi bao nhiêu?", answer: `Khoảng ${pendingFacts.priceRange}.` },
  { question: "Quán có nhạc sống không?", answer: "Có. Xem lịch biểu diễn trên ", link: { label: "trang chủ", href: "/#events" } },
];
