# Đặc tả sản phẩm: The Hot Beer Garden (thehot.vn)

> Trạng thái: Đang áp dụng · Cập nhật: 2026-12-25 · Liên quan: [Yêu cầu phi chức năng](nfr.md), [Thuật ngữ](glossary.md), [Kiến trúc](../architecture/ARCHITECTURE.md), [Mô hình dữ liệu nội dung](../architecture/data-model.md), [Mục lục ADR](../adr/README.md)

## 1. Tóm tắt một đoạn

https://thehot.vn là website chính thức của The Hot Beer Garden, một beer garden (quán nhậu, bia, nhạc) ở 28 Sương Nguyệt Ánh, P. Lâm Viên, Đà Lạt. Người dùng chính là khách đang tìm chỗ đi chơi buổi tối ở Đà Lạt, phần lớn mở trang trên điện thoại từ Google, Google Maps hoặc Facebook. Site giúp họ tìm thấy quán, xem không gian và menu kèm giá, rồi liên hệ chốt bàn qua hotline, Facebook/Messenger hoặc Zalo. Site là một ứng dụng Next.js, chạy ở domain chính `thehot.vn`, cho Google index từ 2026-10-14 ([ADR 0002](../adr/0002-use-thehot-vn-as-primary-domain.md), [ADR 0003](../adr/0003-allow-search-indexing.md)).

## 2. Bối cảnh và vấn đề

Tính tới 2026-10-14:

| Hiện trạng | Vấn đề | Bằng chứng |
|---|---|---|
| Trước 2026-10-14 site chạy ở `thehot.k2-tech.dev` và gửi `X-Robots-Tag: noindex` | Google không index nên khách không tìm thấy site | [ADR 0002](../adr/0002-use-thehot-vn-as-primary-domain.md), [ADR 0003](../adr/0003-allow-search-indexing.md); commit `7af5058` |
| Sitemap viết tay, `lastmod` gõ cứng, thiếu `/terms` | Google nhận ngày sai, bỏ sót trang thông tin đặt bàn | Đã sửa ở PR #3 ([ADR 0004](../adr/0004-automate-sitemap-from-page-config-and-git.md)) |
| Tiêu đề trang chủ chỉ là slogan | Không chứa từ khách tìm ("quán nhậu", "bia lạnh", "Đà Lạt") | Đã sửa ở PR #5 ([ADR 0005](../adr/0005-separate-search-titles-from-headings.md)) |
| LCP trên điện thoại 2,9 s (PageSpeed Mobile, 2026-10-14) | Vượt ngưỡng "tốt" 2,5 s của Core Web Vitals | [Số đo](../dev/perf.md); PR #4 ([ADR 0006](../adr/0006-prioritize-lcp-with-fetchpriority.md)) |
| Video đầu trang chủ nặng khoảng 80 MB | Tốn dữ liệu di động của khách | Sửa ở PR #16: bản AV1 26,8 MB hoặc H.264 720p 31,5 MB, chỉ tải sau khi trang tải xong và qua màn hình chờ ([ADR 0008](../adr/0008-compress-hero-video-without-trimming.md)) |
| Google Maps ghi giờ mở cửa 16:30–00:00, site ghi "từ 17:30" (đã sửa 2026-11-07: site ghi 16:30 – 24:00) | Thông tin quán không nhất quán, ảnh hưởng SEO địa phương và lòng tin của khách | Mục 10, câu hỏi 1 |
| Chưa có công cụ đo lượt truy cập ngoài Cloudflare Web Analytics | Không biết khách đến từ đâu, bấm liên hệ bao nhiêu | [ADR 0007](../adr/0007-use-umami-and-consent-gated-ga4.md) |

## 3. Người dùng

