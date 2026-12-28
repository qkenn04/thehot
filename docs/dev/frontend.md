# Front-end: cấu trúc và quy ước

> Trạng thái: Đang áp dụng · Cập nhật: 2026-12-26 · Liên quan: [Kiến trúc](../architecture/ARCHITECTURE.md), [Mô hình dữ liệu nội dung](../architecture/data-model.md), [Kiểm thử](testing.md), [Số đo hiệu năng](perf.md), [AGENTS.md](../../AGENTS.md)

Site là một ứng dụng Next.js 16 (App Router, React 19, TypeScript strict, Tailwind CSS 4) có API đặt bàn và bộ đếm lượt gửi phía server. File này trả lời: file mới đặt ở đâu, module nào được import module nào, và các quy tắc đã rút ra từ những lần sửa trước. Mẫu front-end lớn của docs-template (React có API, state) không áp dụng cho site này. Tính tới 2026-10-15.

**Next.js 16 khác nhiều so với bản cũ.** Trước khi viết code, đọc hướng dẫn trong `node_modules/next/dist/docs/` như [AGENTS.md](../../AGENTS.md) yêu cầu.

## 1. Cây thư mục `src/`

```text
src/
├── app/
│   ├── [locale]/                 route: page.tsx mỗi trang, layout.tsx, error.tsx, not-found.tsx
│   ├── api/                      reservation/ (POST đặt bàn), event-image/ (poster sự kiện)
│   └── (gốc)                     global-not-found.tsx, sitemap.ts, sitemap-events.xml/, robots.txt/, icon,
│                                 globals.css (design token), fonts.css
├── components/
│   ├── analytics/                ClickTracker (một listener click đọc data-track*), UmamiScript (next/script; không
│   │                             render khi build thiếu Website ID), GoogleAnalytics, AiTrafficScript — spec 004
│   ├── sites/nokto/              khung và các trang chính
│   │   ├── site.ts               thông tin quán: nguồn sự thật của tên, địa chỉ, hotline, giờ
│   │   ├── ui.tsx, motion.ts     primitive (Section, Heading, Text, Stack, ButtonLink, cx) và giá trị hiệu ứng dùng chung (nút `primary` bo tròn tại `buttonVariants`)
│   │   ├── chrome/               khung mọi trang: menu điều hướng, Backdrop, BrandMark, Preloader, PageTransition,
│   │   │                         SmoothScroll (Lenis), CustomCursor, SiteFooter, FixedPhoto (hỗ trợ `objectPosition` và `overlay`), FixedVideo
│   │   └── home/, menu/, about/, reservation/, legal/   component và module dữ liệu của từng trang; menu/ có
│   │                             MenuTabs (tab "Món ăn chơi" / "Premium", dùng chung cho bảng giá và sách lật)
│   ├── sites/the-hot/            phần làm riêng cho The Hot: HeroVideo, BeerPour, FloatingContact, MenuBook (sách lật
│   │                             hai tab; mỗi tab một FlipBook mới), menuPages.ts (menuBooks), videos.ts,
│   │                             home/ (gallery, dòng sự kiện, lightbox, dữ liệu trang chủ), landing/ (trang
│   │                             /beer-garden), blog/, events/ (trang lưu trữ sự kiện)
│   └── ui/                       primitive shadcn/ui (button)
├── content/blog/                 bài viết Markdown và index.json
├── i18n/                         routing, request, navigation (next-intl); chữ dịch ở messages/ ngoài src/
├── proxy.ts                      định tuyến ngôn ngữ (chuyển hướng 308)
├── lib/utils.ts                  cn() của shadcn
├── lib/analytics.ts              track(), trackAttrs(), danh sách thuộc tính cho phép, UMAMI_WEBSITE_ID (spec 004)
├── lib/booking/                  kiểm dữ liệu đặt bàn và gửi thư, chỉ chạy ở server
├── lib/events/                   đọc và lưu trữ sự kiện
├── seo/                          page-meta.ts (tiêu đề, mô tả), sitemap-images.ts (sitemap ảnh), sitemap-lastmod.ts,
│                                 alternates.ts, structured-data.ts, BreadcrumbJsonLd.tsx
└── generated/                    sitemap-lastmod.json do CI sinh (git-ignored)
```

