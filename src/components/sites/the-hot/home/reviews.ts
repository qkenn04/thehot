export type Review = {
  quote: string;
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  source: "Google Maps" | "Facebook" | "TripAdvisor";
  month: string;
  href?: string;
};

export const homeReviews: readonly Review[] = [
  { quote: "nhân viên dth nhiệt tình, đồ ăn giá hợp lý, quẩy cùng bạn bè rất vui", author: "Nhân T.", rating: 5, source: "Google Maps", month: "12/2026" },
  { quote: "Mình vừa trải nghiệm về, quán thức ăn ngon, có dj đánh nhạc vui vẻ lắm nha", author: "Phương T.", rating: 5, source: "Google Maps", month: "11/2026" },
  { quote: "Bar Beer hiếm hoi còn hoạt động ở Lâm Đồng, rộng rãi sôi động, đồ ăn ngon, giá rẻ", author: "Hùng H.", rating: 5, source: "Google Maps", month: "09/2026" },
  { quote: "Không gian quán rộng rãi thoải mái không khí sôi động, mặc dù khách rất đông nhưng mà quán lên món rất là nhanh luôn", author: "Trang T.", rating: 5, source: "Google Maps", month: "04/2026" },
  { quote: "Đồ ăn ngon, lên món nhanh, giá cả hợp lý. Nhân viên nhiệt tình, vui vẻ. Không gian thoải mái, rất thích hợp tụ tập bạn bè. Sẽ quay lại!", author: "Tấn T.", rating: 5, source: "Google Maps", month: "03/2026" },
  { quote: "Mình đi với gia đình đến quán, quán vừa sôi động vừa vui, đồ ăn ngon", author: "Loan B.", rating: 5, source: "Google Maps", month: "03/2026" },
];
