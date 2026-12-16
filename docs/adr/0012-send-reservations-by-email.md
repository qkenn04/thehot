# ADR 0012: Gửi yêu cầu đặt bàn qua email

> Trạng thái: Đề xuất · Cập nhật: 2026-12-16 · Liên quan: [Đặc tả](../product/spec.md), [Quyền riêng tư](../security/threat-model.md)

## Trạng thái

Đề xuất

## Ngày

2026-12-16

## Bối cảnh

Trước đây khách phải tự gọi hoặc nhắn sau khi điền form. Quán cần nhận thông tin để gọi xác nhận.

## Các phương án đã cân nhắc

Server Action khó kiểm mã HTTP trực tiếp. Dịch vụ mail bên ngoài thêm một bên nhận dữ liệu. Route Handler có thể dùng hộp thư hiện có và kiểm bằng request HTTP.

## Quyết định

Dùng `POST /api/reservation` trên Next.js. Zod kiểm kiểu dữ liệu, các bước dùng chung luật kiểm với form. RateLimiterMemory giới hạn 5 lần mỗi giờ theo IP từ proxy. React Email dựng thư, Nodemailer gửi qua STARTTLS tới địa chỉ cố định. Chỉ khi SMTP nhận thư mới trả 202 và ghi số khách vào analytics.

## Hệ quả

### Tốt

Quán nhận thông tin để liên hệ mà không cần cơ sở dữ liệu đặt bàn.

### Xấu (cái giá chấp nhận trả)

SMTP nhận thư chưa đảm bảo thư vào hộp thư đến. Mất kết nối sau khi gửi có thể khiến khách gửi trùng. Khách dùng chung IP chia sẻ hạn mức, khởi động lại ứng dụng đặt lại bộ đếm.

### Cần theo dõi

Kiểm IP sau proxy và thư rác sau triển khai. Mật khẩu chỉ đưa vào container khi chạy.

## Điều kiện xem lại

Xem lại bộ đếm khi chạy nhiều container, cách gửi khi quán cần chống trùng hoặc theo dõi trạng thái đặt bàn.

## Liên quan

[ADR 0007](0007-use-umami-and-consent-gated-ga4.md), [cấu hình](../dev/configuration.md).

## Nguồn/bằng chứng

[Kiểm thử AC-06](../dev/testing.md), [route](../../src/app/api/reservation/route.ts).

## Lịch sử thay đổi

2026-12-16: đề xuất gửi yêu cầu qua SMTP.
