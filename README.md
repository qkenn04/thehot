# thehot.vn — The Hot Beer Garden

A Next.js recreation of the public [NOKTO restaurant template](https://nokto-template.vercel.app/), rebuilt from scratch with the [AI Website Cloner Template](https://github.com/JCodesMore/ai-website-cloner-template) `clone-website` workflow (template v0.6.1). It replaces the earlier `nokto-clone` attempt, which is kept separately for comparison.

## Documentation (Tài liệu)

Project documentation, written in Vietnamese, starts at [`docs/README.md`](docs/README.md): product spec and non-functional budgets, architecture, content data model, ADRs, testing, configuration, deployment, runbooks and threat model. This repo is public, so server addresses, paths and secrets are documented only in the private [`qkenn04/infra-qkenn`](https://github.com/qkenn04/infra-qkenn).

## Run locally

Requires Node.js 24 or newer.

```bash
npm ci
npm run dev        # http://localhost:3000
npm run check      # lint + typecheck + sitemap check + production build
```

`scripts/download-nokto-assets.mjs` re-downloads the images, SVGs, fonts, and icons from the source site.

## CI/CD

Every push to `main` is built and deployed to https://thehot.vn (the old https://thehot.k2-tech.dev and https://nokto.qkenn.cloud redirect there):

```
GitHub main ──poll 5 min──▶ Jenkins (qkenn-ci, WSL) ──push──▶ Harbor (qkenn-ci) ◀──pull── VPS
                            sitemap dates → check → build → smoke test              deploy.sh
                            after the deploy: notify search engines (Google Search Console, IndexNow)
```

- `Jenkinsfile` — write the sitemap dates (`ci/sitemap-lastmod.sh`, below), `docker build --target check` (lint + typecheck + `check:sitemap`), build the `runner` image with `NEXT_PUBLIC_SITE_URL` and the Umami build args (`NEXT_PUBLIC_UMAMI_WEBSITE_ID`, `NEXT_PUBLIC_UMAMI_SRC`; no website ID means no tracker), run `ci/smoke-test.sh` (which also checks the tracker matches the website ID), push `thehot/web:<commit sha>` to Harbor, then SSH to the VPS with `deploy <sha>`.
- Search engines: the *Sitemap snapshot* stage reads the live sitemap just before the deploy, and the *Notify search engines* stage after it runs `ci/notify-search.sh`: it waits until the live sitemap shows this build's dates, works out which page URLs are new or have a new `<lastmod>`, re-submits the sitemap to Google through the Search Console API (`sitemaps.submit`, with a service-account key held in Jenkins) and posts those URLs to IndexNow (Bing and others; the key is the public file `public/<key>.txt`). Google's Indexing API is never used (it only allows job postings and livestreams). The stage cannot fail the build: any problem marks it UNSTABLE and the Discord message says so. Try it without sending anything: `DRY_RUN=1 EXPECTED_LASTMOD= bash ci/notify-search.sh notify` ([docs/dev/testing.md](docs/dev/testing.md#31-báo-máy-tìm-kiếm-chạy-thử), [ADR 0009](docs/adr/0009-notify-search-engines-after-deploy.md)).
- Sitemap `<lastmod>`: the *Sitemap dates* stage runs `ci/sitemap-lastmod.sh`, which gives each page in `seo/sitemap-pages.json` the date of the last commit on `main` that touched its `sources` or `shared` paths (`git log --first-parent`, so a merged PR counts from its merge commit) and writes it to `src/generated/sitemap-lastmod.json` (git-ignored). It runs on the agent because the Docker build context has no `.git`; the file goes into the build with the rest of the context and `src/app/sitemap.ts` reads it at build time. The stage fails on a shallow clone or a listed path with no commits. Without the file (a plain local `npm run build`) the sitemap just has no `<lastmod>`, and `ci/smoke-test.sh` fails on that image.
- The VPS side (forced-command `deploy.sh`, compose stack, Nginx vhost) and the Jenkins/Harbor setup live in [`qkenn04/infra-qkenn`](https://github.com/qkenn04/infra-qkenn) (`stacks/nokto/`, `ci/`).
- `deploy.sh` waits for the container healthcheck and rolls back to the previous image if it fails; it keeps the last 3 images for manual rollback.
- Diagrams (Archify, open the HTML in a browser): [`docs/archify/nokto-architecture.html`](docs/archify/nokto-architecture.html) for the system architecture and [`docs/archify/nokto-cicd.html`](docs/archify/nokto-cicd.html) for the pipeline and its failure paths. Edit the `*.json` beside them, then run `node ~/.claude/skills/archify/bin/archify.mjs finalize <architecture|workflow> <spec.json> <out.html> --quality showcase` from `docs/archify/`.
- Test the image locally the way CI does:

  ```bash
  bash ci/sitemap-lastmod.sh
  docker build --target check .
  docker build --target runner --build-arg NEXT_PUBLIC_SITE_URL=https://thehot.vn -t thehot:local .
  ci/smoke-test.sh thehot:local
  ```

## Sự kiện tự động

```mermaid
flowchart LR
  instagram["Instagram"] -->|"Bài ảnh qua phiên Chrome"| dev["Máy dev · Chrome và systemd"]
  dev -->|"rsync qua SSH · poster trước, JSON sau"| vps["VPS · thư mục sự kiện"]
  vps -->|"Gắn chỉ đọc"| web["Next.js · trang chủ, kho sự kiện và poster"]
```

Worker đọc tối đa 12 bài ảnh từ Instagram. Caption có ngày trong 60 ngày kể từ ngày đăng được xét làm sự kiện. Các dạng như `5.12`, `5/12` và “Thứ 7 này” cần dấu hiệu như DJ hoặc line-up. Dùng giờ khi caption có dạng `Ngày: dd/mm/yyyy hh:mm`. Cùng ngày Việt Nam, thẻ nhập tay giữ tiêu đề và dùng poster, caption, link bài Instagram.

- `events.json` và `images/` phục vụ trang chủ. `archive/YYYY/MM/events.json` và `archive/YYYY/MM/images/` giữ các sự kiện theo tháng bắt đầu tại Việt Nam. Hai khu vực đều đồng bộ poster trước JSON. Chỉ poster thừa của trang chủ được dọn.
- Sửa `title` hoặc `subtitle` trong JSON của tháng để chỉnh tên hoặc phụ đề. Với ngày có sẵn trong `homeEvents`, tiêu đề nhập tay trong code được ưu tiên. Đặt `"hidden": true` để ẩn hoặc xóa trường đó để hiện lại. Giữ `id` để link đến sự kiện tiếp tục mở đúng mục.
- `review.json` trên máy dev giữ link, ngày đăng và dòng đầu của bài có dấu hiệu sự kiện nhưng chỉ ghi “tối nay”, “ngày mai” hoặc tương tự. Worker báo một lần cho mỗi lượt có sự kiện mới hoặc bài mới cần xem.
- Trước lần ghi kho đầu tiên trong ngày, worker sao lưu JSON vào `archive-backups/YYYY-MM-DD/archive/YYYY/MM/events.json` và giữ 14 ngày sao lưu gần nhất. Để phục hồi, dừng lịch đồng bộ, lấy JSON tháng cần phục hồi từ bản sao và chép lại vào `archive/YYYY/MM/events.json` trên máy dev. Poster trong kho vẫn còn. Nếu bản sao có trước khi tháng được tạo, bỏ file JSON của tháng đó ở cả hai nơi trong lần phục hồi có kiểm soát vì đồng bộ kho không xóa file đích. Mở lại lịch sau khi kiểm tra kho trên bản chạy cục bộ.

Timer chạy một lượt vào mỗi tối. Lỗi đọc hoặc bảy ngày liên tiếp đọc được bài mà không nhận sự kiện làm lượt đồng bộ thất bại, giữ bản trên VPS và gửi thông báo trên máy dev. Sáu ngày đầu có thể đồng bộ danh sách rỗng. Ảnh thừa được dọn sau khi JSON mới đã lên.

### Cài trên máy dev

Cần Google Chrome, Node.js 24+, GNOME Keyring mở khoá, `notify-send`, Bash, rsync, OpenSSH, `flock` và systemd user. Dùng checkout cố định và chạy từ thư mục gốc repo trong phiên desktop.

```bash
npm ci --omit=dev
npm ci --prefix scripts/events-worker --omit=dev
node scripts/events-worker/run.ts --login
```

Đăng nhập Instagram trong cửa sổ Chrome vừa mở, rồi đóng cửa sổ. Phiên giữ ở `~/.local/share/thehot-events/chrome-profile`. Nếu dùng `EVENTS_CHROME_PROFILE`, đặt cùng đường dẫn tuyệt đối lúc đăng nhập và trong cấu hình timer. Khi phiên hết hạn, chạy lại lệnh đăng nhập. Xem điều kiện cấp quyền truy cập tự động trong [ADR 0013](docs/adr/0013-scrape-events-from-instagram.md).

1. Tạo khoá riêng cho đồng bộ tự động. Khoá không có passphrase để timer dùng được khi chưa đăng nhập. Chỉ chép file `.pub` lên VPS.

   ```bash
   mkdir -p -m 700 ~/.ssh
   ssh-keygen -t ed25519 -N '' -f ~/.ssh/thehot-events
   ```

2. Trên VPS, dùng tài khoản chỉ dành cho đồng bộ, có quyền ghi vào thư mục dữ liệu sự kiện. Tìm đường dẫn chương trình bằng `command -v rrsync`. Gói `rsync` trên Ubuntu 26.04 của máy dev và Debian 12 cung cấp `/usr/bin/rrsync`. Chưa kiểm trên VPS. Thêm dòng sau vào `authorized_keys` của tài khoản đồng bộ, thay đường dẫn dữ liệu theo [repo hạ tầng](https://github.com/qkenn04/infra-qkenn) và chép nội dung khoá công khai vào cuối dòng. [Danh sách file gói rsync trên Debian 12](https://packages.debian.org/bookworm/amd64/rsync/filelist)

   ```text
   command="/usr/bin/rrsync -wo /path/to/events-data",restrict ssh-ed25519 <public-key>
   ```

   `rrsync -wo` chỉ cho ghi trong thư mục chỉ định. VPS gắn thư mục này chỉ đọc vào web và đặt `EVENTS_DATA_DIR` theo đường dẫn bên trong container web. Xác minh host key VPS rồi thêm vào `~/.ssh/known_hosts` trên máy dev để SSH chạy được ở chế độ tự động.

3. Chép các unit và cấu hình. Sửa `~/.config/thehot-events/env`, điền user và host vào `EVENTS_SYNC_HOST`, đường dẫn tuyệt đối của khoá vào `EVENTS_SYNC_SSH_KEY`, giữ `EVENTS_SYNC_REMOTE_DIR=.` để rsync ghi vào thư mục gốc mà `rrsync` cho phép. Vùng tạm mặc định ở `~/.local/share/thehot-events`.

   ```bash
   mkdir -p ~/.config/systemd/user ~/.config/thehot-events ~/.local/share/thehot-events
   ln -sT "$PWD" ~/.local/share/thehot-events/repo
   cp scripts/events-worker/systemd/thehot-events-* ~/.config/systemd/user/
   install -m 600 scripts/events-worker/env.example ~/.config/thehot-events/env
   ```

4. Bật timer từ phiên desktop có keyring đã mở khoá. Nếu Node đến từ trình quản lý phiên bản, điền kết quả `command -v node` vào `EVENTS_NODE` trong file env để systemd tìm được Node.

   ```bash
   systemctl --user daemon-reload
   systemctl --user enable --now thehot-events-sync.timer
   ```

### Cập nhật trên máy dev

Sau khi bản mới vào `main`, cập nhật checkout, cài dependencies, chép unit và nạp lại cấu hình systemd. Với bản thêm `captionBody`, đợi web chạy bản mới rồi cập nhật worker vì web cũ từ chối snapshot có trường này.

```bash
cd ~/.local/share/thehot-events/repo
git pull
npm ci --omit=dev
npm ci --prefix scripts/events-worker --omit=dev
cp scripts/events-worker/systemd/thehot-events-* ~/.config/systemd/user/
systemctl --user daemon-reload
```

### Kiểm và dừng

```bash
systemctl --user list-timers thehot-events-sync.timer
systemctl --user start thehot-events-sync
journalctl --user -u thehot-events-sync
systemctl --user disable --now thehot-events-sync.timer
systemctl --user stop thehot-events-sync.service
```

Ba lệnh đầu lần lượt xem lịch, chạy tay và xem số bài đã đọc cùng số sự kiện hợp lệ. Hai lệnh cuối dùng khi muốn dừng lịch và lượt đang chạy.

Để thử cục bộ, đặt [caption nguyên văn](scripts/events-worker/fixtures/DgzDgtzzgnn.txt) trong `<post-code>.txt`, thời điểm đăng theo mã bài trong `posted-at.json` và JPEG trong `<post-code>.jpg`. Dùng thư mục đích riêng cho lần thử.

```bash
EVENTS_SYNC_HOST= EVENTS_STAGING_DIR="$(mktemp -d)" EVENTS_SYNC_REMOTE_DIR="$(mktemp -d)" \
  EVENTS_FIXTURE_DIR=/path/to/fixtures scripts/events-worker/sync.sh
```

Timer chạy lúc 20:00 theo giờ máy dev, trễ ngẫu nhiên thêm tối đa 10 phút. Lần đầu bật timer, nếu chưa có mốc lưu, systemd chờ lịch kế tiếp. Sau đó, nếu máy tắt và lỡ lịch, `Persistent=true` cho chạy bù một lượt khi bật lại, vẫn áp dụng độ trễ ngẫu nhiên.

Service có thể khởi chạy trước khi mạng sẵn sàng. Khi lỗi, systemd đợi 10 phút sau mỗi lần thất bại. Giới hạn 5 lượt khởi chạy trong 2 giờ tính cả lượt đầu, tức tối đa 4 lần thử lại. Chấp nhận dùng cùng giới hạn khi Instagram chuyển sang trang đăng nhập. Hết lượt thử, timer vẫn chạy theo lịch hằng ngày.

Khi máy và mạng hoạt động, độ trễ thường khoảng một ngày cộng năm phút cache trang chủ, có thể thêm độ trễ của timer và thời gian đồng bộ. Trang chủ cập nhật khi có request sau mốc revalidation. Next.js cần quyền ghi thư mục `.next` của chính nó để lưu bản dựng lại.

## Routes

| Source | Local |
| --- | --- |
| `https://nokto-template.vercel.app/` | `/` |
| `/menu` | `/menu` |
| `/about` | `/about` |
| `/reservation` | `/reservation` |
| `/terms` | `/terms` |
| `/privacy` | `/privacy` |
| unknown paths | custom 404 |

To add or remove a page, update `seo/sitemap-pages.json` (the build fails if it drifts from `src/app`).

## How it is built

- Design tokens, fonts, and spacing come from the source stylesheet (`src/app/globals.css`). Type sizes are fluid in both viewport width and height, as on the source.
- `src/components/sites/nokto/` holds the site: `ui.tsx` (typography/layout primitives), `motion.ts` (shared animation values), `site.ts` (site data), `chrome/` (navigation dialog, fixed menu button, backdrop, footer, preloader, cursor, page transition, Lenis smooth scrolling), and one folder per page.
- Motion (`motion/react`) drives entrances and scroll reveals; Lenis provides smooth wheel scrolling.

## Reservation form

The three-step form posts to `/api/reservation`. The site emails the request to the restaurant, which calls the guest to confirm. Only SMTP acceptance opens the success screen. For local delivery and automated tests, see [configuration](docs/dev/configuration.md) and [testing](docs/dev/testing.md).

## Notes

- Inspection notes and the build brief: `docs/research/nokto/brief.md`. Comparison screenshots: `docs/design-references/nokto/`.
- The legal pages (`/terms`, `/privacy`) carry The Hot's own booking information and privacy notice (`src/components/sites/nokto/legal/content.ts`). `/privacy` describes Cloudflare Web Analytics, and Umami only in builds that load the Umami tracker (see [`docs/security/threat-model.md`](docs/security/threat-model.md)).
- Analytics (spec [`004-analytics`](docs/specs/004-analytics/spec.md)): every custom event goes through `track()` in `src/lib/analytics.ts`, which only sends allow-listed properties. Links and buttons carry `data-track*` attributes (`trackAttrs()`, usable in Server Components) and one `ClickTracker` listener sends them; Umami's own `data-umami-event` is not used because it reloads the page on same-tab links.
- Since 2026-10-14 the deployment at thehot.vn is The Hot Beer Garden's real site and search engines may index it (the `noindex` header was removed). The pages use The Hot's own content, but some NOKTO template files under `public/sites/nokto/` are still in use: `images/hero-backdrop.jpg` is the backdrop on every page (splash screen, inner pages and the desktop home intro), and `images/path.svg`, `path2.svg`, `path-horizontal.svg` and `check.svg` decorate the about and reservation pages. The owner chose to keep the backdrop for now; replacing it is planned ([ADR 0003](docs/adr/0003-allow-search-indexing.md)). The other files in that folder are no longer referenced but are still served. All of them belong to the template's owner: do not reuse them for anything new, and remove each one once nothing references it.
