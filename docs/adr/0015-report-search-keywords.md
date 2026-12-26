# ADR 0015: Báo cáo từ khoá Google bằng Search Console và Serper

> Trạng thái: Đề xuất · Cập nhật: 2026-12-26 · Liên quan: [ADR 0009](0009-notify-search-engines-after-deploy.md), [Spec 001](../specs/001-sitemap-automation/spec.md#134-báo-cáo-từ-khoá-google)

## Trạng thái

Đề xuất.

## Ngày

Ghi lại ngày 2026-12-26.

## Bối cảnh

Báo cáo index cho biết trang đã vào Google. Người phụ trách SEO cần biết khách tìm cụm nào, trang nào hiện lên và The Hot có xuất hiện trong kết quả trang đầu tại Việt Nam hay không.

## Các phương án đã cân nhắc

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| Search Analytics | Có lượt hiển thị, lượt bấm và vị trí trung bình từ Google | Thiếu ảnh chụp trang 1 theo địa điểm | Nguồn bắt buộc |
| Search Analytics và Serper | Có số liệu kỳ trước và danh sách tên miền trang 1 tại Việt Nam | Phát sinh credit, kết quả biến động theo lần tìm | Serper tuỳ chọn |

## Quyết định

`ci/notify-search.sh keywords` dùng OAuth chỉ đọc của Search Console. Khi có khoá Serper, lệnh gửi một lô từ khoá công khai và đọc số credit sau khi nhận đủ kết quả. Giá trị khoá và token đi vào curl qua stdin. Lệnh in JSON Discord với thẻ riêng cho Chrome, Serper và Search Console. Serper hoặc Google lỗi thì thẻ của nguồn đó chứa lý do, các nguồn còn lại vẫn báo kết quả và lệnh thoát 1. Serper không tự thử lại. Tin so sánh số dòng với bản chụp Serper trước đó và đọc hạng Chrome do máy đo lưu riêng. Báo cáo ghi bản chụp Serper bằng đổi tên file tạm trong cùng thư mục để người đọc chỉ thấy bản cũ hoặc bản mới hoàn chỉnh. Job lên lịch và gửi tin nằm ở Infra.

## Hệ quả

Một lần tìm đủ mười cụm tốn mười credit theo hợp đồng tích hợp. Một kết quả Serper phản ánh thời điểm và địa điểm truy vấn. Google giới hạn số dòng trả về, nên năm cụm nhiều hiển thị nhất được tính trong dữ liệu API trả về.

## Điều kiện xem lại

Xem lại khi chi phí mỗi lô thay đổi hoặc danh sách từ khoá thường xuyên vắng mặt trong dữ liệu do giới hạn dòng.

## Liên quan

[Đặc tả và hợp đồng đầu ra](../specs/001-sitemap-automation/spec.md#134-báo-cáo-từ-khoá-google).

## Nguồn/bằng chứng

[Search Analytics API](https://developers.google.com/webmaster-tools/v1/searchanalytics/query). Test ở `src/seo/notify-search-keywords.test.ts` dùng phản hồi giả cho cả hai dịch vụ.

## Lịch sử thay đổi

| Ngày | Thay đổi |
|---|---|
| 2026-12-26 | Tạo, trạng thái Đề xuất |
