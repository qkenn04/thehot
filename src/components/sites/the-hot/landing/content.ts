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
  { question: "Quán có mở xuyên đêm không?", answer: `Không. The Hot mở cửa từ ${site.hours.opens} đến ${site.hours.closes} mỗi ngày.` },
  { question: "Có thể tổ chức sinh nhật tại quán không?", answer: "Có, bạn cần báo trước để quán sắp xếp chỗ ngồi cho nhóm." },
  { question: "Muốn đổi giờ hoặc hủy bàn thì làm sao?", answer: `Bạn gọi ${site.phone} hoặc nhắn Facebook của The Hot để đổi giờ hoặc hủy bàn.` },
];

type LinkedText = { before: string; link: { label: string; href: string }; after: string };

type Guide = {
  seating: { title: string; intro: string; booking: LinkedText };
  ordering: { title: string; groups: Array<{ title: string; text: string }> };
  estimate: {
    title: string;
    note: string;
    tableTitle: string;
    columns: { dish: string; quantity: string; amount: string };
    total: string;
    perPerson: string;
  };
  readMore: { title: string; items: LinkedText[] };
};

const guide: Guide = {
  seating: {
    title: "Chỗ ngồi ngoài trời và sân khấu",
    intro: "The Hot là quán nhậu Đà Lạt có chỗ ngồi ngoài trời, sân khấu và màn hình lớn. Quán có tối DJ chơi nhạc và tối live show, đôi khi nhân viên cũng lên sân khấu nhảy.",
    booking: {
      before: "Khi đặt bàn, bạn có thể chọn khu ngoài trời hoặc gần sân khấu để xem nhạc. Nếu đi cùng hội muốn nói chuyện, bạn báo trước để quán xếp bàn xa sân khấu hơn. Xem trước ",
      link: { label: "lịch sự kiện", href: "/events" },
      after: " để chọn tối có chương trình hợp với nhóm.",
    },
  },
  ordering: {
    title: "Gọi món theo từng kiểu đi ăn",
    groups: [
      { title: "Lai rai trong lúc chờ đủ hội", text: "Trong lúc đợi đủ người, bạn có thể gọi trước vài món nhẹ nhâm nhi cùng bia. Quán có vài món dưới 50.000 ₫ và nhiều món gỏi." },
      { title: "Hội thích đồ nướng", text: "Quán có heo, gà và bò nướng. Nọng heo nướng Tây Bắc được xiên que, nướng xém mặt ngoài, bày trên khay đá cùng dưa leo, ớt xanh và chén nước chấm." },
      { title: "Hội thích hải sản", text: "Thực đơn hải sản có mực, tôm, nghêu, hàu và cá chế biến theo kiểu hấp, chiên mắm, cháy tỏi hay nướng muối ớt. Bạn có thể bắt đầu với răng mực chiên mắm, rồi gọi thêm mực một nắng có tỏi phi hoặc tôm sú nướng." },
      { title: "Đói, muốn ăn no hoặc ăn lẩu", text: "Nếu ghé lúc đói, bạn có thể gọi cơm chiên, mì xào, cháo hoặc lẩu. Lẩu bắp bò riêu tôm dùng nồi nhôm có ống khói ở giữa, đi kèm một mâm bắp bò thái mỏng, riêu tôm viên, rau thơm và một đĩa bún. Quán còn có lẩu ếch măng cay cho nhóm thích vị cay." },
    ],
  },
  estimate: {
    title: "Ước tính tiền bàn cho từng nhóm",
    note: "Giá trên thực đơn tính bằng VNĐ và đã gồm VAT. Riêng giá bia áp dụng từ Chủ nhật đến thứ Năm hằng tuần.",
    tableTitle: "Bàn {people} người",
    columns: { dish: "Món", quantity: "Số lượng", amount: "Thành tiền" },
    total: "Tổng cộng",
    perPerson: "Chia đều cho {people} người, mỗi người hết {amount}.",
  },
  readMore: {
    title: "Đọc thêm",
    items: [
      { before: "Đi nhóm đông, bạn xem bài ", link: { label: "Chọn combo cho nhóm 4 và 6 người tại The Hot", href: "/blog/dalat-group-dining-combos" }, after: "." },
      { before: "Muốn chọn vị trí ngồi phù hợp, bạn đọc ", link: { label: "Cách chọn bàn ngoài trời hay gần sân khấu", href: "/blog/dalat-evening-seating-guide" }, after: "." },
      { before: "Ghé quán khung giờ muộn, bạn tham khảo ", link: { label: "Gợi ý đi nhậu muộn ở Đà Lạt", href: "/blog/late-night-dining-dalat" }, after: "." },
    ],
  },
};

const english = en.landing;
const englishFaq = english.faq;

export const landingContent: Record<"vi" | "en", {
  title: string;
  intro: string;
  venueDetails: typeof venueDetails;
  photos: readonly LandingPhoto[];
  directions: typeof directions;
  questions: Question[];
  guide: Guide;
}> = {
  vi: { title: landingTitle, intro: landingIntro, venueDetails, photos, directions, questions, guide },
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
      englishFaq.overnight, englishFaq.birthday, englishFaq.changes,
    ],
    guide: {
      seating: {
        title: english.seating.title,
        intro: english.seating.intro,
        booking: { before: english.seating.booking, link: { label: english.seating.schedule, href: "/events" }, after: english.seating.bookingEnd },
      },
      ordering: english.ordering,
      estimate: english.estimate,
      readMore: {
        title: english.readMore.title,
        items: [
          { ...english.readMore.groups, href: "/blog/da-lat-group-dinner-nhau" },
          { ...english.readMore.seating, href: "/blog/da-lat-evening-table-guide" },
        ].map(({ before, label, href }) => ({ before, link: { label, href }, after: "." })),
      },
    },
  },
};
