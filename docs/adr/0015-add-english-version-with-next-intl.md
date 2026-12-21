# ADR 0015 · Bản tiếng Anh với next-intl

> Trạng thái: Đề xuất · Cập nhật: 2026-12-21 · Liên quan: [Kiến trúc](../architecture/ARCHITECTURE.md), [Bảng chữ đã duyệt](../content/en-text.md)

## Bối cảnh

Khách tìm quán bằng tiếng Anh cần đọc bảng giá, giờ mở cửa, địa chỉ và gửi yêu cầu đặt bàn. Các URL tiếng Việt đã có trong kết quả tìm kiếm và được chia sẻ từ trước.

## Phương án

- next-intl 4.x dùng chung danh sách locale cho routing, link và bản dịch. Chế độ `as-needed` giữ URL tiếng Việt ở gốc.
- Các thư mục riêng cho mỗi ngôn ngữ cần đồng bộ hai bộ route và dễ để giá lệch.
- App Router với bộ từ điển tự viết cần tự xử lý redirect, link, locale của client và trang lỗi.

## Quyết định

Dùng next-intl 4.x. `src/proxy.ts` chọn ngôn ngữ từ URL và chuyển hướng 308 từ tiền tố `/vi`. Tắt dò ngôn ngữ và cookie. App Router dựng hai bản cho tám trang. Blog chỉ phục vụ tiếng Việt.

HTML và sitemap khai vi, en và x-default cho từng cặp. Canonical trỏ về chính trang. Form gửi locale để email cho quán đánh dấu yêu cầu từ bản tiếng Anh.

## Hệ quả

Các ảnh menu và giá vẫn dùng chung. Mỗi cặp URL có thể được cache riêng. Khi thêm bản dịch, cập nhật nội dung đã duyệt, sitemap và smoke test cùng nhau.

## Kiểm chứng và quay lại

Chạy Vitest, build và [smoke test](../dev/testing.md#3-smoke-test-kiểm-gì). Nếu cần quay lại sau triển khai, revert PR theo [quy trình rollback](../ops/deployment.md#7-rollback).

## Nguồn

[Thiết lập routing](https://next-intl.dev/docs/routing/setup), [cấu hình routing](https://next-intl.dev/docs/routing/configuration), [trang lỗi](https://next-intl.dev/docs/environments/error-files).
