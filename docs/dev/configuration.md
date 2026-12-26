# Cấu hình

> Trạng thái: Đang áp dụng · Cập nhật: 2026-12-26 · Liên quan: [Triển khai](../ops/deployment.md), [Kiểm thử](testing.md), [Kiến trúc](../architecture/ARCHITECTURE.md), [Mô hình đe doạ](../security/threat-model.md), [Tài liệu](../README.md)

Biến công khai được chốt lúc build. Cấu hình gửi mail chỉ được đọc ở server khi xử lý yêu cầu đặt bàn.

## 1. Nguyên tắc

1. Biến `NEXT_PUBLIC_*` được Next.js **đóng vào bản build** và gửi xuống trình duyệt: đổi giá trị phải build lại image, và **không bao giờ** dùng chúng cho bí mật.
2. Giá trị build cho production chỉ đặt ở `Jenkinsfile`. Không có biến thì build vẫn chạy với giá trị cho máy dev, nên dev, smoke test và image build thử không bao giờ trỏ nhầm vào số liệu hay URL thật.
3. Ứng dụng nhận mật khẩu SMTP qua biến môi trường lúc chạy. Bí mật của đường giao hàng (đăng nhập registry, khoá deploy, webhook thông báo, khoá service account cho Search Console) nằm trong Jenkins Credentials; tên, nơi giữ và cách xoay vòng ghi ở repo riêng `qkenn04/infra-qkenn`, không ghi ở đây.
4. `.env.example` dành cho Mailpit trên máy dev. Không đưa mật khẩu thật vào repo.

## 2. Biến và đầu vào build

### 2.1 Lúc build (image `runner`)

| Biến | Bắt buộc | Mặc định | Ví dụ (vô hại) | Bí mật | Dùng ở | Ghi chú |
|---|---|---|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | có cho production | `http://localhost:3000` | `https://thehot.vn` | không | `src/app/[locale]/layout.tsx` (`metadataBase`, URL trong JSON-LD), `src/app/robots.txt/route.ts`, `src/app/sitemap.ts` | Truyền bằng `--build-arg` (Jenkins đặt `SITE_URL = 'https://thehot.vn'`). Không có dấu `/` ở cuối: `sitemap.ts` tự bỏ, còn `layout.tsx` và `robots.txt/route.ts` thì không |
| `src/generated/sitemap-lastmod.json` (file, không phải biến) | có cho production | không có file | `{ "/": "2026-10-14T09:39:54+07:00" }` | không | `src/app/sitemap.ts` | Sinh bằng `bash ci/sitemap-lastmod.sh` trước `docker build` (cần `git`, `jq`, lịch sử git đầy đủ). Thiếu file: sitemap không có `<lastmod>` và smoke test báo lỗi ([ADR 0004](../adr/0004-automate-sitemap-from-page-config-and-git.md)) |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | không (có khi muốn đếm lượt truy cập) | trống: không tải tracker Umami, `/privacy` không có mục "Thống kê lượt truy cập" | `00000000-0000-0000-0000-000000000000` | không (nằm trong HTML) | `src/lib/analytics.ts` (`UMAMI_WEBSITE_ID`), `src/components/analytics/UmamiScript.tsx`, `src/components/sites/nokto/legal/content.ts` | Website ID trong Umami ([ADR 0007](../adr/0007-use-umami-and-consent-gated-ga4.md), [spec 004](../specs/004-analytics/spec.md)). Jenkins đặt `UMAMI_WEBSITE_ID` (đặt từ 2026-10-15) và truyền bằng `--build-arg`; smoke test nhận cùng giá trị để kiểm |
| `NEXT_PUBLIC_UMAMI_SRC` | không | URL tracker trên tên miền con analytics của `thehot.vn` (mặc định trong `UmamiScript.tsx`) | `https://stats.thehot.vn/ht.js` | không (nằm trong HTML) | `src/components/analytics/UmamiScript.tsx` | Chỉ có tác dụng khi có Website ID. Jenkins đặt `UMAMI_SRC` |
| `NEXT_PUBLIC_GA_ID` | không | trống: không tải GA4 | `G-XXXXXXXXXX` | không (nằm trong HTML) | `src/lib/analytics.ts`, `src/components/analytics/GoogleAnalytics.tsx` | Measurement ID của GA4, tải cho mọi khách, không có banner ([ADR 0011](../adr/0011-load-ga4-without-consent-banner.md)). Jenkins đặt `GA_ID` |
| `NEXT_PUBLIC_AEO_TRACKING_CODE` | không | trống: không tải script | | không (nằm trong HTML) | `src/lib/analytics.ts`, `src/components/analytics/AiTrafficScript.tsx` | Mã đếm lượt vào từ công cụ AI. Jenkins đặt `AEO_TRACKING_CODE` |
| `NEXT_TELEMETRY_DISABLED` | không | `1` trong `Dockerfile` | `1` | không | Next.js CLI | Tắt telemetry ẩn danh của Next.js |

