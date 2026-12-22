# Bài viết

> Trạng thái: Đang áp dụng · Cập nhật: 2026-12-22 · Liên quan: [Kiểm thử](testing.md), [Front-end](frontend.md)

1. Thêm file Markdown vào [src/content/blog](../../src/content/blog/) với slug tiếng Anh. Front matter dùng mỗi dòng một trường, chuỗi có dấu ngoặc kép và ngày theo dạng `YYYY-MM-DD`. `people` là mảng chứa số người hoặc hai đầu của khoảng, `perPerson` là số tiền bằng đồng. Khai cả hai trường khi bài có mức chi theo nhóm. Bỏ cả hai ở các bài còn lại.
2. Khai slug, locale và ảnh bìa trong [index.json](../../src/content/blog/index.json). Thêm `page.tsx` ở [src/app/\[locale\]/blog](../../src/app/%5Blocale%5D/blog/) theo mẫu bài có sẵn. Mỗi bài chỉ dựng đúng locale trong danh mục, còn hai trang danh sách liên kết qua hreflang. Giữ `dynamic = "error"` để Next.js dựng bài lúc build.
3. Thêm route và nguồn vào [sitemap-pages.json](../../seo/sitemap-pages.json), rồi thêm route vào [smoke-test.sh](../../ci/smoke-test.sh).
4. Cập nhật danh sách URL theo locale trong [posts.test.ts](../../src/components/sites/the-hot/blog/posts.test.ts). Với bài có bảng giá, thêm ca kiểm giá từng món, tổng bảng và mức chi mỗi người với dữ liệu menu. Chạy `npm test` và `npm run check` trước khi mở PR.

Dùng `python3 scripts/check-links.py . --exclude src/content/blog` để kiểm tài liệu. Link bắt đầu bằng `/` trong bài viết là route của app. Kiểm các link này bằng cách mở bài trên bản chạy ở máy.

## Thứ tự bài

Trang danh sách và phần bài liên quan lọc theo ngôn ngữ rồi xếp theo ngày đăng (`published`) từ mới đến cũ. Các bài cùng ngày giữ thứ tự khai báo trong `index.json`.

## Ảnh trong thân bài

Đặt ảnh trên một dòng riêng, cách đoạn văn bằng dòng trống. Dùng đường dẫn từ gốc site, như `![Nhóm biểu diễn trên sân khấu The Hot](/sites/the-hot-beer-garden/images/night.jpg)`. Văn bản trong ngoặc vuông mô tả nội dung ảnh cho người dùng trình đọc màn hình. Thêm file ảnh vào `sources` của bài trong `seo/sitemap-pages.json` để thay ảnh cũng cập nhật ngày sitemap.

## Mục lục và liên kết đến tiêu đề

Mục lục lấy các dòng tiêu đề cấp hai (`## `) từ Markdown lúc dựng trang, bỏ qua code block có hàng rào. Viết tiêu đề dưới dạng văn bản thường để chữ trong mục lục khớp với bài.

Từ 1440px, mục lục nằm ở cột trái, cách thân bài 48px và rộng tối đa 220px. Dưới 1440px, mục lục là khối gập ở đầu thân bài.

`slugify` tạo id từ tiêu đề bằng locale `vi`, bỏ dấu và dùng chữ thường. Ví dụ `Câu hỏi thường gặp` thành `cau-hoi-thuong-gap`. Nếu id đã có trong cùng bài, thêm hậu tố `-2`, `-3` cho đến khi gặp id chưa dùng. Các phần nhận xét và FAQ dùng cùng danh sách id của thân bài.