| Ai | Làm gì với hệ thống | Cần gì | Không được làm gì |
|---|---|---|---|
| Khách (hội bạn đi chơi tối ở Đà Lạt, theo nội dung site; nhóm khách chính xác: Chưa xác định — cần chủ quán xác nhận) | Tìm quán, xem menu và giá, xem không gian, sự kiện; bấm gọi, nhắn, đặt bàn | Trang nhanh trên điện thoại; giờ, địa chỉ, giá đúng; liên hệ được bằng một chạm | Không có thao tác ghi nào: site không nhận hay lưu dữ liệu của khách |
| Chủ quán, người quản lý | Cung cấp nội dung (menu, ảnh, lịch sự kiện), duyệt thay đổi giao diện và nội dung; quản lý Google Business Profile, Search Console, zone Cloudflare | Thay đổi được duyệt trước khi lên site; số liệu khách truy cập | Sửa nội dung trực tiếp trên máy chủ (nội dung nằm trong code, đi qua PR) |
| Người phát triển, agent AI | Sửa code và nội dung qua PR vào `main` | [AGENTS.md](../../AGENTS.md), tài liệu này, CI xanh | Push thẳng `main` khi chưa review; đưa chi tiết hạ tầng riêng vào repo công khai |
| Người vận hành | Theo dõi Jenkins, deploy, rollback ([Triển khai](../ops/deployment.md)) | Runbook rõ, thông báo khi build hoặc deploy hỏng | Sửa máy chủ ngoài `qkenn04/infra-qkenn` |
| Máy tìm kiếm (Googlebot, Bingbot) | Đọc `robots.txt`, `sitemap.xml`, HTML, JSON-LD | Trang index được, dữ liệu cấu trúc khớp nội dung hiển thị | — |

## 4. Mục tiêu

