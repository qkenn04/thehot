# Hiệu năng: số đo

> Trạng thái: Đang áp dụng · Cập nhật: 2026-12-25 · Liên quan: [Yêu cầu phi chức năng](../product/nfr.md), [Kiểm thử](testing.md), [ADR 0006](../adr/0006-prioritize-lcp-with-fetchpriority.md), [ADR 0008](../adr/0008-compress-hero-video-without-trimming.md)

Chỉ chứa số **đã đo**, kèm cách đo. Ngân sách (mục tiêu) nằm ở [yêu cầu phi chức năng](../product/nfr.md#2-hiệu-năng-core-web-vitals-trên-điện-thoại). Kế hoạch tối ưu chi tiết thuộc spec `003-performance`.

## 1. Cách đo

| Chỉ số (mã NFR) | Công cụ | Môi trường đo | Lệnh tái lập |
|---|---|---|---|
| PERF-01 LCP, PERF-02 CLS, PERF-03 TBT, PERF-04 điểm Performance; Speed Index, FCP | PageSpeed Insights (Lighthouse giả lập) | Chế độ Mobile: Moto G Power, Slow 4G | https://pagespeed.web.dev → `https://thehot.vn` → Mobile |
| PERF-03 INP, LCP và CLS của khách thật | Cloudflare Web Analytics (Core Web Vitals); Search Console → Core Web Vitals khi đủ lượt truy cập | Khách thật | Cloudflare dashboard → Analytics & Logs → Web Analytics |
| Dung lượng file | `ls -l`, DevTools → Network | Máy dev | `du -h public/videos/*` |
| Cache ở Cloudflare và trình duyệt | `curl -sI` cùng một URL hai lần, đọc `cache-control` và `cf-cache-status` | Máy cá nhân, không từ VPS | `curl -sI <URL> \| grep -iE '^(cache-control\|cf-cache-status)'` |
| Video hero (lab): thời điểm request video, MB nhận được trong 10 s và 30 s đầu, LCP, bản được chọn | Chromium chạy ngầm (Playwright, Chrome DevTools Protocol) trên máy dev | Image Docker build tại chỗ, không qua Cloudflare; giả lập Pixel 7 (hoặc máy tính 1440×900), DevTools Fast 4G (9 Mbps xuống, 1,5 Mbps lên, RTT 165 ms), CPU chậm 4× (điện thoại), tắt cache; trung vị 3 lần | Script ngoài repo; cách làm ở [PR #16](https://github.com/qkenn04/nokto-clone-v2/pull/16) |

Điều kiện chung: chạy PageSpeed 3 lần, lấy trung vị (lần đo mốc dưới đây là một lần chạy). Ghi kèm commit đang chạy trên production lúc đo. Máy dev chưa chạy Lighthouse (2026-10-15 đã chạy được Chromium chạy ngầm của Playwright sau khi tải thêm thư viện hệ thống, dùng cho số đo lab của video hero) và PageSpeed API hết lượt miễn phí, nên điểm PageSpeed đo qua giao diện web. Số lab không thay số PageSpeed: không có Cloudflare, mạng giả lập.

## 2. Kết quả mới nhất so với ngân sách

| Mã | Chỉ số | Ngân sách | Đo được | Ngày | Commit | Đạt |
|---|---|---|---|---|---|---|
| PERF-01 | LCP (Mobile, lab) | < 2,5 s | 2,9 s | 2026-10-14 | `7af5058` | không |
| PERF-02 | CLS | < 0,1 | 0 | 2026-10-14 | `7af5058` | có |
| PERF-03 | TBT (thay INP khi chưa có field data) | < 200 ms | 40 ms | 2026-10-14 | `7af5058` | có |
| PERF-04 | Điểm Performance (Mobile) | Không thấp hơn lần trước | 90 | 2026-10-14 | `7af5058` | mốc |

## 3. Lịch sử đo

| Ngày | Commit | Trang, thiết bị | Performance | LCP | CLS | TBT | Speed Index | Phần tử LCP | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|
| 2026-10-14 16:41 | `7af5058` | `/`, Mobile | 90 | 2,9 s | 0 | 40 ms | 5,6 s | Ảnh nền template `hero-backdrop.jpg` trong màn hình chờ | Mốc. FCP 1,7 s; Accessibility 100, Best Practices 96, SEO 100. LCP gồm TTFB 150 ms, chờ bắt đầu tải 550 ms, tải 710 ms, render 90 ms. Chẩn đoán: preload ảnh LCP không có `fetchpriority=high` |
| Chưa đo | `90f1882` (gồm PR #4, deploy ở build #16) | `/`, Mobile | Chưa đo | Chưa đo | Chưa đo | Chưa đo | Chưa đo | Chưa đo | Lần đo sau PR #4 ([ADR 0006](../adr/0006-prioritize-lcp-with-fetchpriority.md)): điền khi đo |
| Chưa đo | | `/`, Desktop | | | | | | | Mốc Desktop chưa đo |
| Chưa đo | | `/menu`, Mobile | | | | | | | Mốc `/menu` chưa đo |
| Chưa đo | `6c246e1` (cache xong, deploy ở build #19) | `/`, Mobile | Chưa đo | Chưa đo | Chưa đo | Chưa đo | Chưa đo | Chưa đo | Lần đo sau cache (003 phần C): điền khi đo. Header cache đã kiểm ở mục 4.1 |

### Đo cục bộ /beer-garden (PR #51)

`tools/score` chạy Lighthouse toàn trang ba lần ở cỡ điện thoại trên bản build production cục bộ. Bản `b73b9e1` đo TBT 449,5 ms, LCP 1.580,556 ms và CLS 0. Sau khi hoãn WebGL, các trung vị lần lượt là 25 ms, 1.581,034 ms và 0.

Trace Chrome chậm CPU 4× cho thấy hai lượt upload ảnh JPEG chiếm 78,1 ms và 83,1 ms trên main thread ở bản cũ. Bản sửa chỉ nạp renderer và khởi tạo WebGL khi carousel cách viewport tối đa 150 px. Sau khi cuộn đến carousel, tám ảnh được giải mã trước rồi upload mỗi ảnh ở một khung hình riêng. Phép đo mới ghi nhận mỗi lần upload mất 3,0 đến 5,9 ms.

### Gallery một ảnh trên mỗi thẻ (2026-12-17)

Carousel `/beer-garden` dùng DOM và `next/image`. Trình duyệt tải ảnh theo vị trí cuộn và giữ chỗ theo tỷ lệ 3/4. Motion xử lý kéo ngang và đưa thẻ về giữa. Đo lại bằng `tools/score` toàn trang, trung vị 3 lần ở cỡ điện thoại trên bản build production cục bộ: TBT 22 ms, LCP 1.581,182 ms, CLS 0.

### Âm thanh màn hình chờ trước V6 (2026-12-24)

`beer-open.v1.m4a` có 65.305 byte theo `wc -c`. Trình duyệt yêu cầu file với ưu tiên thấp sau khi màn hình chờ gắn vào trang. Chế độ giảm chuyển động và lần tải lại bỏ qua màn hình chờ đều bỏ qua request. Tổng dung lượng tải sau thay đổi chưa được đo lại.

### Tải lại sau màn hình chờ (2026-12-24)

Chrome, production build trên máy dev, mạng 1,6 Mbps với độ trễ 150 ms, tắt HTTP cache. CPU chậm 4 lần ở 390 px và giữ tốc độ gốc ở 1440 px. Trung vị của 3 lượt mỗi ô, từ lúc bắt đầu tải đến khung hình đầu tiên có nội dung và màn hình chờ đã biến mất hoàn toàn.

| Trang chủ | Lần đầu trước → sau | Tải lại trước → sau | Khung hình có màn hình chờ khi tải lại sau sửa |
|---|---:|---:|---:|
| 390 px | 4,443 → 4,429 s | 4,360 → 1,084 s | 0/3 lượt có màn hình chờ |
| 1440 px | 4,156 → 4,154 s | 4,095 → 1,140 s | 0/3 lượt có màn hình chờ |

CLS trung vị bằng 0 ở cả hai bản. Trong các lượt đo tại 1440 px, mỗi bản có một lượt vào lần đầu với CLS 0,0035. Tải lại và chuyển sang `/menu` hoặc `/en` trong cùng phiên đều bỏ qua yêu cầu âm thanh màn hình chờ.

### Intro V6 (2026-12-25)

Chrome headless, hai bản production cục bộ, màn 390 × 844 px ở DPR 3, CPU chậm 4 lần. Chạy xen kẽ ba lượt mỗi bản. Bật cờ GPU, trình duyệt không trả tên bộ dựng WebGL. FPS tính từ các lần gọi `requestAnimationFrame` trong lúc intro hoạt động.

| Bản | FPS từng lượt | FPS trung vị | LCP trung vị | CLS trung vị |
|---|---:|---:|---:|---:|
| Trước V6 (`9e44785`) | 49.65 / 50.21 / 50.26 | 50.21 | 316 ms | 0 |
| V6, sau sửa chiều rộng | 52.03 / 51.27 / 50.45 | 51.27 | 4328 ms | 0 |

Ảnh nền intro cũ là ứng viên LCP. Canvas V6 không được tính là ứng viên, nên LCP đo trên trang bên dưới. LCP lần đầu ghi nhận muộn hơn trong phép thử này. Đây là số đo cục bộ, chưa có số liệu từ thiết bị thật hay lần tải lại.

Cập nhật cột "Trạng thái" ở [yêu cầu phi chức năng](../product/nfr.md) sau mỗi lần đo.

## 4. Điểm nóng đã biết

Tính tới 2026-10-15.

| Chỗ | Triệu chứng | Đo bằng | Việc liên quan |
|---|---|---|---|
| Ảnh nền trong màn hình chờ (`Backdrop` trong `Preloader`) | Là phần tử LCP; file chỉ khoảng 17 KB (WebP w=640 q=55) nhưng chờ 550 ms mới bắt đầu tải | PageSpeed, mục LCP breakdown | PR #4: `fetchPriority="high"` ([ADR 0006](../adr/0006-prioritize-lcp-with-fetchpriority.md)) |
| Logo `logo.png` | PNG 640×479, 88,8 KB, tải nguyên bản (`unoptimized`, có preload) cho ô hiển thị khoảng 86 px trên điện thoại | `ls -l`; tải thử qua `/_next/image`: WebP w=128 10,9 KB, w=256 31,2 KB, w=384 57,8 KB, w=640 111,7 KB | PR #4: next/image với `sizes` đúng; điện thoại DPR 1,75 tải w=256 |
| Video hero | Trước PR #16: `main.mp4` 83,7 MB, H.264 1080×1920 khoảng 6,5 Mbps, không faststart, tải ngay khi trang mở. Từ PR #16: `main.v2.av1.mp4` 26,8 MB (AV1 1080×1920, khoảng 1,9 Mbps) và `main.v2.720.mp4` 31,5 MB (H.264 720×1280, khoảng 2,3 Mbps), cả hai 103 s, faststart, giữ track âm thanh 1,7 MB; chỉ tải sau sự kiện `load` và màn hình chờ. Còn lại: khi đã phát, Chrome tải trước nhanh hết đường truyền, nên MB trong 10 s đầu chỉ giảm khoảng 11% (mục 5) | `ffprobe`, thứ tự box MP4; đo lab (mục 1) | [ADR 0008](../adr/0008-compress-hero-video-without-trimming.md); 003-AC-03 chưa đạt |
| Video about và kitchen | about 11,5 MB (H.264) / 8,2 MB (AV1), 53 s; kitchen 9,1 / 5,1 MB, 22 s; đã faststart | `ffprobe` | Đã có bản AV1, chỉ tải trên màn hình lớn và khi không bật giảm chuyển động |
| Font | Ngoài 5 file được preload, CSS còn tải Be Vietnam Pro 500 và 600 (3 subset) khoảng 110 KiB; subset `latin-ext` tải vì ký tự tiếng Việt nằm ở cả hai unicode-range | PageSpeed | Không đổi ở PR #4 (mục 5) |
| Cache | Trước 2026-10-15: file trong `public/` trả `Cache-Control: public, max-age=0` nên Cloudflare hỏi lại máy chủ mỗi lần; `/_next/image` không được Cloudflare cache (`DYNAMIC`); bộ nhớ ảnh đã tối ưu mất sau mỗi lần deploy. **Đã sửa 2026-10-15** (mục 4.1) | `curl -sI`, header `cf-cache-status` | Spec `003-performance` phần C, D; header ở nginx thuộc repo infra (PR #7 của `qkenn04/infra-qkenn`); Cloudflare do chủ quán cài |
| Màn hình chờ | V6 chạy 2,6 s, tối đa một lần trong 24 giờ khi dùng được localStorage. Chỉ nạp script khi cần chạy và bỏ file âm thanh riêng | Speed Index 5,6 s ở mốc trước V6 (2026-10-14) | [Spec hiệu năng](../specs/003-performance/spec.md) |

### 4.1 Cache đã kiểm (2026-10-15)

Sau khi chủ quán cài Cloudflare (Browser Cache TTL = "Respect Existing Headers", Cache Rule "Cache Next images" cho `/_next/image`), repo infra thêm header cho `public/` (PR #7 của `qkenn04/infra-qkenn`) và PR #9 đặt `images.minimumCacheTTL` 7 ngày (`6c246e1`, build #19). Gọi `curl -sI` cùng một URL hai lần từ máy cá nhân, 2026-10-15 khoảng 00:52:

| Loại | URL thử | `cache-control` | `cf-cache-status` lần 1 → lần 2 |
|---|---|---|---|
| Tệp `public/` | `/sites/the-hot-beer-garden/images/logo.png` | `public, max-age=604800, stale-while-revalidate=86400` | `REVALIDATED` → `HIT` |
| Ảnh đã tối ưu | `/_next/image?url=%2Fsites%2Fthe-hot-beer-garden%2Fimages%2Flogo.png&w=256&q=75` | `public, max-age=604800, must-revalidate` | `MISS` → `HIT` |
| HTML | `/` | `s-maxage=31536000` (do Next.js gửi; Cloudflare không cache HTML) | `DYNAMIC` → `DYNAMIC` |

Đạt 003-AC-07. Thời hạn 7 ngày (không phải 1 năm) vì tên tệp chưa đổi theo nội dung; thay tệp mà giữ tên thì purge URL ([Triển khai, mục 6.4](../ops/deployment.md#64-thay-ảnh-hoặc-video-giữ-nguyên-tên)). Chưa đo PageSpeed sau thay đổi này (mục 3).

## 5. Thử nghiệm tối ưu

| Ngày | Giả thuyết | Thay đổi | Trước | Sau | Kết luận |
|---|---|---|---|---|---|
| 2026-10-14 | LCP chậm vì ảnh LCP được tải ở mức ưu tiên thấp, không phải vì file nặng | `Backdrop` dùng `loading="eager"` + `fetchPriority="high"` thay `preload` (PR #4, `3469ca1`) | LCP 2,9 s; chờ tải 550 ms | Chưa đo | Giữ (đã merge); xác nhận khi đo |
| 2026-10-14 | Logo tải to hơn cần ở mọi trang và tranh băng thông với ảnh LCP | Bỏ `unoptimized`, thêm `sizes` theo kích thước hiển thị, `fetchPriority="low"`, không preload (PR #4, `aff2609`, `9308df6`) | 88,8 KB PNG mỗi trang | 31,2 KB WebP (đo file, điện thoại DPR 1,75) | Giữ |
| 2026-10-14 | Bỏ subset font `latin-ext` để giảm byte | Phân tích (không merge): gỡ chồng lấn unicode-range giữa `latin-ext` và `vietnamese` | — | Sẽ lệch kerning khoảng 83 chỗ (thay đổi nhìn thấy được) | Bỏ; chỉ làm lại khi có duyệt thiết kế. Weight 500, 600 có dùng thật |
| 2026-10-15 | Ảnh và video tải lại từ máy chủ quá thường xuyên vì không được cache | Header 7 ngày cho `/videos`, `/images`, `/sites` (repo infra); Cloudflare Browser Cache TTL theo header + Cache Rule `/_next/image`; `images.minimumCacheTTL` 4 giờ → 7 ngày (PR #9) | `max-age=0` (tệp `public/`); `/_next/image` `DYNAMIC` | Lần hai `cf-cache-status: HIT` (mục 4.1); PageSpeed chưa đo | Giữ |
| 2026-10-15 | Bỏ track âm thanh của video hero giảm đáng kể dung lượng | Phân tích bằng `ffprobe` (không đổi file) | 83,7 MB | Track âm thanh AAC khoảng 129 kbps chỉ 1,7 MB (khoảng 2%) | Không bỏ: lợi ích nhỏ, chủ quán muốn giữ âm thanh ([ADR 0008](../adr/0008-compress-hero-video-without-trimming.md)) |
| 2026-10-15 | Video hero ít byte hơn và không tranh băng thông với lần tải đầu nếu encode AV1 + 720p faststart và chỉ gắn nguồn sau `load`, sau màn hình chờ | PR #16: AV1 CRF 48 (26,8 MB) + H.264 720p CRF 27 (31,5 MB); `HeroVideo` hoãn tải, chọn nguồn bằng `mediaCapabilities` (Chromium chạy ngầm báo `powerEfficient: false` nên điện thoại giả lập nhận bản 720p, máy tính nhận bản AV1). Đo lab (mục 1), điện thoại, trung vị 3 lần; trước = `0e639eb` | Request video đầu tiên 0,61 s; sự kiện `load` 2,38 s; video phát từ 2,25 s (từ giây 0, đoạn tối); MB trong 10 s đầu khoảng 8,6 (video 7,5); video trong 30 s đầu 28,3 MB; LCP 836 ms (ảnh nền màn hình chờ) | Request video 3,30 s (sau `load` 1,68 s và sau màn hình chờ 3,29 s); video phát từ 3,90 s (từ giây 2,25); MB trong 10 s đầu khoảng 7,6 (video 6,6; AV1 6,5); video trong 30 s đầu 16,0 MB; LCP 792 ms (cùng phần tử). Máy tính (Fast 4G, không chậm CPU): LCP 1 356 → 760 ms (phần tử LCP là poster) | Giữ. 10 s đầu chỉ giảm khoảng 11%, chưa đạt 003-AC-03 (giảm 70%); MB tính cả HTML, JS, CSS đã nén |
| 2026-10-15 | Poster của video hero `fetchPriority="low"` (như logo) để không tranh băng thông với ảnh LCP | Thử trong PR #16, không giữ: `loading="eager"` + `fetchPriority="low"` (React bỏ preload) so với `loading="eager"` (React tự thêm preload không `fetchpriority`) | Mặc định: LCP điện thoại 792 ms, máy tính 760 ms | `low`: LCP điện thoại 828 ms, máy tính 1 644 ms | Bỏ: giữ mặc định; trên điện thoại ảnh LCP vẫn là ảnh nền màn hình chờ |