### 2.2 Lúc chạy (container)

Server đọc địa chỉ SMTP, cổng, tài khoản, mật khẩu và hộp thư đích theo [mẫu](../../.env.example). Production bắt buộc STARTTLS và đủ cả năm biến, thiếu cấu hình gửi thư trả 503. Chỉ khi chạy dev với SMTP trên 127.0.0.1 mới có thể bỏ mật khẩu và dùng Mailpit không TLS.

Chạy `docker run --rm -p 127.0.0.1:1025:1025 -p 127.0.0.1:8025:8025 axllent/mailpit`. Ở terminal khác, chạy `cp -n .env.example .env.local` nếu chưa có file riêng, rồi `npm run dev`. Mở http://localhost:3000/reservation và kiểm thư tại http://localhost:8025. Khi đổi địa chỉ web, đặt `NEXT_PUBLIC_SITE_URL` khớp Origin.

| Biến | Bắt buộc | Mặc định | Ví dụ (vô hại) | Bí mật | Dùng ở | Ghi chú |
|---|---|---|---|---|---|---|
| `NODE_ENV` | có | `production` trong image | `production` | không | Next.js | |
| `PORT` | không | `3000` trong image | `3000` | không | `server.js` (standalone) | Cổng bên trong container; cổng phía máy chủ do cấu hình ở `qkenn04/infra-qkenn` quyết định |
| `HOSTNAME` | không | `0.0.0.0` trong image | `0.0.0.0` | không | `server.js` | Nghe mọi interface bên trong container; container chỉ được nối ra máy chủ qua cấu hình compose riêng |
| `EVENTS_DATA_DIR` | không | không | `/events-data` | không | Web | Thư mục dữ liệu được gắn chỉ đọc. Thiếu cấu hình thì web dùng danh sách nhập tay |

### 2.3 Worker sự kiện trên máy dev

Các biến dưới đây đặt trong file cấu hình riêng của user. Xem [mẫu env](../../scripts/events-worker/env.example) và [cách cài](../ops/events-sync.md). Script đặt `EVENTS_DATA_DIR` tới thư mục tạm cho mỗi lượt. Chuỗi ngày rỗng lưu trong `empty-streak` dưới `EVENTS_STAGING_DIR`.

