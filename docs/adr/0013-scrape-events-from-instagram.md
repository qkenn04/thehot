# ADR 0013: Lấy sự kiện từ Instagram bằng Chrome đã đăng nhập

> Trạng thái: Đề xuất · Cập nhật: 2026-12-23 · Liên quan: [Mô hình dữ liệu](../architecture/data-model.md), [Vận hành worker](../../README.md#sự-kiện-tự-động)

## Bối cảnh

Lịch nhập tay cần triển khai lại khi có sự kiện mới. Quyền API của tài khoản Instagram Business hoặc Creator chưa có. Worker ban đầu đọc trang nhúng bằng Chromium ẩn danh trong Docker. Bài 19/12 (`DhFfnZsTRll`) chỉ xuất hiện trong danh sách sau khi đăng nhập. Trang bài có nội dung, còn trang nhúng trống. Caption thực tế cũng thiếu dòng ngày và hashtag mà parser cũ bắt buộc.

## Các phương án đã cân nhắc

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| Chromium ẩn danh đọc trang nhúng | Dễ cô lập phiên chạy | Bỏ sót bài giới hạn tuổi | Thay thế |
| Chrome riêng đã đăng nhập trên máy dev | Đọc trang bài qua phiên thông thường và dùng keyring của desktop | Phụ thuộc phiên, giao diện Instagram và quyền truy cập tự động | Chọn |
| API chính thức | Giao diện do Meta hỗ trợ | Cần tài khoản phù hợp và chủ quán cấp quyền | Xem lại khi có quyền |
| Nhập tay | Có người xác minh dữ liệu | Cần triển khai khi lịch đổi | Giữ để bổ sung |

## Quyết định

Chrome chạy headless trên host với profile đăng nhập riêng và GNOME Keyring, theo mẫu [ADR 0010](0010-check-rich-results-with-signed-in-chrome.md). Worker lấy tối đa 12 bài ảnh, đọc caption, thời điểm đăng và poster trên trang riêng của bài. Worker suy ngày hợp lệ từ caption trong khoảng 60 ngày kể từ ngày đăng. Thẻ trùng ngày dùng lịch nhập tay và poster, caption, link từ Instagram.

Timer systemd user giữ lịch 20:00 hằng ngày, độ trễ tối đa 10 phút và chạy bù lịch đã lỡ. Mỗi lượt có giới hạn `MemoryMax=1536M` (lần chạy thật ngày 22/12/2026 dùng tối đa 854 MB với Chrome). Đọc thành công thì rsync ảnh và JSON trang chủ, dọn JPEG cũ trong `images/`, rồi gửi ảnh và JSON của kho theo tháng. Poster của kho được giữ để phục hồi và đọc lại các tháng cũ. Trang đăng nhập, yêu cầu xác minh, giới hạn tuổi hoặc bảy ngày liên tiếp đọc được bài nhưng không nhận sự kiện dẫn tới thông báo desktop qua `OnFailure` và giữ bản trên VPS.

Trang chủ tiếng Việt và tiếng Anh render theo từng request. `connection()` hoãn việc đọc `events.json` đến lúc có request. Vùng sự kiện và JSON-LD dùng cùng dữ liệu rồi được gửi qua `Suspense` trong response HTML. Request đầu sau deploy hoặc sau khi worker đồng bộ nhận dữ liệu đang có trên server.

Kho sự kiện dùng ngày Việt Nam để gộp bài. Ngày đã qua giữ nguyên, ngày hiện tại và ngày tương lai có thể nhận poster, caption và link mới. Bài thiếu ngày đủ rõ được lưu vào danh sách cần xem trên máy dev. Các trang sự kiện và sitemap tháng đọc kho theo request. Cách sửa, ẩn và phục hồi nằm trong [hướng dẫn vận hành](../../README.md#sự-kiện-tự-động).

## Hệ quả

- Phiên Instagram là tài sản cần bảo vệ. Lộ profile hay máy dev có thể khiến người khác dùng quyền của tài khoản. Dùng tài khoản ít quyền và quản lý phiên đăng nhập như [T12](../security/threat-model.md#33-bảng-đe-doạ).
- Meta yêu cầu sự cho phép rõ ràng cho việc thu thập hoặc truy cập tự động, kể cả sau khi đăng nhập. Meta có thể hạn chế tài khoản. Người vận hành cần xác nhận quyền trước khi bật lịch. Worker dừng khi Instagram yêu cầu đăng nhập hoặc xác minh. [Điều khoản Instagram](https://help.instagram.com/581066165581870), [Hạn chế tài khoản do thu thập tự động](https://help.instagram.com/740480200552298/)
- Lượt chạy phụ thuộc vào keyring đã mở và phiên desktop để hiện thông báo. Giao diện Instagram có thể thay đổi. Trang Beer Garden dùng ISR 300 giây nên có thể còn trỏ tới ảnh cũ đã được dọn.

## Điều kiện xem lại

Khi chủ quán cấp quyền API, thay nguồn tại [scrape.ts](../../scripts/events-worker/scrape.ts) và giữ contract dữ liệu. Xem lại nếu Meta hạn chế truy cập, giao diện đổi hoặc máy dev không đáp ứng lịch.

## Lịch sử thay đổi

| Ngày | Thay đổi |
|---|---|
| 2026-12-17 | Đề xuất đọc trang nhúng bằng Chromium |
| 2026-12-22 | Đổi đề xuất sang Chrome trên host, đọc trang bài bằng phiên đăng nhập |
| 2026-12-23 | Đọc dữ liệu sự kiện theo từng request trang chủ |
