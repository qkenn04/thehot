# ADR 0013: Lấy sự kiện từ bài Instagram công khai

> Trạng thái: Đề xuất · Cập nhật: 2026-12-17 · Liên quan: [Mô hình dữ liệu](../architecture/data-model.md), [Vận hành worker](../../README.md#sự-kiện-tự-động)

## Trạng thái

Đề xuất

## Ngày

- Đề xuất ngày 2026-12-17
- Người quyết định: người duy trì web và chủ quán

## Bối cảnh

Lịch nhập tay cần sửa code và triển khai mỗi lần quán đăng sự kiện. Quyền của tài khoản Instagram Business hoặc Creator chưa có. Trang nhúng công khai hiển thị chú thích qua Chromium tại máy dev dùng mạng FPT. Cùng luồng trên VPS bị chuyển tới trang đăng nhập qua IP Contabo. Lần thử trước khi đổi lịch đọc được 12 bài trên máy dev.

## Các phương án đã cân nhắc

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| Chromium ẩn danh trên máy dev | Đọc được bài công khai qua IP nhà mạng, đặt giới hạn RAM riêng | Phụ thuộc máy dev và đường truyền, Meta vẫn có thể chặn | Chọn |
| API Instagram chính thức | Giao diện được Meta hỗ trợ, ít phụ thuộc giao diện trang | Cần tài khoản phù hợp và chủ quán cấp quyền | Xem lại khi có quyền |
| Nhập tay | Thông tin được soát trước khi đăng | Phải sửa code và triển khai khi lịch đổi | Giữ để bổ sung khi cần |

## Quyết định

Máy dev lên lịch chạy worker lúc 20:00 hằng ngày qua systemd user timer, có độ trễ ngẫu nhiên tối đa 10 phút, kể cả khi chạy bù một lịch đã lỡ sau lần bật timer đầu tiên. Nếu worker lỗi, systemd đợi 10 phút sau mỗi lần thất bại và cho tối đa 5 lượt khởi chạy trong 2 giờ, tính cả lượt đầu. Chính sách này áp dụng cho lỗi mạng và lỗi Instagram chuyển sang trang đăng nhập.

Docker Playwright 1.66.0 đọc tối đa 12 chú thích từ các trang nhúng. Bài có `#sukien` và một dòng `Ngày: dd/mm/yyyy` hợp lệ được đưa vào danh sách. Lần đọc thành công mới đồng bộ qua rsync và SSH. Ảnh lên trước, `events.json` lên sau, rồi dọn JPEG cũ. Web gắn thư mục chỉ đọc và dùng cùng schema. Lần đọc lỗi hoặc không đọc được bài nào giữ bản cũ trên VPS.

## Hệ quả

Web phục vụ bản gần nhất khi máy dev tắt hoặc mất mạng. Dữ liệu mới phụ thuộc lượt chạy hằng ngày và cache trang chủ năm phút. Việc thu thập tự động chịu điều khoản của Meta và có thể bị giới hạn. Image Playwright dùng dung lượng và RAM trên máy dev. Tên ảnh gắn với nội dung để ảnh mới và cũ cùng tồn tại trong lúc đồng bộ. Trang đã cache vẫn có thể trỏ tới ảnh vừa bị dọn sau khi JSON mới lên.

## Điều kiện xem lại

Khi chủ quán cấp quyền API, thay nguồn trong `scripts/events-worker/scrape.ts` bằng API chính thức. Giữ chung đầu vào cho parser và contract file. Mở lại quyết định nếu Meta chặn thường xuyên, trang nhúng đổi hoặc máy dev không đáp ứng được lịch.

## Liên quan

- [Cấu hình web và worker](../dev/configuration.md)
- [Schema file](../../src/lib/events/schema.ts)

## Nguồn/bằng chứng

- Thử ngày 2026-12-17 tại máy dev: trang nhúng của `DgzDgtzzgnn` trả chú thích và JPEG 1280×1600 qua `img.EmbeddedMediaImage`.
- Mã đọc nguồn tại [scrape.ts](../../scripts/events-worker/scrape.ts) và mã thay snapshot tại [run.ts](../../scripts/events-worker/run.ts).

## Lịch sử thay đổi

| Ngày | Thay đổi |
|---|---|
| 2026-12-17 | Tạo ADR ở trạng thái Đề xuất |