| Biến | Mặc định | Nghĩa |
|---|---|---|
| `EVENTS_SYNC_HOST` | trống | Tài khoản đích theo dạng `user@host`. Trống thì thử với thư mục cục bộ |
| `EVENTS_SYNC_REMOTE_DIR` | bắt buộc | Thư mục đích. Dùng `.` để ghi vào gốc do `rrsync` giới hạn |
| `EVENTS_SYNC_SSH_KEY` | bắt buộc khi đồng bộ SSH | Đường dẫn tuyệt đối tới file khoá riêng |
| `EVENTS_STAGING_DIR` | `~/.local/share/thehot-events` | Thư mục chứa dữ liệu trung gian của lượt chạy |
| `EVENTS_CHROME_PROFILE` | `~/.local/share/thehot-events/chrome-profile` | Đường dẫn tuyệt đối tới profile Chrome riêng của worker. Dùng cùng giá trị khi đăng nhập và chạy timer |
| `EVENTS_NODE` | `node` | Đường dẫn tuyệt đối tới Node.js 24+ nếu PATH của systemd không có Node |
| `EVENTS_FIXTURE_DIR` | tắt | Thư mục caption, `posted-at.json` và JPEG để kiểm cục bộ |
| `EVENTS_FIXTURE_NOW` | giờ hiện tại | Mốc thời gian giả khi kiểm bằng `EVENTS_FIXTURE_DIR` |
| `EVENTS_EMPTY_STREAK_FILE` | `sync.sh` tự đặt | File đếm số ngày liên tiếp không có sự kiện |

### 2.4 Chạy bằng `docker-compose.yml` trên máy dev

| Biến | Mặc định | Nghĩa |
|---|---|---|
| `PORT` | `3000` | Cổng trên máy dev cho dịch vụ `app` (image `runner`) |
| `DEV_PORT` | `3001` | Cổng trên máy dev cho dịch vụ `dev` (`next dev` có hot reload) |

`docker-compose.yml` đọc thêm `.env.local` và `.env` nếu có (cả hai bị git-ignore). File compose này chỉ dùng trên máy dev; production chạy bằng compose stack ở `qkenn04/infra-qkenn`.

### 2.5 Script báo máy tìm kiếm (`ci/notify-search.sh`, chạy trên agent Jenkins)

