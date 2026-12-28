# Mô hình dữ liệu nội dung

> Trạng thái: Đang áp dụng · Cập nhật: 2026-12-26 · Liên quan: [Kiến trúc](ARCHITECTURE.md), [Đặc tả sản phẩm](../product/spec.md), [Front-end](../dev/frontend.md), [Kiểm thử](../dev/testing.md), [Mục lục ADR](../adr/README.md)

Site không có cơ sở dữ liệu. "Dữ liệu" là các module TypeScript, file JSON và file trong `public/` mà trang, metadata, JSON-LD và sitemap cùng đọc. Nguồn sự thật là chính các file đó (kiểu TypeScript là schema); file này giải thích điều code không nói: ai đọc gì, bất biến nào không được phá, và đổi dữ liệu thế nào. Tính tới 2026-10-14.

## 1. Phạm vi và nguồn sự thật

| Hạng mục | Giá trị |
|---|---|
| Cơ sở dữ liệu | Không có |
| Schema | Kiểu TypeScript trong từng module (`MenuContent`, `HomeEvent`, `GalleryPhoto`, `SiteVideo`…); `tsc --noEmit` ở chế độ strict kiểm |
| Cấu hình SEO | `seo/sitemap-pages.json` (kiểm bằng `seo/check-sitemap-pages.mjs`), `src/seo/page-meta.ts`, `src/seo/sitemap-images.ts` |
| Dữ liệu sinh lúc CI | `src/generated/sitemap-lastmod.json` (git-ignored, do `ci/sitemap-lastmod.sh` ghi) |
| File tĩnh | `public/sites/the-hot-beer-garden/` (ảnh, font, logo của quán), `public/videos/`, `public/images/`, `public/sites/nokto/` (ảnh nền, SVG trang trí) |
| Thay đổi dữ liệu | Sửa file, mở PR, merge; Jenkins build và deploy. Không có thao tác sửa trên máy chủ |

## 2. Nguyên tắc thiết kế