Tên thư mục `nokto` là tên cũ, không phải thương hiệu. Phần mới làm riêng cho quán đặt ở `the-hot/`; sửa phần có sẵn thì sửa tại chỗ trong `nokto/`, không chép sang. Tài sản tĩnh: `public/sites/the-hot-beer-garden/`, `public/sites/nokto/` (chỉ còn ảnh nền và vài SVG được dùng).

## 2. Luật phụ thuộc

| Từ | Được import | Không import |
|---|---|---|
| `src/app/**` | Component trong `components/`, `src/seo/*`, module dữ liệu | — |
| Component trong `components/sites/**` | Module dữ liệu, primitive (`nokto/ui.tsx`, `components/ui`), component khác trong `sites/`, `src/lib/analytics.ts` | `src/app/**` |
| Module dữ liệu (`site.ts`, `content.ts`, `data.ts`, `menuPages.ts`, `videos.ts`, `events.ts`) | Module dữ liệu khác, helper `hotImage`/`siteImage`, `UMAMI_WEBSITE_ID` của `src/lib/analytics.ts` | Component React; module có `"use client"` |
| `src/lib/analytics.ts` | Không import gì của site (TS thuần, không `"use client"`) | Mọi thứ trong `components/`, `src/app/**` |
| `src/seo/*`, `src/app/sitemap.ts` | Module dữ liệu, `seo/sitemap-pages.json` | Component có `"use client"` |

