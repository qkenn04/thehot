# Bài viết

> Trạng thái: Đang áp dụng · Cập nhật: 2026-12-24 · Liên quan: [Kiểm thử](testing.md), [Front-end](frontend.md)

1. Thêm file Markdown vào [src/content/blog](../../src/content/blog/) với slug tiếng Anh. Front matter dùng mỗi dòng một trường, chuỗi có dấu ngoặc kép và ngày theo dạng `YYYY-MM-DD`. `people` là mảng chứa số người hoặc hai đầu của khoảng, `perPerson` là số tiền bằng đồng. Khai cả hai trường khi bài có mức chi theo nhóm. Bỏ cả hai ở các bài còn lại.
2. Khai slug, locale và ảnh bìa trong [index.json](../../src/content/blog/index.json). Thêm `heroPosition` (mặc định `center 24%`) khi ảnh bìa có chữ sáng phía trên dễ chồng lên tiêu đề đầu trang. Thêm `cardPosition` (mặc định `center 24%`) khi ảnh thẻ ở vị trí mặc định trông gần giống thẻ đứng cạnh. Thêm `page.tsx` ở [src/app/\[locale\]/blog](../../src/app/%5Blocale%5D/blog/) theo mẫu bài có sẵn. Mỗi bài chỉ dựng đúng locale trong danh mục, còn hai trang danh sách liên kết qua hreflang. Giữ `dynamic = "error"` để Next.js dựng bài lúc build.
3. Thêm route và nguồn vào [sitemap-pages.json](../../seo/sitemap-pages.json), rồi thêm route vào [smoke-test.sh](../../ci/smoke-test.sh).
4. Cập nhật danh sách URL theo locale trong [posts.test.ts](../../src/components/sites/the-hot/blog/posts.test.ts). Với bài có bảng giá, thêm ca kiểm giá từng món, tổng bảng và mức chi mỗi người với dữ liệu menu. Chạy `npm test` và `npm run check` trước khi mở PR.

Dùng `npm run check:links` để kiểm link. Trong bài viết, link bắt đầu bằng `/` phải là một trang trong [sitemap-pages.json](../../seo/sitemap-pages.json) hoặc một file trong `public/`.

## Thứ tự bài

Trang danh sách và phần bài liên quan lọc theo ngôn ngữ rồi xếp theo ngày đăng (`published`) từ mới đến cũ. Các bài cùng ngày giữ thứ tự khai báo trong `index.json`.

## Ảnh trong thân bài

Đặt ảnh trên một dòng riêng, cách đoạn văn bằng dòng trống. Dùng đường dẫn từ gốc site, như `![Nhóm biểu diễn trên sân khấu The Hot](/sites/the-hot-beer-garden/images/night.jpg)`. Đặt hai ảnh dọc trên cùng một dòng (cách nhau bằng khoảng trắng) để xếp cạnh nhau thành một hàng hai cột. Văn bản trong ngoặc vuông mô tả nội dung ảnh cho người dùng trình đọc màn hình. Thêm file ảnh vào `sources` của bài trong `seo/sitemap-pages.json` để thay ảnh cũng cập nhật ngày sitemap.

## Bố cục bài viết

Tiêu đề, thân bài và ảnh nền bài viết canh giữa ở mọi cỡ. Ảnh nền giới hạn `80rem` và mờ hai bên từ cỡ đó. Dưới `2400px`, danh sách blog và phần “Bài viết khác” rộng tối đa `80rem`, mỗi thẻ rộng tối đa `27rem`. Từ `2400px`, hai lưới dùng `content-frame` để lấp vùng nội dung của khung chung, rộng `104rem` sau khi trừ đệm hai bên. Lưới có tối đa ba cột.

Khung ảnh trong thân bài và ảnh thẻ giữ bề rộng hiển thị trong giới hạn của ảnh gốc. Ảnh nền đầu trang có lớp phủ tối nên có thể phủ rộng hơn ảnh gốc.

## Mục lục và liên kết đến tiêu đề

Mục lục lấy các dòng tiêu đề cấp hai (`## `) từ Markdown lúc dựng trang, bỏ qua code block có hàng rào. Viết tiêu đề dưới dạng văn bản thường để chữ trong mục lục khớp với bài.

Từ 1440px, mục lục nằm ở cột trái, cách thân bài 48px và rộng tối đa 220px. Dưới 1440px, mục lục là khối gập ở đầu thân bài.

`slugify` tạo id từ tiêu đề bằng locale `vi`, bỏ dấu và dùng chữ thường. Ví dụ `Câu hỏi thường gặp` thành `cau-hoi-thuong-gap`. Nếu id đã có trong cùng bài, thêm hậu tố `-2`, `-3` cho đến khi gặp id chưa dùng. Các phần nhận xét và FAQ dùng cùng danh sách id của thân bài.
