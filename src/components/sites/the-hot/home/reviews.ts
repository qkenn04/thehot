export type Review = {
  quote: string;
  quoteEn: string;
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  source: "Google Maps" | "Facebook" | "TripAdvisor";
  month: string;
  href?: string;
};

export const homeReviews: readonly Review[] = [
  { quote: "nhân viên dth nhiệt tình, đồ ăn giá hợp lý, quẩy cùng bạn bè rất vui", quoteEn: "Lovely, enthusiastic staff, reasonably priced food, and so much fun partying with friends.", author: "Nhân T.", rating: 5, source: "Google Maps", month: "12/2026" },
  { quote: "Mình vừa trải nghiệm về, quán thức ăn ngon, có dj đánh nhạc vui vẻ lắm nha", quoteEn: "Just had a great time here. The food is good and there's a DJ playing, really fun.", author: "Phương T.", rating: 5, source: "Google Maps", month: "11/2026" },
  { quote: "Bar Beer hiếm hoi còn hoạt động ở Lâm Đồng, rộng rãi sôi động, đồ ăn ngon, giá rẻ", quoteEn: "A rare beer bar still going in Lâm Đồng. Spacious and lively, with good food and low prices.", author: "Hùng H.", rating: 5, source: "Google Maps", month: "09/2026" },
  { quote: "Không gian quán rộng rãi thoải mái không khí sôi động, mặc dù khách rất đông nhưng mà quán lên món rất là nhanh luôn", quoteEn: "The place is spacious and comfortable with a lively atmosphere. Even though it was packed, the food came out really fast.", author: "Trang T.", rating: 5, source: "Google Maps", month: "04/2026" },
  { quote: "Đồ ăn ngon, lên món nhanh, giá cả hợp lý. Nhân viên nhiệt tình, vui vẻ. Không gian thoải mái, rất thích hợp tụ tập bạn bè. Sẽ quay lại!", quoteEn: "Good food, quick service, reasonable prices. The staff are enthusiastic and cheerful. A comfortable space, great for getting together with friends. Will be back!", author: "Tấn T.", rating: 5, source: "Google Maps", month: "03/2026" },
  { quote: "Mình đi với gia đình đến quán, quán vừa sôi động vừa vui, đồ ăn ngon", quoteEn: "I came with my family. The place is both lively and fun, and the food is good.", author: "Loan B.", rating: 5, source: "Google Maps", month: "03/2026" },
];
