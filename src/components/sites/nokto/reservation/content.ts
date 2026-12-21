import en from "../../../../../messages/en.json";
import { hotImage, site } from "../site";

export type StepNumber = 1 | 2 | 3;
export type ReservationStep = { number: StepNumber; label: string; title: string };
type SuccessCta =
  | { label: string; variant: "ghost" }
  | { label: string; variant: "ghost" | "link"; href: string; method: "phone" | "facebook" };

export const reservation = {
  hero: {
    label: "CHỐT KÈO Ở THE HOT",
    headline: ["Rủ đủ hội.", "Chốt bàn thôi."],
    intro: "Đi hôm nào, mấy người? Điền thông tin bên dưới, The Hot sẽ gọi lại để chốt bàn.",
    scrollCta: "Lên kèo cho hội mình",
    policy: [site.hours.display, site.phone, "Xác nhận trực tiếp với The Hot"],
  },
  image: { src: hotImage("friends.jpg"), alt: "Khách ghé The Hot Beer Garden Đà Lạt" },
  availableTimes: ["16:30", "17:00", "17:30", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00"],
  guests: { min: 1, max: 8, initial: 2, overflowNote: `Kéo hội đông hơn hoặc muốn đến giờ khác? Gọi ${site.phone}, The Hot hỗ trợ nhé.` },
  nameMaxLength: 50,
  notesMaxLength: 500,
  steps: [
    { number: 1, label: "Khi nào", title: "Đi hôm nào?" },
    { number: 2, label: "Hội mình", title: "Cho The Hot biết tên bạn." },
    { number: 3, label: "Kiểm tra", title: "Đúng kèo chưa?" },
  ] satisfies ReservationStep[],
  errors: {
    required: "Vui lòng điền thông tin này.",
    emailFormat: "Vui lòng nhập email hợp lệ.",
    phoneFormat: "Vui lòng nhập số điện thoại hợp lệ.",
    dateMin: "Vui lòng chọn hôm nay hoặc ngày sắp tới.",
    timeRequired: "Vui lòng chọn giờ dự kiến.",
    guestsRange: "Chọn từ 1 đến 8 khách hoặc gọi hotline cho nhóm đông hơn.",
    notesLength: "Ghi chú tối đa 500 ký tự.",
    send: `Chưa gửi được. Gọi ${site.phone} để đặt bàn.`,
  },
  fields: {
    date: { label: "Ngày", hint: "Ngày dự kiến" },
    time: { label: "Giờ", hint: "Giờ dự kiến" },
    guests: { label: "Số khách", hint: "1 – 8" },
    firstName: { label: "Tên" },
    lastName: { label: "Họ" },
    email: { label: "Email (không bắt buộc)", placeholder: "ten@example.com" },
    phone: { label: "Điện thoại" },
    notes: { label: "Ghi chú", placeholder: "Hội mình đi sinh nhật? Có ai dị ứng món nào? Ghi ở đây nhé…", hint: "Không bắt buộc, tối đa 500 ký tự" },
  },
  actions: { next: "Tiếp tục", back: "Quay lại", submit: "Gửi đặt bàn", sending: "Đang gửi" },
  summary: {
    title: "Kèo của hội mình",
    fields: { date: "Ngày", time: "Giờ", guests: "Số khách", name: "Họ tên", email: "Email", phone: "Điện thoại", notes: "Ghi chú" },
  },
  cancellation: {
    label: "Xác nhận đặt bàn",
    policy: "Gửi xong chưa phải là đặt bàn. The Hot sẽ gọi để xác nhận.",
  },
  success: {
    label: "ĐÃ GỬI YÊU CẦU",
    title: "Chờ The Hot gọi nhé!",
    subtitle: "The Hot sẽ gọi số điện thoại của bạn để xác nhận bàn.",
    ctas: [
      { label: "Gọi The Hot", variant: "ghost", href: site.phoneHref, method: "phone" },
      { label: "Nhắn Facebook →", variant: "link", href: site.socialHref, method: "facebook" },
      { label: "Lên kèo khác", variant: "ghost" },
    ] satisfies SuccessCta[],
  },
} as const;

const english = en.reservation;
const reservationEn = {
  ...reservation,
  hero: {
    ...reservation.hero,
    label: english.hero.label,
    headline: [english.hero.title.first, english.hero.title.second],
    intro: english.hero.intro,
    scrollCta: english.hero.scroll,
    policy: [site.hours.display, site.phone, english.hero.policy],
  },
  guests: { ...reservation.guests, overflowNote: english.form.overflow },
  steps: [
    { number: 1, ...english.steps.when },
    { number: 2, ...english.steps.who },
    { number: 3, ...english.steps.review },
  ] satisfies ReservationStep[],
  errors: english.errors,
  fields: english.fields,
  actions: english.actions,
  summary: { title: english.summary.title, fields: english.summary },
  cancellation: english.confirmation,
  success: {
    ...english.success,
    ctas: [
      { ...reservation.success.ctas[0], label: english.success.call },
      { ...reservation.success.ctas[1], label: english.success.facebook },
      { ...reservation.success.ctas[2], label: english.success.another },
    ] satisfies SuccessCta[],
  },
};

export const reservationContent = { vi: reservation, en: reservationEn };