Không vào image. Stage `Sitemap snapshot` và `Notify search engines` trong `Jenkinsfile` đặt các biến này ([ADR 0009](../adr/0009-notify-search-engines-after-deploy.md)). Chế độ đọc `report` cần đường dẫn khoá service account, dùng cùng property với `status`. Xem [Kiểm thử, mục 3.1](testing.md#31-báo-máy-tìm-kiếm-chạy-thử).

| Biến | Mặc định | Bí mật | Nghĩa |
|---|---|---|---|
| `SITEMAP_BEFORE` | trống: mọi trang coi như đã đổi | không (URL công khai và ngày) | JSON `{ "<URL trang>": "<lastmod>" }` do `snapshot` in ra trước deploy; Jenkins giữ trong biến môi trường của build |
| `GSC_KEY_FILE` | trống: bỏ qua Google, stage vàng | **có**: đường dẫn tới file khoá JSON | Khoá service account là user Full của property Search Console `sc-domain:thehot.vn`. Jenkins bind từ Jenkins Credentials chỉ trong stage Notify search engines; file khoá không bao giờ nằm trong repo |
| `GSC_SITE` | `sc-domain:<host của site URL>` | không | Property Search Console |
| `EXPECTED_LASTMOD` | `src/generated/sitemap-lastmod.json` | không | Ngày của build vừa deploy; script chỉ gửi khi sitemap production khớp đúng các ngày này. Đặt rỗng để bỏ bước này khi chạy thử trên máy |
| `INDEXNOW_URL` | `https://api.indexnow.org/indexnow` | không | Endpoint IndexNow (endpoint của từng máy tìm kiếm cũng nhận) |
| `DRY_RUN` | không đặt | không | `1`: in ra những gì sẽ gửi, không gửi gì |

`keywords` chạy từ checkout với Bash, GNU date, jq, curl, OpenSSL và Python 3.9 trở lên. Dùng cùng file khoá Google và property với `report`, nhưng truy vấn Search Analytics với quyền chỉ đọc. Khoá Serper là biến môi trường tuỳ chọn do job truyền vào. Nếu rỗng, lệnh bỏ thẻ Serper trong payload JSON. Hai header xác thực được truyền vào stdin của curl. Tên thư mục và mã định danh của bí mật trong Jenkins nằm ở repo hạ tầng.

`KEYWORD_STATE_DIR` là thư mục trạng thái tuỳ chọn của `keywords`. Job cần quyền đọc `ranks.json` và quyền ghi trong thư mục để thay `page1.json`. Dùng lại cùng thư mục qua các lượt chạy để tin có mốc so sánh. [Hợp đồng hai file](../specs/001-sitemap-automation/spec.md#134-báo-cáo-từ-khoá-google).

Khoá IndexNow **không phải bí mật**: IndexNow đọc nó từ `https://thehot.vn/<khoá>.txt`. Khoá là tên file `public/<32 ký tự hex>.txt`, nội dung file đúng bằng khoá; repo chỉ được có một file như vậy. Đổi khoá: tạo file mới bằng `openssl rand -hex 16`, xoá file cũ, cùng một PR.

### 2.6 Script kiểm Rich Results Test (`scripts/rich-results/check.mjs`, chạy trên máy dev)

Không vào image, không chạy trong CI ([ADR 0010](../adr/0010-check-rich-results-with-signed-in-chrome.md)); cách chạy ở [Kiểm thử, mục 3.2](testing.md#32-rich-results-test-script-đọc-kết-quả).

| Biến | Mặc định | Bí mật | Nghĩa |
|---|---|---|---|
| `RRT_PROFILE` | `~/.local/share/thehot-rrt/chrome-profile` | **có**: thư mục giữ phiên đăng nhập Google | Profile Chrome riêng của script, tách khỏi profile Chrome dùng hằng ngày; nằm ngoài repo, quyền `0700`. Tạo và đăng nhập bằng `check.mjs --login` |
| `RRT_HEADLESS` | không đặt | không | `1`: chạy Chrome không cửa sổ; Google thường từ chối ("Something went wrong") |

### 2.7 Xoá cache Cloudflare (`ci/purge-cache.sh`, chạy trên agent Jenkins)

| Biến | Bí mật | Nghĩa |
|---|---|---|
| `CF_ZONE_ID` | không | Mã zone `thehot.vn`, đặt trong `Jenkinsfile`, truyền làm tham số của script |
| `CF_PURGE_TOKEN` | **có** | Token chỉ để xoá cache, Jenkins nạp từ Credentials trong stage Purge Cloudflare cache |

## 3. Kiểm cấu hình

Ứng dụng không tự kiểm biến lúc khởi động. Lỗi cấu hình được bắt ở CI:

- Thiếu `NEXT_PUBLIC_SITE_URL` lúc build: `robots.txt` trỏ sitemap về `http://localhost:3000`; `ci/smoke-test.sh` kiểm `robots.txt` chứa `<SITE_URL>/sitemap.xml` nên build dừng trước khi push.
- Thiếu `src/generated/sitemap-lastmod.json`: `sitemap.ts` in cảnh báo và bỏ `<lastmod>`; smoke test kiểm mỗi `<url>` có `<lastmod>` nên build dừng.
- Website ID của Umami không khớp: Jenkins truyền cùng `UMAMI_WEBSITE_ID` cho build và cho smoke test. Có ID mà trang thiếu tracker (hoặc sai ID), hay không có ID mà trang vẫn có tracker, thì smoke test báo lỗi và build dừng.
- `ci/sitemap-lastmod.sh` tự dừng khi repo là shallow clone, khi một đường dẫn trong `seo/sitemap-pages.json` chưa có commit nào, hoặc khi thiếu `git`/`jq`.

## 4. Khác nhau theo môi trường

| Mục | dev | CI (smoke test) | prod |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | không đặt (`http://localhost:3000`) | `https://thehot.vn` | `https://thehot.vn` (cùng image đã qua smoke test) |
| `sitemap-lastmod.json` | chỉ khi tự chạy `bash ci/sitemap-lastmod.sh` | luôn có | luôn có |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | không đặt (không tracker) | như `Jenkinsfile` | như `Jenkinsfile`; tracker chỉ đếm trên `thehot.vn` (`data-domains`) |
| Lệnh chạy | `npm run dev` | `docker run` image `runner` | container do script deploy chạy |

## 5. Bí mật: nơi giữ, xoay vòng, thu hồi

Ứng dụng dùng mật khẩu riêng cho SMTP. Thu hồi mật khẩu khi lộ, thay cấu hình riêng và tạo lại container. Xem repo hạ tầng.

Đường giao hàng (Jenkins): có năm loại bí mật — thông tin đăng nhập để push image lên registry, khoá SSH deploy (chỉ chạy được lệnh deploy), file host key đã ghim của VPS, URL webhook Discord, khoá service account Google cho Search Console (không có quyền Google Cloud nào; chỉ là user của property `thehot.vn`, dùng để gửi lại sitemap). Tất cả giữ trong Jenkins Credentials và chỉ được bind trong stage cần dùng (`withCredentials` trong `Jenkinsfile`). Danh mục, chủ sở hữu và cách xoay vòng: `qkenn04/infra-qkenn`. Lộ một trong số đó: xoay ngay theo tài liệu của repo infra, rồi ghi vào [mô hình đe doạ](../security/threat-model.md) nếu cần thêm lớp bảo vệ. Khoá service account Google xoay vòng hằng năm; thu hồi bằng cách xoá khoá trong Google Cloud và gỡ service account khỏi user của property Search Console (các bước ở repo infra).

Máy dev: profile Chrome của script Rich Results Test (`RRT_PROFILE`, mục 2.6) giữ phiên đăng nhập của một tài khoản Google. Thư mục này không bao giờ nằm trong repo. Rich Results Test không đòi quyền với site được kiểm (2026-10-18 đã kiểm một đoạn code trên tên miền giả `example-test.site`), nên tài khoản dùng ở đây không cần quyền gì với Search Console hay Google Business Profile của quán. Thu hồi: Google Account → Security → Your devices → đăng xuất phiên của Chrome đó, hoặc xoá thư mục profile ([mô hình đe doạ, T11](../security/threat-model.md#33-bảng-đe-doạ)).

## 6. Cấu hình trong code

`src/i18n/routing.ts` khai báo `vi` mặc định và `en` dưới `/en`. Proxy lấy ngôn ngữ theo URL, bỏ qua API, tài nguyên Next.js và file có dấu chấm. Cookie ngôn ngữ và dò theo `Accept-Language` đều tắt. Cấu hình locale nằm trong code và dùng chung cho mọi môi trường. Xem [ADR 0015](../adr/0015-add-english-version-with-next-intl.md).

| Cấu hình | Ở đâu | Nghĩa |
|---|---|---|
| `output: "standalone"` | `next.config.ts` | Build bản chạy độc lập cho image |
| `images.qualities: [55, 75, 90]` | `next.config.ts` | Mức chất lượng ảnh được phép (ảnh nền 55, ảnh 75, ảnh nhỏ 90) |
| Chuyển hướng `/the-hot/menu` → `/menu` (308) | `next.config.ts` | Giữ link cũ của menu sách lật |
| `allowedDevOrigins: ["192.168.*.*"]` | `next.config.ts` | Cho điện thoại trong mạng LAN mở bản `next dev` |
| `devIndicators: false` | `next.config.ts` | Ẩn huy hiệu dev khi chụp so sánh |
| Cờ `illustrative` của sự kiện | `src/components/sites/the-hot/home/content.ts` | Đánh dấu chương trình minh hoạ ([mô hình dữ liệu](../architecture/data-model.md)) |

Không có cờ tính năng (feature flag) lúc chạy.