1. **Một thông tin, một nguồn.** Giao diện, metadata, JSON-LD và sitemap import từ module dữ liệu, không gõ lại. Vì Google đối chiếu thông tin quán ở nhiều nơi (bất biến I-01, I-02).
2. **Dữ liệu mà code phía server cần thì không nằm trong file `"use client"`.** Giá trị export từ module client chỉ là client reference ở phía server (lý do tách `menuPages.ts` khỏi `MenuBook.tsx`, PR #3).
3. **Đường dẫn ảnh đi qua helper:** `hotImage(file)` cho ảnh của quán, `siteImage(file)` cho tài sản template (cả hai trong `site.ts`).
4. **Thời gian sự kiện** ghi ISO 8601 kèm múi giờ `+07:00`; hiển thị theo `Asia/Ho_Chi_Minh`.
5. **Giá** là số nguyên VND, đã gồm VAT.
6. **Thông tin kinh doanh mới** (giờ, giá, sự kiện, món) phải có nguồn từ chủ quán trước khi vào code.

## 3. Ai đọc gì

```mermaid
flowchart LR
  site["site.ts<br/>tên, địa chỉ, hotline, giờ, link"]
  meta["src/seo/page-meta.ts<br/>tiêu đề, mô tả"]
  home["the-hot/home/content.ts<br/>galleryPhotos, homeEvents"]
  menuPages["the-hot/menuPages.ts<br/>2 tab, 22 trang ảnh menu"]
  menuData["nokto/menu/data.ts<br/>bảng giá"]
  videos["the-hot/videos.ts<br/>hero, about, kitchen"]
  aboutC["nokto/about/content.ts"]
  legalC["nokto/legal/content.ts<br/>terms, privacy"]
  pagesJson["seo/sitemap-pages.json"]
  lastmod["src/generated/sitemap-lastmod.json"]
  images["src/seo/sitemap-images.ts"]

  layout["layout.tsx<br/>metadata gốc, JSON-LD Restaurant"]
  ui["Các trang và component"]
  sitemap["sitemap.ts<br/>/sitemap.xml"]
  guard["check-sitemap-pages.mjs"]
  ciDates["ci/sitemap-lastmod.sh"]

  site --> layout
  site --> meta
  site --> ui
  site --> aboutC
  site --> legalC
  meta --> layout
  meta --> ui
  home --> ui
  menuPages --> ui
  menuData --> ui
  menuData --> menuPages
  videos --> ui
  aboutC --> ui
  legalC --> ui
  home --> images
  menuPages --> images
  videos --> images
  aboutC --> images
  legalC --> images
  images --> sitemap
  pagesJson --> sitemap
  pagesJson --> guard
  pagesJson --> ciDates
  ciDates --> lastmod
  lastmod --> sitemap
```

## 4. Quy ước chung

| Quy ước | Giá trị |
|---|---|
| Khoá | Đường dẫn trang (`"/menu"`) cho cấu hình SEO; `id` dạng kebab-case cho sự kiện và ảnh gallery |
| Thời gian | Chuỗi ISO 8601 có múi giờ; ngày `lastmod` là committer date (`%cI`) của git |
| Ảnh | Đường dẫn tuyệt đối từ gốc site (`/sites/...`); sitemap đổi thành URL tuyệt đối trên `NEXT_PUBLIC_SITE_URL` |
| Văn bản hiển thị | Tiếng Việt, nằm trong module dữ liệu, không rải trong JSX khi có thể |

## 5. Thực thể chi tiết

### 5.1 Thông tin quán: `site` (`src/components/sites/nokto/site.ts`)

| Trường | Ý nghĩa | Ai đọc |
|---|---|---|
| `name`, `location` | "The Hot Beer Garden", "Đà Lạt" | Metadata, JSON-LD, `brandName` |
| `slogan`, `sloganLines`, `rootTitle` | Slogan "Đà Lạt lên đèn, The Hot lên mood." và tiêu đề chia sẻ trang chủ | H1 trang chủ, Open Graph trang chủ ([ADR 0005](../adr/0005-separate-search-titles-from-headings.md)) |
| `rootDescription`, `schemaDescription` | Mô tả trang chủ; mô tả trong JSON-LD | Metadata gốc, JSON-LD |
| `address` (`street`, `city`, `region`, `country`, `display`) | 28 Sương Nguyệt Ánh, P. Lâm Viên, Đà Lạt, Lâm Đồng, VN | Footer, `/terms`, `/about`, JSON-LD, mô tả trang |
| `phone`, `phoneHref` | Hotline hiển thị và link `tel:` | Footer, nút Gọi, form đặt bàn, JSON-LD (`telephone`) |
| `hours` (`opens`, `closes`, `display`) | "16:30", "24:00", "16:30 – 24:00", mở mọi ngày (chủ quán xác nhận 2026-11-07, khớp Google Maps) | Footer, `/terms`, `/about`, mô tả trang, `rootDescription`, `schemaDescription` |
| `pendingFacts` | `openingHours` (thứ Hai đến Chủ nhật, 16:30 đến 00:00), `priceRange` "100.000 ₫ - 300.000 ₫" (2026-11-07); `paymentAccepted`, `liveMusic` còn trống | JSON-LD `Restaurant`; `priceRange` cũng hiện ở mục "Giá và ưu đãi" của `/terms` (I-02) |
| `socialHref`, `messengerHref`, `zaloHref` | Facebook, Messenger, Zalo của quán | Nút liên hệ nhanh; `socialHref` còn ở footer, menu điều hướng, bước cuối form đặt bàn, khối sự kiện trang chủ, JSON-LD `sameAs` |
| `profiles` (`instagram`, `tiktok`, `google`, `tripadvisor`) | Instagram, TikTok, hồ sơ Google, TripAdvisor của quán | JSON-LD `sameAs` (cả bốn); footer (Instagram, TikTok) |
| `logo`, `nav`, `footerNav`, `cta`, `legal` | Logo, menu điều hướng, dòng link trang ở footer, nút Đặt bàn, link trang pháp lý. `nav`, `footerNav`, `legal` lấy từng link từ `pageLinks` (một nhãn, một đường dẫn cho mỗi trang) | Khung trang (`chrome/`): `footerNav` ở `SiteFooter` |
| `beerOffer` | Câu ưu đãi bia Chủ nhật đến thứ Năm | Bảng giá, `/terms` |
| `rootOgDescription` | Mô tả chia sẻ ngắn | Chưa có nơi nào đọc (2026-10-14) |

### 5.2 Menu

| Module | Nội dung | Trang |
|---|---|---|
| `src/components/sites/nokto/menu/data.ts` | `menu: MenuContent` gồm 2 nhóm (`groups`, `MenuGroup`: `id` `an_choi` \| `premium`, `label`, `summary`, `categories`). "Món ăn chơi": 8 nhóm món, 34 món (26 món ăn, 8 bia và cider). "Premium": 15 nhóm món, 104 món (5 combo, 3 mẹt, 83 món lẻ, 13 đồ uống). `MenuItem`: `name`, `subtitle` (tên tiếng Anh cho khách nước ngoài), `description` (thành phần combo, mẹt, tháp), `price` là số VND đã gồm VAT; `en` chứa `name` và `description` nếu có, lấy từ [bảng chữ đã duyệt](../content/en-text.md). Hai locale dùng chung `price` và `tags` nếu có (`spicy`, `filling`). `MenuCategory.id` nối nhóm món với khoá dịch. `MenuCategory.short` là nhãn ngắn của nút lọc khi tên nhóm là tên vui ("Sục sôi" → "Lẩu"). `menuGroups`: hai tab dùng chung cho bảng giá và sách lật | `/menu/list`, nhãn tab của `/menu` |
| `src/components/sites/the-hot/menuPages.ts` | `menuBooks`: mỗi nhóm một cuốn (`id`, `label`, `summary` lấy từ `menuGroups`; `base` là thư mục ảnh; `pages` gồm `file`, `label`, `alt`). "Món ăn chơi": 10 trang ảnh đăng trên Facebook tháng 9/2026 (`facebook-post-menu-2026-09/`). "Premium": 12 trang ảnh xuất từ file PDF menu chủ quán gửi (thiết kế trên Canva, tạo 2026-09-06), trang 12–22 và 24 (`menu-premium-2026-09/`, JPEG 1414×2000); bỏ bìa và trang bia (đã có ở "Món ăn chơi"). `menuPageSrc(book, page)` | `/menu` (sách lật), sitemap ảnh |

Hai module mô tả cùng một menu giấy (bất biến I-07). Ảnh trang menu giữ nguyên như bản in; bản chữ ở `data.ts` sửa các lỗi chắc chắn của bản in (chính tả tiếng Anh, thiếu dấu cách, tên dịch nhầm, hai món in trùng) và ghi "mực một nắng" thống nhất. Chỗ chưa chắc giữ nguyên chữ in và chờ chủ quán trả lời ([Q16–Q24](../plan/tasks.md#câu-hỏi-chờ-chủ-quán)).

### 5.3 Sự kiện: `HomeEvent` (`src/components/sites/the-hot/home/events.ts`), dữ liệu `homeEvents` (`home/content.ts`)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | chuỗi | Duy nhất trong danh sách |
| `title` | chuỗi | Tên sự kiện |
| `subtitle` | chuỗi, tuỳ chọn | Phụ đề của sự kiện nhập tay |
| `description` | chuỗi, tuỳ chọn | Hiển thị dưới phụ đề và có thể dùng trong JSON-LD |
| `captionBody` | chuỗi, tuỳ chọn | Phần caption Instagram sau tiêu đề và bỏ dòng ngày riêng, dùng cho JSON-LD |
| `poster`, `posterAlt` | chuỗi | Ảnh thật của quán. Sitemap ảnh của `/` lấy poster từ danh sách nhập tay |
| `tags` | mảng chuỗi | |
| `timing` | `{ kind: "scheduled", startsAt, endsAt?, dateOnly? }` hoặc `{ kind: "announcement", dateLabel }` | `dateOnly: true` khi chỉ biết ngày, không biết giờ diễn |
| `sourceHref` | chuỗi, tuỳ chọn | Link nguồn (bài đăng) |
| `illustrative` | boolean, tuỳ chọn | `true` = chương trình minh hoạ, chưa có lịch thật; UI ghi "Chương trình minh hoạ" |

Tính tới 2026-12-16 có 6 sự kiện tháng 12 (`dateOnly: true`, gồm 4 sự kiện sắp diễn ra dùng chung poster lịch tháng 12 và 2 sự kiện đã diễn ra với poster riêng).

`events.json` chứa `fetchedAt` (ISO 8601 UTC) và tối đa 50 sự kiện với `id`, `title`, `startsAt` (giờ Việt Nam), `dateOnly`, `imageFile`, `sourceUrl` và `captionBody` (tuỳ chọn). Worker và web dùng chung [schema](../../src/lib/events/schema.ts). File thiếu, hỏng hoặc sai schema thì web lấy `homeEvents`. Khi trùng ngày Việt Nam, giữ lịch, id, tiêu đề, phụ đề và tags nhập tay. Thẻ nhận poster, mô tả ảnh, caption và link nguồn từ bài Instagram đầu tiên của ngày đó. Ngày mới có một thẻ Instagram. Poster Instagram đi qua `/api/event-image/{name}`.

Kho lâu dài nằm ở `archive/YYYY/MM/events.json`, chứa `updatedAt` (ISO 8601 UTC) và danh sách sự kiện của tháng theo ngày bắt đầu tại Việt Nam. Mỗi ngày có một sự kiện. `id` duy nhất dùng làm đoạn neo trong link trang tháng. Sự kiện thêm được `subtitle`, `endsAt` và `hidden: true`. Kho đặt poster trong `archive/YYYY/MM/images/` và phục vụ qua `/api/event-image/{year}/{month}/{name}`. Tên file gồm mã viết thường, dấu gạch nối và 16 ký tự hex.

Trang `/events` dùng lịch nhập tay khi kho vắng. Ngày trùng dùng tiêu đề nhập tay và dữ liệu truyền thông từ kho. Ngày ẩn bị loại. Trang tháng dùng lịch nhập tay nếu thiếu file kho. Tháng không có sự kiện hiện được trả 404. JSON sai schema làm trang tương ứng báo lỗi và worker dừng trước khi ghi. Sitemap tháng xuất hai bản ngôn ngữ và lấy ngày sửa từ `updatedAt`.

Worker dùng `time[datetime]` của bài để xác định ngày đăng tại Việt Nam. Ngày sự kiện hợp lệ nằm từ ngày đăng đến 60 ngày sau, được suy năm khi caption chỉ ghi ngày/tháng. Giờ chỉ lấy từ dòng `Ngày: dd/mm/yyyy hh:mm`; trường hợp khác dùng `dateOnly`.

### 5.4 Ảnh và video

| Module | Nội dung |
|---|---|
| `home/content.ts` → `galleryPhotos` | 5 ảnh quán theo thứ tự hiện (`id`, `src`, `alt`, `title`, `caption`, `category`: `space` \| `friends` \| `food`): ảnh toàn cảnh quán và 4 khung cắt từ video quán cung cấp |
| `landing/content.ts` → `photos`, `heroPhoto` | 7 ảnh gallery của `/beer-garden`, mỗi thẻ có `src` và `alt`. `heroPhoto` dùng riêng cho phần đầu trang |
| `nokto/about/content.ts` → `about` | Nội dung `/about`: đoạn văn, ảnh, gallery 3 ảnh, số liệu nổi bật |
| `the-hot/videos.ts` | `heroVideo` (AV1 trước, H.264 720p dự phòng; bản AV1 kèm thông số luồng hình cho `mediaCapabilities`; ảnh poster), `aboutVideo` và `kitchenVideo` (AV1 trước, H.264 dự phòng) |
| `nokto/legal/content.ts` | `terms` ("Thông tin đặt bàn") và `privacy`, mỗi tài liệu một ảnh và các mục |

### 5.5 Cấu hình sitemap: `seo/sitemap-pages.json`

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| `pages[]` | `{ path, sources[], messages }` | Trang có trong sitemap. `sources` là file và thư mục tạo nên nội dung trang. `messages` liệt kê đường dẫn khoá chữ trang đọc, nhóm theo `vi` và `en` |
| `shared[]` | mảng đường dẫn | File hiện trên mọi trang (`site.ts`, `SiteFooter.tsx`) và `src/seo/page-meta.ts` (tiêu đề, mô tả cho tìm kiếm của mọi trang nằm chung một file): đổi một trong các file này làm đổi `lastmod` của mọi trang |
| `sharedMessages` | đối tượng nhóm khoá theo locale | Khoá chữ layout dùng chung như header và footer. Mỗi URL lấy ngày theo ngôn ngữ mà layout của URL đó đọc |
| `exclude[]` | mảng đường dẫn trang | Trang cố ý để ngoài sitemap (hiện trống) |
| `dynamic[]` | mảng mẫu route, tuỳ chọn | Route động như `/su-kien/[slug]`, phải khai riêng (chưa có) |

`src/generated/sitemap-lastmod.json` có dạng `{ "/": "2026-10-14T09:39:54+07:00", ... }`. Mỗi trang chọn ngày mới hơn giữa commit chạm file nguồn và commit đổi giá trị khoá chữ đã khai. Cả hai xét trên lịch sử first-parent. Thiếu file thì sitemap bỏ `<lastmod>` ([ADR 0004](../adr/0004-automate-sitemap-from-page-config-and-git.md)).

`lastmod` cố ý ước lượng dư: thà đổi ngày của một trang không đổi còn hơn bỏ sót trang đổi, vì sau mỗi deploy các trang có `lastmod` đổi được gửi cho Google và IndexNow ([ADR 0009](../adr/0009-notify-search-engines-after-deploy.md)). Hai chỗ dư đã biết: sửa tiêu đề hoặc mô tả của một trang trong `page-meta.ts` làm đổi ngày mọi trang; `the-hot/videos.ts` là nguồn của `/`, `/menu/list`, `/about`, `/reservation` nên đổi một video làm đổi ngày cả bốn trang.

### 5.6 Tiêu đề và mô tả cho tìm kiếm: `src/seo/page-meta.ts`

| Tên | Ý nghĩa |
|---|---|
| `brandName` | "The Hot Beer Garden Đà Lạt"; layout nối " — `brandName`" vào tiêu đề mọi trang con |
| `homeTitle` | `<title>` trang chủ: "The Hot Beer Garden Đà Lạt — Quán Nhậu Chill, Bia Lạnh" |
| `pageMeta[path]` | `title`, `description` của 6 trang con |
| `pageMetadata(path)` | Tạo metadata trang con: title, description, canonical, Open Graph kèm ảnh chia sẻ chung `/opengraph-image.png` (1200×630) |

### 5.7 Form đặt bàn

`ReservationForm.tsx` giữ dữ liệu trong React tới khi khách gửi yêu cầu. API kiểm các trường theo [đặc tả](../product/spec.md) và gửi tới hộp thư của quán. Bộ đếm theo IP ở bộ nhớ máy chủ hết hạn sau một giờ.

### 5.8 Bài blog

[Danh mục blog](../../src/content/blog/index.json) ánh xạ slug tới `locale` và tên ảnh bìa. Bộ đọc bài lọc theo locale và xếp theo ngày đăng, giữ thứ tự trong danh mục khi trùng ngày. Bộ kiểm sitemap dùng danh mục để xác định URL hợp lệ của từng bài. Cấu hình `sources` của bài theo dõi cả ảnh bìa và ảnh dùng trong thân bài. Tệp Markdown chứa tiêu đề, mô tả, ngày và nội dung, thêm số người cùng giá mỗi người khi bài có ví dụ mức chi cho nhóm. Xem [cách thêm bài](../dev/blog.md).

### 5.9 Cụm từ theo dõi trên Google

[`seo/keywords.json`](../../seo/keywords.json) là mảng 10 chuỗi theo thứ tự hiện trong tin báo. Chế độ `keywords` dùng danh sách này để đối chiếu số liệu Search Console và gửi lô tìm kiếm trang 1 cho Serper khi có khoá. Hai file trạng thái ngoài repo lưu hạng Chrome và lần đọc trang 1 gần nhất. [Đặc tả báo cáo](../specs/001-sitemap-automation/spec.md#134-báo-cáo-từ-khoá-google).

## 6. Trường dẫn xuất

| Trường | Tính từ | Tính ở đâu | Lưu hay tính lại |
|---|---|---|---|
| Trạng thái sự kiện (`upcoming`, `live`, `past`) | `timing` và giờ hiện tại | Trình duyệt (`getEventStatus`), cập nhật mỗi phút | Tính lại; server không render trạng thái |
| `<lastmod>` của sitemap | Lịch sử git trên `main` | Agent Jenkins (`ci/sitemap-lastmod.sh`) | Sinh mỗi build, đóng vào HTML tĩnh của `/sitemap.xml` |
| `<image:loc>` của sitemap | Module dữ liệu trang | `src/seo/sitemap-images.ts` lúc build | Tính lại mỗi build |
| `telephone` trong JSON-LD | `site.phoneHref` bỏ tiền tố `tel:` | `layout.tsx` | Tính lại mỗi build |
| `brandName`, `homeTitle` | `site.name`, `site.location` | `page-meta.ts` | Tính lại mỗi build |

## 7. Bất biến

| Mã | Bất biến | Giữ bằng | Kiểm |
|---|---|---|---|
| I-01 | Tên, địa chỉ, hotline, giờ mở cửa chỉ khai một lần ở `site.ts`; mọi chỗ khác đọc từ đó | Import từ `site`. `/llms.txt` sinh khi build từ `site.ts`, giá và combo từ `menu/data.ts`, tiêu đề và đường dẫn bài theo ngôn ngữ từ danh mục blog | Test của `/llms.txt` đối chiếu giờ, combo và sitemap. Kiểm tay: `grep -rn "Sương Nguyệt Ánh\|0967\|16:30" src`. **Còn lệch (2026-11-07):** `site.rootDescription` và `site.schemaDescription` gõ lại địa chỉ, hotline (giờ đã đọc từ `hours`); `pageMeta["/reservation"].description` gõ lại "28 Sương Nguyệt Ánh"; `about.numbers` gõ cứng 28; `reservation.availableTimes` bắt đầu 16:30 độc lập với `site.hours.opens` |
| I-02 | JSON-LD chỉ chứa thông tin cũng hiện trên trang và đã được chủ quán xác nhận (không thêm giờ, `priceRange`, `Event` khi chưa chốt) | `restaurantSchema` dựng từ `site` | Rich Results Test; review |
| I-03 | Mọi route trong `src/app` được khai trong `seo/sitemap-pages.json` (`pages`, `exclude` hoặc `dynamic`); `sources` của mỗi trang tồn tại và chứa file page của trang | `seo/check-sitemap-pages.mjs` | `npm run check:sitemap`, bước Check trên Jenkins |
| I-04 | Mọi URL trong sitemap có `<lastmod>`; mọi `<loc>` và `<image:loc>` nằm trên domain của site và trả 200 (ảnh trả `image/*`) | `ci/sitemap-lastmod.sh`, `sitemap.ts` | `ci/smoke-test.sh` |
| I-05 | Sitemap ảnh chỉ có ảnh thật của quán: không ảnh nền template, SVG trang trí, icon, logo hay ảnh OG; mỗi ảnh một lần mỗi trang, dùng file gốc (không `/_next/image`) | Quy tắc trong `src/seo/sitemap-images.ts` | Review; smoke test kiểm kiểu `image/*` |
| I-06 | Sự kiện có `illustrative: true` luôn có nhãn minh hoạ trên UI và không bao giờ vào JSON-LD `Event` | `EventTimeline.tsx` | Review |
| I-07 | Giá và tên món trong `menu/data.ts` khớp ảnh menu trong `menuPages.ts` (trừ lỗi in đã sửa có chủ đích, ghi ở mục 5.2); nhóm trong `data.ts` và cuốn trong `menuPages.ts` cùng `id`, cùng thứ tự | `menuBooks` dựng từ `menuGroups` | Kiểm tay mỗi lần đổi menu |
| I-08 | Chỉ gửi dữ liệu liên hệ qua API đặt bàn và SMTP | Không ghi vào storage trình duyệt, log hay analytics | [AC-06](../product/spec.md) |
| I-09 | Tiêu đề và mô tả cho tìm kiếm chỉ nằm ở `src/seo/page-meta.ts`; H1 và slogan hiển thị nằm ở module giao diện | Cấu trúc module | Review ([ADR 0005](../adr/0005-separate-search-titles-from-headings.md)) |

## 8. Vòng đời trạng thái: sự kiện

```mermaid
stateDiagram-v2
  [*] --> upcoming: trước startsAt
  upcoming --> live: tới startsAt
  live --> past: tới endsAt
  upcoming --> past: dateOnly, qua endsAt
  past --> [*]
```

Sự kiện `dateOnly` không có trạng thái `live` (không biết giờ diễn). Sự kiện nhập tay đã qua vẫn hiện ở bộ lọc "Đã diễn ra" cho tới khi bị xoá khỏi `homeEvents`. Sự kiện Instagram nằm trong danh sách cho tới khi rời khỏi lần lấy thành công mới nhất.

## 9. Kích thước

| Dữ liệu | Số lượng (2026-10-14) |
|---|---|
| Trang trong sitemap | 7 (`/`, `/menu`, `/menu/list`, `/about`, `/reservation`, `/terms`, `/privacy`) |
| Mục trong sitemap ảnh | 37 mục, 31 file ảnh khác nhau (PR #3; thêm 12 trang menu Premium 2026-10-15) |
| Menu | 2 tab. Sách lật: 10 + 12 trang ảnh. Bảng giá: 8 + 15 nhóm, 34 + 104 = 138 món |
| Gallery trang chủ | 5 ảnh |
| Sự kiện trang chủ | 5 (4 minh hoạ) |
| Video | Hero 103 s: AV1 1080p 26,8 MB và H.264 720p 31,5 MB (PR #16); about và kitchen mỗi video có bản AV1 và H.264, mỗi bản dưới 12 MB |

## 10. Đổi dữ liệu thế nào

- **Đổi tên, địa chỉ, hotline, giờ:** sửa `site.ts`, rồi `grep` các chỗ còn gõ lại ở I-01 và sửa cùng PR; cập nhật Google Business Profile cùng lúc. `lastmod` của mọi trang đổi theo (file `shared`).
- **Thêm hoặc xoá trang:** thêm `src/app/<route>/page.tsx` và khai trong `seo/sitemap-pages.json` (`pages` kèm `sources`, hoặc `exclude`); thêm tiêu đề vào `page-meta.ts`; thêm route vào danh sách của `ci/smoke-test.sh`. Quên khai thì bước Check báo lỗi.
- **Thêm sự kiện:** thêm mục vào `homeEvents` với `timing` có múi giờ; chỉ bỏ `illustrative` khi có lịch thật từ chủ quán.
- **Đổi menu:** thay ảnh trong thư mục của tab (`facebook-post-menu-2026-09/`, `menu-premium-2026-09/`, hoặc thư mục mới khi đổi cả menu) và `pages` trong `menuPages.ts`, sửa `menu/data.ts` cho khớp (I-07). Ảnh trang menu: JPEG 1414×2000, khoảng 150–300 KB mỗi trang (bản Premium xuất từ PDF bằng `pdftoppm`, chất lượng 76, progressive). Thêm tab: thêm nhóm vào `menu.groups` (kèm `id` mới trong `MenuGroupId`) và cuốn tương ứng vào `pagesByGroup` của `menuPages.ts`.
- **Thay file trong `public/`:** đổi tên file khi đổi nội dung, để cache trình duyệt và Cloudflare không giữ bản cũ.

## 11. Câu hỏi mở

- Lịch sự kiện thật: Chưa xác định — cần chủ quán xác nhận.


## Bổ sung sự kiện (2026-11-02)

`HomeEvent.performers` chứa tên nghệ sĩ đã xác nhận, chuyển thành `Person` trong JSON-LD `performer`; tên cũng hiện trong mô tả sự kiện. `timing.endsAt` có thể bỏ trống: giao diện chỉ hiện giờ bắt đầu, JSON-LD bỏ `endDate`. Khi thiếu giờ kết thúc, không gán trạng thái đang diễn ra; sau ngày bắt đầu tại Đà Lạt, mục chuyển sang đã diễn ra theo ngày lịch.

Chủ quán cung cấp bài đăng và hai ảnh nghệ sĩ cho “Mật Ngữ Cung Trăng” ngày 26/09/2026: DJ LOFEAR, DJ PETER. Tạm dùng 20:00 theo bài đăng, chờ đối chiếu poster ghi 19:00. Chưa xác định giờ kết thúc và giá vé; không xuất `offers`. Dùng ảnh sân khấu thật hiện có làm ảnh không gian. Không gán các nghệ sĩ này hoặc DJ Mie cho ba sự kiện khác khi chưa xác nhận.