| # | Mục tiêu | Cách đo | Trạng thái (2026-10-15) |
|---|---|---|---|
| G1 | Khách tìm thấy site khi tìm tên quán và các cụm như "quán nhậu Đà Lạt", "beer garden Đà Lạt" | Search Console: mọi trang trong sitemap được index; truy vấn tên quán ra `thehot.vn` | Đã gửi sitemap và yêu cầu index; `/` đã được index. Tìm tên quán: `thehot.vn/about` đứng thứ 4, sau Instagram, TripAdvisor, Facebook ([002, xếp hạng khi tìm tên quán](../specs/002-onpage-seo/tasks.md#xếp-hạng-khi-tìm-tên-quán)) |
| G2 | Khách xem được menu và giá đúng (đã gồm VAT) | `/menu` (sách lật, hai tab: "Món ăn chơi" 10 trang, "Premium" 12 trang) và `/menu/list` (bảng giá, cùng hai tab) khớp menu giấy; kiểm tay mỗi lần đổi menu | Đạt theo menu tháng 9/2026; menu Premium thêm 2026-10-15 (PR chờ duyệt), còn câu hỏi về đơn vị giá đồ uống và vài tên món ([Q16–Q24](../plan/tasks.md#câu-hỏi-chờ-chủ-quán)) |
| G3 | Khách liên hệ chốt bàn bằng một chạm từ mọi trang | Nút liên hệ nổi (Messenger, Facebook, Zalo, Gọi) và nút Đặt bàn trên mọi trang; sau khi có analytics: sự kiện `contact_click` | Đạt (kiểm tay); chưa đo được |
| G4 | Tên, địa chỉ, hotline, giờ mở cửa giống nhau ở site, JSON-LD và Google Business Profile | Kiểm tay; Rich Results Test | Chưa đạt: giờ mở cửa lệch Google Maps (mục 10) |
| G5 | Trang nhanh trên điện thoại | Ngân sách PERF ở [yêu cầu phi chức năng](nfr.md) | Chưa đạt: LCP 2,9 s trước PR #4; số sau PR #4 chưa đo |
| G6 | Biết khách đến từ đâu và bao nhiêu người bấm liên hệ | Umami và GA4 theo [ADR 0007](../adr/0007-use-umami-and-consent-gated-ga4.md) | Umami chạy từ 2026-10-15 (PR #13, #14); GA4 chưa triển khai |
| G7 | Cho khách thấy không gian và chương trình của quán | Gallery và dòng sự kiện ở trang chủ; sự kiện có lịch thật thay cho chương trình minh hoạ | Ba sự kiện có lịch thật (10/10, 16/10, 17/10/2026; hai sự kiện sau bỏ nhãn minh hoạ ở PR #8); hai chương trình còn là minh hoạ (`illustrative: true`) |

## 5. Không làm

| # | Không làm | Vì sao | Nếu sau này cần |
|---|---|---|---|
| NG1 | Đặt món, giao hàng hay thanh toán trực tuyến | Quán phục vụ tại chỗ; thanh toán kéo theo dữ liệu thẻ, bảo mật và pháp lý | ADR mới và spec riêng |
| NG2 | Tự động chốt bàn, gửi thư cho khách hoặc lưu vào cơ sở dữ liệu | Quán nhận yêu cầu qua email rồi gọi khách để xác nhận |
| NG3 | Tài khoản người dùng, đăng nhập, trang quản trị nội dung (CMS) | Nội dung ít đổi và đi qua PR; không có tài khoản thì không có bề mặt tấn công đăng nhập | ADR mới |
| NG4 | Đăng lịch sự kiện bịa, hoặc dữ liệu cấu trúc (JSON-LD) không khớp nội dung hiển thị | Sai sự thật với khách; Google có thể phạt dữ liệu cấu trúc gây hiểu nhầm. Schema `Event` chỉ thêm khi có lịch thật | Có lịch thật từ chủ quán |

## 6. Phạm vi hiện tại

| Nhóm | Trang hoặc tính năng | Tài liệu |
|---|---|---|
| Trang chủ | `/`: video hero, slogan, gallery ảnh quán, dòng sự kiện | [Mô hình dữ liệu](../architecture/data-model.md) |
| Menu | `/menu` (sách lật, tab "Món ăn chơi" 10 trang và tab "Premium" 12 trang ảnh menu), `/menu/list` (bảng giá theo nhóm món, cùng hai tab; món Premium có tên tiếng Anh, tìm theo tên có dấu hoặc không dấu và lọc món cay hoặc món no bụng); `/the-hot/menu` chuyển hướng 308 về `/menu` | [Mô hình dữ liệu](../architecture/data-model.md#52-menu) |
| Quán nhậu Đà Lạt | `/beer-garden`: thông tin quán, gallery 7 ảnh, chỗ ngồi và sân khấu, đường đi, gợi ý gọi món theo nhóm, ước tính tiền bàn (giá lấy từ dữ liệu menu), bài đọc thêm, món và combo nổi bật, giá bia, sự kiện sắp tới, hỏi đáp và đặt bàn. Có liên kết ở chân trang | [Quy ước route](../dev/frontend.md) |
| Hỏi đáp | `/faq` (tiếng Việt) và `/en/faq` (tiếng Anh). Cả hai trả 200, có trong sitemap và liên kết qua nút VI/EN. URL tiếng Việt cũ chuyển hướng 301 về `/faq` | [Quy ước route](../dev/frontend.md) |
| Blog | `/blog` và `/en/blog` có danh sách riêng theo ngôn ngữ, xếp bài mới đăng lên đầu. Bài có ví dụ mức chi dùng giá từ menu. Bài tiếng Anh có nút xem menu và đặt bàn. | G2 |
| Giới thiệu, đặt bàn | `/about`, `/reservation` (form 3 bước, gửi email cho quán), `/terms` ("Thông tin đặt bàn": địa chỉ, giờ, cách đặt), `/privacy` | NG2 |
| Liên hệ | Nút liên hệ nổi và nút Đặt bàn trên mọi trang | G3 |
| SEO | Sitemap tự động, tiêu đề và mô tả cho tìm kiếm, ảnh chia sẻ, JSON-LD `Restaurant` | Spec `001-sitemap-automation`, `002-onpage-seo` |
| Hiệu năng | Core Web Vitals trên điện thoại, video hero | Spec `003-performance` |
| Đo lường | Umami, GA4 sau đồng ý | Spec `004-analytics` |

Spec của từng tính năng:

- [001 Sitemap tự động](../specs/001-sitemap-automation/) · [002 SEO trên trang](../specs/002-onpage-seo/) · [003 Hiệu năng](../specs/003-performance/) · [004 Analytics](../specs/004-analytics/)
- Thứ tự làm: [Lộ trình](../plan/roadmap.md); trạng thái: [Tiến độ](../plan/progress.md)

## 7. Tiêu chí nghiệm thu cấp sản phẩm

Form đặt bàn tắt các khung giờ đã đến hoặc đã qua theo giờ Việt Nam và bỏ giờ đã chọn nếu đổi ngày khiến khung giờ đó không còn hợp lệ. Form dùng một ô Họ tên. Khách có thể bấm số hotline khi chọn 8 khách hoặc khi gửi yêu cầu thất bại. Khi chuyển bước hoặc cuộn đến ô báo lỗi, form chừa khoảng trống phía trên để nút Menu không che nội dung.

`POST /api/reservation` nhận JSON tối đa 4096 byte từ đúng Origin. `date` dạng YYYY-MM-DD từ hôm nay theo giờ Việt Nam, `time` theo khung nửa giờ từ 16:30 đến 21:00 và không được là giờ đã qua theo giờ Việt Nam, `guests` là số nguyên 1–8. `name` bắt buộc, không chỉ khoảng trắng và tối đa 100 ký tự. `phone` bắt buộc, sau khi bỏ khoảng trắng, chấm, gạch ngang và ngoặc tròn phải là số Việt Nam 10–11 chữ số hoặc số quốc tế 8–15 chữ số theo định dạng hỗ trợ. Có thể bỏ `email` và `notes` (tối đa 500 ký tự ghi chú).

API trả 202 khi SMTP nhận thư, 400 khi dữ liệu sai, 403 khi Origin sai, 413 khi vượt kích thước, 429 khi hết 5 lượt mỗi IP trong một giờ, 502 khi gửi lỗi hoặc quá 10 giây, 503 khi thiếu cấu hình.

| # | Tiêu chí | Kiểm bằng |
|---|---|---|
| AC-01 | 8 trang (`/`, `/menu`, `/menu/list`, `/beer-garden`, `/about`, `/reservation`, `/terms`, `/privacy`) và `/sitemap.xml` trả 200; đường dẫn lạ trả 404 | `ci/smoke-test.sh`, mỗi build trên Jenkins |
| AC-02 | `/sitemap.xml` liệt kê đúng các trang trong `seo/sitemap-pages.json`; mỗi URL có `<lastmod>`; mọi `<loc>` và `<image:loc>` trả 200 trên đúng domain | `npm run check:sitemap` (bước Check) và `ci/smoke-test.sh` |
| AC-03 | Trang trong sitemap cho phép index và có đúng một canonical trỏ về chính nó. Trang 404 có một thẻ robots `noindex` và không có canonical | `curl -sI https://thehot.vn/` và xem nguồn trang; Search Console, URL Inspection |
| AC-04 | Tên, địa chỉ, hotline, giờ mở cửa giống nhau ở footer, `/terms`, JSON-LD và Google Business Profile | Kiểm tay; https://search.google.com/test/rich-results |
| AC-05 | Mọi trang có nút liên hệ nhanh (Messenger, Facebook, Zalo, Gọi) và nút Đặt bàn, không che nội dung chính trên điện thoại | Kiểm tay trên điện thoại thật |
| AC-06 | Form chặn khung giờ không còn hợp lệ và số điện thoại sai định dạng. Chỉ khi khách bấm gửi và SMTP nhận yêu cầu thì hiện thành công. Quán nhận đủ thông tin trong một phút, lỗi gửi hiện link gọi hotline, cùng IP gửi lần thứ 6 trong một giờ bị chặn | Mailpit, `npm test`, kiểm form trên cả hai ngôn ngữ, kiểm hộp thư sau deploy |
| AC-07 | Ngân sách PERF-01 đến PERF-03 đạt trên PageSpeed Mobile của trang chủ | [Số đo](../dev/perf.md) |
| AC-08 | Sự kiện từ Instagram lấy tên từ dòng nội dung đầu tiên của bài đăng. Bài cần có ngày hợp lệ trong 60 ngày tính từ ngày đăng. Cùng ngày Việt Nam, thẻ giữ tiêu đề và lịch nhập tay, kèm poster và link Instagram. | `npm run test -- scripts/events-worker/scrape.test.ts src/lib/events/get-events.test.ts` |
| AC-09 | Gallery `/beer-garden` có 7 thẻ chạy vòng, thẻ đang chọn luôn dừng giữa trang. Kéo ngang để đổi thẻ, vuốt dọc để cuộn trang. Có thể mở ảnh bằng Enter và đóng bằng Escape | Kiểm bằng Chrome với chuột, cảm ứng giả lập và bàn phím |
| AC-10 | Hai danh sách blog đưa bài mới nhất lên đầu theo ngày đăng. Bài cùng ngày giữ thứ tự khai báo trong danh mục | `npm test` kiểm URL và thứ tự cho cả hai ngôn ngữ |
| AC-11 | Trên màn rất rộng, nội dung trang chủ và bố cục chia đôi có giới hạn bề rộng. Từ 2400px, logo trang trong thẳng hàng với logo trang chủ, riêng menu sách lật giữ logo sát mép trái | Đo vị trí ở 3400px, 2400px và 2399px theo [quy ước front-end](../dev/frontend.md) |
| AC-12 | Trang 404 có đĩa than quay ở số 0, nút Về trang chủ và hai ô Thực đơn, Sự kiện. Thanh nổi có nút Đặt bàn. Đĩa đứng yên khi thiết bị bật chế độ giảm chuyển động | Mở `/xyz` và `/en/xyz`, thử các liên kết và bật chế độ giảm chuyển động |
| AC-13 | Trang hỏi đáp có 13 câu ở mỗi ngôn ngữ. Giá, số bia, mức chi và giới hạn đặt bàn khớp dữ liệu của website. JSON-LD `FAQPage` dùng cùng nội dung với trang | `npm test` trên phần hỏi đáp |
| AC-14 | Liên kết trong đoạn giới thiệu trang chủ và trong câu trả lời dẫn đến trang cùng ngôn ngữ | Mở `/`, `/en`, `/faq` và `/en/faq`, kiểm các liên kết mới trả 200 và không tràn ngang ở 390, 820 và 1440 px |
| AC-15 | Trang bảo mật ghi ngày 25 tháng 12, 2026 và giải thích trình duyệt giữ thời điểm phát gần nhất của phần giới thiệu logo và tiếng cụng ly để mỗi thứ chỉ phát một lần trong 24 giờ. Chữ về cookie khớp cấu hình Google Analytics ở cả hai ngôn ngữ | `npm test -- src/components/sites/nokto/legal/content.test.ts` |
| AC-16 | Khi trình duyệt cho phép, nút Đặt bàn trên hero phát tiếng cụng ly và sủi bọt khi rê chuột hoặc chạm. Nếu lưu được mốc thì chỉ phát một lần mỗi 24 giờ. Chạm vẫn mở trang đặt bàn và tiếng tiếp tục phát. Bật giảm chuyển động thì im tiếng | Kiểm trong Chrome với rê chuột, chạm, tải lại trong 24 giờ và giảm chuyển động |
| AC-17 | Tìm món theo tiền tố từng từ, hỗ trợ bỏ dấu, tìm cả tên tiếng Việt và tiếng Anh ở bản tiếng Anh. Kết quả có thể dùng chung với bộ lọc món cay hoặc món no bụng | `npm test -- src/components/sites/nokto/menu/menuSearch.test.ts` và kiểm hai bản bảng giá trên trình duyệt |
| AC-18 | Trang sự kiện khai JSON-LD từ các sự kiện sắp tới hoặc đang diễn ra có giờ hợp lệ và cùng ngôn ngữ với trang | So dữ liệu Event trong HTML của `/events` và `/en/events` với danh sách đang hiển thị |

## 8. Definition of Done

Một thay đổi được coi là xong khi:

1. Đi qua PR vào `main`; `npm run check` xanh trên máy; Jenkins chạy hết Sitemap dates, Check, Build, Smoke test, Push, Sitemap snapshot, Deploy (stage Notify search engines vàng không chặn việc xong, nhưng phải đọc dòng cảnh báo).
2. Thay đổi nội dung hoặc giao diện mà khách thấy đã được chủ quán (hoặc người được giao) duyệt trước khi merge.
3. Tài liệu cập nhật trong cùng PR theo [Definition of Done cho tài liệu](../README.md#definition-of-done-cho-tài-liệu).
4. Không làm hỏng ngân sách trong [yêu cầu phi chức năng](nfr.md); thay đổi nhắm vào hiệu năng có số đo trước và sau ở [dev/perf.md](../dev/perf.md).
5. Đã kiểm trên https://thehot.vn sau deploy (trang liên quan, sitemap nếu đổi trang); có đường lùi đã biết ([Triển khai, mục Rollback](../ops/deployment.md#7-rollback)).
6. Thông tin kinh doanh mới (giờ, giá, sự kiện) có nguồn từ chủ quán; chưa có nguồn thì không đưa lên site.

## 9. Tín hiệu nên dừng hoặc thu hẹp

| Tín hiệu | Phản ứng |
|---|---|
| Một thay đổi làm LCP hoặc CLS trên điện thoại xấu đi so với lần đo trước | Revert hoặc sửa trước khi làm tiếp; ghi số vào [dev/perf.md](../dev/perf.md) |
| Search Console báo trang bị loại khỏi index hoặc lỗi dữ liệu cấu trúc | Dừng thay đổi SEO khác, xử lý lỗi trước |
| Thông tin trên site lệch với thông tin quán xác nhận | Sửa site ngay (đi qua PR), cập nhật Google Business Profile cùng lúc |

## 10. Câu hỏi mở

1. Giờ mở cửa đúng là 16:30 (Google Maps) hay 17:30 (site)? **Trả lời 2026-11-07: 16:30 – 24:00, mọi ngày.** Ảnh hưởng: G4, AC-04, JSON-LD `openingHoursSpecification`, khung giờ trong form đặt bàn.
2. Quán có nhạc sống mỗi tối, chỉ cuối tuần, hay chỉ DJ/playlist? Chưa xác định — cần chủ quán xác nhận. Ảnh hưởng: nội dung SEO, thuộc tính Google Business Profile.
3. Khoảng giá phổ biến (`priceRange`)? **Trả lời 2026-11-07: 100.000 – 300.000 ₫ mỗi khách.**
4. Lịch sự kiện thật thay cho 4 chương trình minh hoạ ở trang chủ? Chưa xác định — cần chủ quán xác nhận. Ảnh hưởng: G7, NG4.
5. Thay ảnh nền `hero-backdrop.jpg` bằng ảnh của quán hay gradient CSS, và khi nào? Chủ quán chọn giữ tạm ([ADR 0003](../adr/0003-allow-search-indexing.md)); thời hạn thay: Chưa xác định — cần chủ quán xác nhận.
6. Đoạn video hero dùng lâu dài? Chưa xác định — cần chủ quán xác nhận (hiện giữ đủ 103 s). Trên điện thoại: vẫn phát video, hoãn tải (chủ quán, 2026-10-15; [ADR 0008](../adr/0008-compress-hero-video-without-trimming.md)).
7. Site có cần bản tiếng Anh cho khách du lịch không? Có, bản tiếng Anh ở /en, duyệt 2026-12-21.

## Lịch sử thay đổi

| Ngày | Thay đổi |
|---|---|
| 2026-10-14 | Tạo từ docs-template, điền theo hiện trạng site và các kế hoạch SEO, sitemap, hiệu năng, analytics ngày 2026-10-14 |
| 2026-10-15 | Cập nhật trạng thái G1 (tình trạng tìm tên quán) và G7 (sự kiện 16/10, 17/10 là thật) |
| 2026-10-15 | Menu có hai tab "Món ăn chơi" và "Premium" ở sách lật và bảng giá (G2, mục 6) |
| 2026-10-15 | Video hero: điện thoại vẫn phát, hoãn tải; bản AV1 + 720p (câu hỏi 6, PR #16) |
