# ADR 0014: Cache HTML tại Cloudflare và xoá cache sau deploy

> Trạng thái: Đề xuất · Cập nhật: 2026-12-18 · Liên quan: [Triển khai](../ops/deployment.md#65-cache-html-tại-cloudflare), [Kiến trúc](../architecture/ARCHITECTURE.md)

## Trạng thái

Đề xuất

## Ngày

- Đề xuất ngày 2026-12-18
- Người quyết định: chủ repo (`qkenn04`)

## Bối cảnh

HTML của thehot.vn trả `cf-cache-status: DYNAMIC`, nên mỗi lượt tải trang đi tới máy chủ gốc dù Next.js đã có HTML dựng sẵn. Đo ngày 2026-12-18 cho thấy TTFB (thời gian chờ byte đầu tiên) từ 0,73 đến 0,80 giây với HTML, so với khoảng 0,30 giây khi Cloudflare trả `HIT`. LCP (thời gian hiện phần nội dung lớn nhất) vượt ngưỡng ở 6/10 trang trong lượt đo Lighthouse.

## Các phương án đã cân nhắc

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| Giữ HTML ở máy chủ gốc | Quy trình deploy hiện tại đủ dùng | Mỗi lượt tải HTML chờ máy chủ gốc | Loại |
| Cache theo thời hạn cố định | Cấu hình đơn giản | HTML cũ có thể trỏ tới file JS đã bị xoá sau deploy, lịch sự kiện có thể cập nhật trễ | Loại |
| Cache theo `cache-control` và xoá cache sau deploy | Giữ thời hạn theo từng trang, lượt tải sau deploy lấy HTML mới | Cần credential và thêm một lần gọi API mỗi deploy | Chọn |

## Quyết định

- Cache Rule `thehot-html-cache` áp dụng cho GET trên `thehot.vn`, dùng `cache-control` của máy chủ gốc để xác định thời hạn. Khi thiếu header này, Cloudflare bỏ qua cache.
- Rule loại query chứa `_rsc` và header `rsc` để dữ liệu chuyển trang của Next.js đi riêng. Rule cũng loại `/api/` và `/_next/` để giữ cách xử lý hiện tại cho API và tài nguyên Next.js.
- Jenkins gọi Cloudflare Purge API với `purge_everything` ngay sau `Deploy`, trước `Notify search engines`. Bật rule sau khi stage purge chạy thành công trên Jenkins.

## Hệ quả

- Cloudflare có thể trả HTML đã lưu gần khách truy cập. Trang chủ giữ thời hạn theo header của máy chủ gốc (`s-maxage=300`).
- Mỗi lần purge xoá toàn bộ cache của zone, gồm cả ảnh, video và bản lưu theo query. Các lượt đầu sau purge phải lấy lại tài nguyên từ máy chủ gốc.
- Nếu purge lỗi, HTML cũ có thể trỏ tới file JS đã bị xoá. Build báo đỏ và Discord hướng dẫn bấm **Purge Everything**. Nếu rule gây lỗi khi khách chuyển trang, tắt rule trước rồi bấm **Purge Everything**.

## Điều kiện xem lại

Xem lại nếu HTML hoặc dữ liệu chuyển trang bị giữ sai, hoặc lượt tải về máy chủ gốc sau mỗi lần purge gây quá tải.

## Liên quan

- [Triển khai, mục 6.5](../ops/deployment.md#65-cache-html-tại-cloudflare)
- [ADR 0009: Báo máy tìm kiếm sau deploy](0009-notify-search-engines-after-deploy.md)

## Nguồn/bằng chứng

- Đo header, TTFB bằng curl và LCP bằng Lighthouse trên production ngày 2026-12-18.
- [Cloudflare Cache Rules](https://developers.cloudflare.com/cache/how-to/cache-rules/settings/) và [Purge Cached Content](https://developers.cloudflare.com/api/cache/methods/purge/).

## Lịch sử thay đổi

| Ngày | Thay đổi |
|---|---|
| 2026-12-18 | Tạo ADR ở trạng thái Đề xuất |
