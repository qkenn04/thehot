# ADR 0013: Lấy sự kiện từ bài Instagram công khai

> Trạng thái: Đề xuất · Cập nhật: 2026-12-17 · Liên quan: [Mô hình dữ liệu](../architecture/data-model.md), [Vận hành worker](../../README.md#instagram-events-worker)

## Trạng thái

Đề xuất

## Ngày

- Đề xuất ngày 2026-12-17
- Người quyết định: người duy trì web và chủ quán

## Bối cảnh

Lịch nhập tay cần sửa code và triển khai mỗi lần quán đăng sự kiện. Quyền của tài khoản Instagram Business hoặc Creator chưa có. Trang nhúng công khai của từng bài hiển thị chú thích đầy đủ qua Chromium trong lần thử tại máy dev.

## Các phương án đã cân nhắc

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| Chromium ẩn danh trong worker riêng | Đọc được bài công khai, đặt giới hạn RAM riêng | Trang có thể đổi, Meta có thể chặn theo IP | Chọn |
| API Instagram chính thức | Giao diện được Meta hỗ trợ, ít phụ thuộc giao diện trang | Cần tài khoản phù hợp và chủ quán cấp quyền | Xem lại khi có quyền |
| Nhập tay | Thông tin được soát trước khi đăng | Phải sửa code và triển khai khi lịch đổi | Giữ để bổ sung khi cần |

## Quyết định

Worker dùng Playwright 1.66.0 để mở hồ sơ và đọc tối đa 12 chú thích từ các trang nhúng ẩn danh mỗi giờ. Bài có `#sukien` và một dòng `Ngày: dd/mm/yyyy` hợp lệ được đưa vào danh sách. Worker ghi JPEG trước và đổi tên file JSON tạm sau khi hoàn tất. Web dùng cùng schema để đọc tập tin mới. Nếu lần đọc Instagram thất bại, worker giữ bản cũ.

## Hệ quả

Web và worker có thể chạy độc lập. Dữ liệu sự kiện đến trang với độ trễ của chu kỳ worker và cache trang chủ. Việc thu thập tự động chịu điều khoản của Meta và có thể bị giới hạn bất cứ lúc nào. Image Playwright cần thêm dung lượng và RAM. File ảnh có tên gắn với nội dung để bản cache trang cũ vẫn đọc được ảnh trước đó. Các ảnh cũ được giữ trên volume.

## Điều kiện xem lại

Khi chủ quán cấp quyền API, thay nguồn trong `scripts/events-worker/scrape.ts` bằng API chính thức. Giữ chung đầu vào cho parser và contract file. Mở lại quyết định nếu Meta chặn thường xuyên, trang nhúng đổi hoặc volume tăng vượt khả năng lưu trữ.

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