Chưa có lint rule nào chặn các luật trên; giữ bằng review. Quy tắc quan trọng nhất là hàng thứ ba: giá trị export từ file `"use client"` chỉ là client reference khi code phía server import, nên dữ liệu mà sitemap hay metadata cần phải nằm trong module thường (lý do `menuPages.ts` được tách khỏi `MenuBook.tsx` ở PR #3).

## 3. Quy tắc đã rút ra

1. **Trang mỏng.** `page.tsx` chỉ khai `metadata` bằng `pageMetadata(path)` và ghép component; chữ hiển thị nằm trong module dữ liệu của trang.
2. **Thêm route** thì cùng PR: khai trong `seo/sitemap-pages.json` (bước Check báo lỗi nếu quên), thêm tiêu đề và mô tả vào `src/seo/page-meta.ts`, thêm đường dẫn vào danh sách của `ci/smoke-test.sh`.
3. **Class:** trong component của `sites/` dùng `cx` của `nokto/ui.tsx`, không dùng `cn`: tailwind-merge trong `cn` bỏ mất `text-h1` khi đi cùng `text-muted` (hai class token tuỳ biến bị coi là xung đột).
4. **Ảnh:** dùng `next/image` với `sizes` khớp kích thước hiển thị. Ảnh đã đo là phần tử LCP dùng `loading="eager"` + `fetchPriority="high"` (prop `priority` của `Backdrop`) thay cho `preload`, vì link preload mà `preload` sinh ra không mang mức ưu tiên ([ADR 0006](../adr/0006-prioritize-lcp-with-fetchpriority.md)). Các ảnh lớn khác còn dùng `preload` (`FixedPhoto`, poster của `FixedVideo`, `HeroPhoto`, trang đầu của `MenuBook`) chưa được đo lại; đổi theo ADR 0006 khi số đo của trang đó cho thấy cần. `unoptimized` chỉ dùng cho trình xem toàn màn hình (lightbox, trang đọc của menu sách lật) và SVG trang trí (đường timeline trong `AboutBody`), nơi tối ưu ảnh không có lợi.
5. **Hiệu ứng:** tôn trọng `prefers-reduced-motion` (`useReducedMotion` của `motion/react`; với video dùng `useMediaQuery` của `FixedVideo`, theo dõi liên tục). Hiệu ứng ở màn hình đầu ưu tiên CSS để chạy ngay từ lần vẽ đầu; trên điện thoại hydrate có thể đến chậm vài giây. Hiệu ứng bám theo cuộn dùng `useScroll` và `useTransform`, không `setState` theo từng khung hình (mẫu đường nối ở `AboutBody`); khi giảm chuyển động thì CSS ép về trạng thái hoàn chỉnh.
6. **Thời gian hiện tại** không đọc lúc render tĩnh: `EventClock` dùng `useSyncExternalStore` với snapshot server là `null`, tránh lệch hydrate. Với vùng dynamic sau `await connection()` (`HomeEvents` trong `src/app/[locale]/page.tsx`), truyền `initialNow` (làm tròn phút) để HTML máy chủ và lần vẽ đầu khớp hàng nổi bật của `EventTimeline.tsx`, rồi `useClientNow()` tiếp tục cập nhật trên trình duyệt.
7. **File trong `public/`:** đổi nội dung thì đổi tên file, để cache trình duyệt và Cloudflare không giữ bản cũ. Ví dụ: video hero `main.mp4` thành `main.v2.av1.mp4` và `main.v2.720.mp4` (PR #16).
8. Form chỉ gửi thông tin tới `POST /api/reservation`. Logic SMTP nằm ở `src/lib/booking/`, chỉ import từ server. [ADR 0012](../adr/0012-send-reservations-by-email.md).
9. **Sự kiện analytics** ([spec 004](../specs/004-analytics/spec.md)): link và nút gắn `{...trackAttrs("tên", { … })}` (dùng được trong Server Component, `ClickTracker` gửi khi bấm); sự kiện trạng thái (form xong, mở poster, đổi tab menu) gọi `track()` trong Client Component. Không dùng `data-umami-event` (tracker Umami chặn click rồi tự chuyển trang, làm trang tải lại và màn hình chờ chạy lại). Khoá thuộc tính ngoài danh sách cho phép bị bỏ trước khi gửi; thêm khoá hay sự kiện thì sửa spec 004 và `src/lib/analytics.ts` cùng PR.
10. **Video:** HTML từ server không có nguồn video (`<video preload="none">` không `src`, không `<source>`); poster `next/image` nằm dưới và hiện ngay. Phía trình duyệt mới gắn `<source>` (mẫu `FixedVideo`; `HeroVideo` còn chờ sự kiện `load`, màn hình chờ rời đi và lúc rảnh, rồi chọn AV1 hay H.264 bằng `navigator.mediaCapabilities`: máy tính chỉ cần giải mã mượt, điện thoại còn phải tiết kiệm điện), đặt `muted = true` trước `play()`, chỉ hiện lớp video khi `playing`. `FixedVideo` dừng phát khi khung video ra khỏi màn hình và phát lại khi quay lại. Gỡ nguồn rồi gọi `load()` khi unmount để huỷ tải. Thuộc tính `type` ghi đúng chuỗi codec lấy bằng `ffprobe`, kể cả codec âm thanh ([ADR 0008](../adr/0008-compress-hero-video-without-trimming.md)).
11. **Màn hình rộng và vị trí logo:** từ `110rem`, phần đầu trang chủ giới hạn `116rem` canh giữa với nền và video mờ dần ở mép. Từ `2048px` (bề rộng mà khung `116rem` vừa màn hình), `--wide-inset` căn logo, nút menu, chân trang và lớp menu mở theo khung giữa rộng `116rem`. `section-pad` chừa thêm `6rem` trong khung, tương ứng vùng nội dung rộng tối đa `104rem` khi không có giới hạn riêng. Các trang chia đôi dùng `SplitColumn` với cột chữ `58rem` và `FixedVideo` hoặc `FixedPhoto` rộng `50rem`. Ở `/about`, từ `lg` video chỉ đứng yên trong khối mở đầu và ba đoạn 01 đến 03 rồi cuộn đi cùng khối đó (`FixedVideo` với `scrollsAway`, đặt trong khối `relative` cùng `SplitColumn`); các mục phía sau dùng hết bề ngang khung. Kiểu dáng gọn của bảng giá `/menu/list` từ `lg` bật bằng prop `priceList`, để `/menu` dùng chung `MenuGroupPanel` và `MenuTabs` không đổi. Các khối nội dung trang chủ theo lề khung chung. Thân bài blog và nội dung `/beer-garden` vẫn canh giữa theo giới hạn riêng, ảnh đầu trang `/beer-garden` rộng tối đa `80rem` và mờ hai bên. Trang sách lật `/menu` và `/en/menu` đặt `data-full-bleed` để giữ logo sát mép trái khi menu đóng, rồi dùng lại khung chung khi mở menu. Phần đệm trong suốt của logo không chặn chuột. `:focus-visible` chừa khối cố định phía trên bằng `scroll-margin-top` và thanh nổi phía dưới bằng `scroll-padding-bottom` theo `--floating-contact-clearance`.
12. **Dải ảnh `/beer-garden` (`LandingGallery`):** giữ đúng số thẻ gốc trong DOM, tính vị trí ngang theo `wrappedOffset` trong `[-count/2, count/2)` quanh `virtualIndex` để dải chạy vòng tròn liên tục và cân giữa ngay từ HTML máy chủ. Khung `.viewport` giới hạn `count * stepPx`, gồm cả `padding-block` trên dưới để mask hai mép không cắt thẻ đang nổi, viền focus hay hiệu ứng nghiêng.

13. **Nền trang danh sách:** trang danh sách blog và các trang lịch sự kiện dùng nền từ `PersistentChrome`. Vùng nội dung chính của các trang này để trong suốt để lớp nền chung hiện phía sau.
14. **Ảnh quán (`HomeGallery`):** 5 khung là 5 nút. Từ `lg` chúng nằm cạnh nhau, cắt xéo bằng `clip-path`; khung mở nhận `flex-grow` lớn, còn ảnh giữ bề ngang `56cqw` nên khi mở chỉ lộ thêm ảnh. Vùng nhận chuột là hộp flex liền nhau, lớp xéo bên trong tắt `pointer-events`. Rê chuột hoặc focus bàn phím thì mở và giữ nguyên; bấm khung đang mở thì hiện `ImageLightbox`. Dưới `lg` là hàng vuốt ngang `scroll-snap`, thẻ giữa sáng đủ màu bằng `animation-timeline: view(inline)` (trình duyệt chưa hỗ trợ thì mọi thẻ đủ màu). Cả hàng trồi lên một lần qua `useRevealOnce`: HTML máy chủ không mang `data-reveal`, nên không có JavaScript hoặc bật giảm chuyển động thì ảnh hiện sẵn.
15. **Đánh giá (`HomeReviews`):** từ `lg` 6 ô xếp hai hàng trên lưới 315 cột (mỗi ô chiếm số cột theo tỉ lệ bề ngang), cắt xéo bằng `clip-path`, chiều cao theo nội dung; dưới `lg` xếp dọc. Một state `active` giữ ô đang sáng: rê chuột hoặc chạm thì đổi, dưới `lg` ô ở giữa màn hình tự sáng bằng `IntersectionObserver`. Các ô trồi lên một lần qua `useRevealOnce`.
16. **Sự kiện (`EventTimeline`, `HomeClosing`):** trục dọc `ol` theo thứ tự ngày. Đêm đang diễn ra hoặc sắp tới gần nhất (`pickFeaturedEvent`) là hàng lớn có đặt bàn và xem poster; các đêm khác là hàng thấp, cả hàng mở `ImageLightbox`. `followScroll` (`timelineScroll.ts`) ghi `--y`, `--k` bằng `requestAnimationFrame`, chỉ nghe cuộn khi mục ở gần màn hình; trạng thái mờ chỉ có sau khi JavaScript chạy, bật giảm chuyển động thì mọi hàng sáng. Không có JavaScript thì `page.tsx` hiện bản dự phòng bằng `noscript`. Khối đặt bàn (`HomeClosing`) là một liên kết hình ly bia: CSS vẽ nền vàng tĩnh, `pourBeer` (`beerCanvas.ts`) vẽ bia bằng canvas khi có JavaScript, mực bia và vị trí nút tính ở `beerLevel.ts`; vòng `requestAnimationFrame` chỉ chạy khi khối ở gần màn hình và tab đang mở, bật giảm chuyển động thì vẽ một lần ly đầy.
17. **Cỡ phóng theo màn hình:** cỡ chữ, chiều cao, padding, margin, gap tính bằng `vw`, `cqw`, `cqi` phải nằm trong `min()` hoặc `clamp()` có mức trần `px` hoặc `rem`. `src/styles/viewport-caps.test.ts` báo file và dòng vi phạm trong các file `.css`.

## 4. Quy ước code

Theo [AGENTS.md](../../AGENTS.md): TypeScript strict, không `any`; named export; component PascalCase, tiện ích camelCase; thụt lề 2 dấu cách; ưu tiên Tailwind hoặc CSS module, tránh style nội dòng trừ khi giá trị phải tính lúc chạy; thiết kế cho điện thoại trước.

## 5. Kiểm

`npm run lint` (ESLint 9 với `eslint-config-next` core-web-vitals và TypeScript, gồm luật React Hooks) và `npm run typecheck`. Chi tiết: [Kiểm thử](testing.md).

## 6. Màn hình chờ V6

`Preloader` dùng file `public/sites/the-hot-beer-garden/intro/the-hot-v6.v1.js` nguyên bản. Giữ nguyên từng byte, bỏ qua file khi lint và dùng tên phiên bản mới khi thay file. Nạp bằng thẻ script có nguồn riêng vì file chứa chuỗi `</script>`. Luồng tải và chuyển sang trang nằm trong [kế hoạch kỹ thuật phần E](../specs/003-performance/plan.md#25-màn-hình-chờ-và-chữ-hero-phần-e).

Bản âm thanh mở chai của màn hình chờ trước V6 ghép từ hai bản thu Creative Commons 0 (CC0) trên Freesound.

- Kinoton, [Open bottle cap](https://freesound.org/people/Kinoton/sounds/347007/).
- megashroom, [Fizzy Drink Can Pour into Glass](https://freesound.org/people/megashroom/sounds/390535/).

## 7. Tiếng nút đặt bàn trên trang chủ

`CheersButton` nạp hai bản thu MP3 khi trang đã tải xong, trình duyệt rảnh và lượt phát còn hiệu lực. Âm thanh bắt đầu khi hai ly chạm, bọt vào sau 100 ms và tắt trong 60 ms khi rời nút. Chạm trên điện thoại cho phép âm thanh tiếp tục khi mở trang đặt bàn. Nút im tiếng khi intro còn chạy hoặc khi bật giảm chuyển động. Chỉ lưu mốc `thehot:cheers-sound-at` trong localStorage sau khi Web Audio bắt đầu phát, dùng riêng với mốc màn hình chờ.

- `cheers-clink.v1.mp3`, waheegle, [glasses clinking](https://freesound.org/people/waheegle/sounds/738633/), CC0 1.0. Cắt đoạn dài 0,52 giây từ mốc 0,467 giây.
- `cheers-fizz.v1.mp3`, megashroom, [Beer Head Fizzing in Glass](https://freesound.org/people/megashroom/sounds/390333/), CC0 1.0. Cắt đoạn từ 0,25 đến 1,80 giây và giảm âm trầm.
