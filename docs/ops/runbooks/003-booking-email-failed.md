# Runbook 003: Khách gửi form đặt bàn nhưng quán không nhận được email

> Trạng thái: Nháp · Cập nhật: 2026-12-23 · Liên quan: [Mục lục runbook](README.md), [ADR 0012](../../adr/0012-send-reservations-by-email.md), [Cấu hình](../../dev/configuration.md#22-lúc-chạy-container), [Triển khai](../deployment.md)

**Mức:** P2, làm trong ngày. Web không lưu yêu cầu đặt bàn, nên yêu cầu gửi lỗi là mất. Khách vẫn gọi được hotline.

**Dấu hiệu:** khách báo form lỗi, hoặc khách thấy màn hình đã gửi mà quán không có email.

## Kiểm nhanh

1. Tìm trong hộp thư đến và thư rác của hộp thư nhận đặt bàn.
2. Mở https://thehot.vn/reservation, bật DevTools, thẻ Network, rồi gửi một yêu cầu có tên "Kiểm tra, không đặt bàn". Báo trước cho quán vì đây là email thật.
3. Xem mã trả về của `POST /api/reservation`.

| Mã | Nghĩa | Xử lý |
|---|---|---|
| 202 | Máy chủ thư đã nhận | [Mục A](#a-máy-chủ-thư-đã-nhận-nhưng-không-thấy-email) |
| 502 | Gửi thư lỗi | [Mục B](#b-gửi-thư-lỗi-502) |
| 503 | Thiếu cấu hình SMTP | [Mục C](#c-thiếu-cấu-hình-smtp-503) |
| 429 | Một địa chỉ mạng gửi quá 5 lần trong một giờ | Đợi một giờ hoặc thử từ mạng khác |
| 403 | Tên miền đang mở khác `NEXT_PUBLIC_SITE_URL` lúc build | Mở đúng `https://thehot.vn`; vẫn lỗi thì kiểm build arg |
| 400, 413 | Dữ liệu form không hợp lệ hoặc quá lớn | Sửa form hoặc `src/lib/booking/schema.ts` bằng PR |

## Xử lý

### A. Máy chủ thư đã nhận nhưng không thấy email

1. Kiểm bộ lọc, thư rác và dung lượng của hộp thư nhận.
2. Kiểm địa chỉ nhận trong cấu hình có đúng hộp thư quán đang dùng.
3. Tra nhật ký gửi của máy chủ thư theo giờ gửi thử.

### B. Gửi thư lỗi (502)

Tìm dòng `booking mail failed` trong log container web. Cách xem log nằm ở repo hạ tầng.

| Mã trong log | Kiểm |
|---|---|
| `EAUTH` | Tài khoản hoặc mật khẩu SMTP sai, hết hạn hoặc bị khoá |
| `ECONNECTION`, `ETIMEDOUT`, `ESOCKET`, `EDNS` | Địa chỉ, cổng, tường lửa hoặc máy chủ thư đang ngừng |
| `ETLS` | Máy chủ thư không hỗ trợ STARTTLS hoặc chứng chỉ lỗi |
| `SMTP` hoặc mã khác | Tra nhật ký của máy chủ thư. Mỗi lần gửi bị huỷ sau 10 giây |

### C. Thiếu cấu hình SMTP (503)

Đủ năm biến `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `BOOKING_TO` thì form mới gửi được. Sửa file cấu hình riêng theo `stacks/thehot/README.md` của repo hạ tầng, rồi tạo lại container. Không dán giá trị vào chat, issue hay log.

## Xong khi

- Gửi thử trả 202 và email tới hộp thư của quán trong một phút.
- Đã báo quán khoảng thời gian bị lỗi, để quán chủ động xem tin nhắn và cuộc gọi nhỡ.

## Diễn tập

| Ngày | Môi trường | Người | Kết quả | Thời gian |
|---|---|---|---|---|
| Chưa diễn tập | | | | |

Kiểm trước ở máy dev bằng Mailpit theo [Cấu hình](../../dev/configuration.md#22-lúc-chạy-container).

## Lịch sử sự cố

Chưa có.
