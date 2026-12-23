# Đồng bộ sự kiện từ Instagram

> Trạng thái: Đang áp dụng · Cập nhật: 2026-12-23 · Liên quan: [ADR 0013](../adr/0013-scrape-events-from-instagram.md), [Mô hình dữ liệu](../architecture/data-model.md), [Cấu hình](../dev/configuration.md#23-worker-sự-kiện-trên-máy-dev), [Triển khai](deployment.md)

```mermaid
flowchart LR
  instagram["Instagram"] -->|"Bài ảnh qua phiên Chrome"| dev["Máy dev · Chrome và systemd"]
  dev -->|"rsync qua SSH · poster trước, JSON sau"| vps["VPS · thư mục sự kiện"]
  vps -->|"Gắn chỉ đọc"| web["Next.js · trang chủ, kho sự kiện và poster"]
```

Worker lấy tối đa 12 mã bài ảnh từ trang Instagram của quán. Worker mở bài mới và mở lại bài có sự kiện khi thiếu poster dùng được. Caption có ngày trong 60 ngày kể từ ngày đăng được xét làm sự kiện. Các dạng như `5.12`, `5/12` và “Thứ 7 này” cần dấu hiệu như DJ hoặc line-up. Dùng giờ khi caption có dạng `Ngày: dd/mm/yyyy hh:mm`. Cùng ngày Việt Nam, thẻ nhập tay giữ tiêu đề và dùng poster, caption, link bài Instagram.

- `events.json` và `images/` phục vụ trang chủ. `archive/YYYY/MM/events.json` và `archive/YYYY/MM/images/` giữ các sự kiện theo tháng bắt đầu tại Việt Nam. Hai khu vực đều đồng bộ poster trước JSON. Chỉ poster thừa của trang chủ được dọn.
- Sửa `title` hoặc `subtitle` trong JSON của tháng để chỉnh tên hoặc phụ đề. Với ngày có sẵn trong `homeEvents`, tiêu đề nhập tay trong code được ưu tiên. Đặt `"hidden": true` để ẩn hoặc xóa trường đó để hiện lại. Giữ `id` để link đến sự kiện tiếp tục mở đúng mục.
- `posts.json` trong `EVENTS_STAGING_DIR` giữ mã bài, caption và thời điểm đăng. Worker ghi sau mỗi bài đọc thành công và dọn các bài đã rời danh sách sau khi đọc xong. Thư mục `posts/` giữ JPEG để tái sử dụng khi kho không có poster dùng được cho bài đó, ví dụ bài thứ hai cùng ngày. Hai nơi này chỉ nằm trên máy dev. Nếu sửa caption trên Instagram sau khi worker đã đọc, xóa mục theo mã bài trong `posts.json` để worker đọc lại ở lượt sau.
- `review.json` trên máy dev giữ link, ngày đăng và dòng đầu của bài có dấu hiệu sự kiện nhưng chỉ ghi “tối nay”, “ngày mai” hoặc tương tự. Worker báo một lần cho mỗi lượt có sự kiện mới hoặc bài mới cần xem.
- Trước lần ghi kho đầu tiên trong ngày, worker sao lưu JSON vào `archive-backups/YYYY-MM-DD/archive/YYYY/MM/events.json` và giữ 14 ngày sao lưu gần nhất. Để phục hồi, dừng lịch đồng bộ, lấy JSON tháng cần phục hồi từ bản sao và chép lại vào `archive/YYYY/MM/events.json` trên máy dev. Poster trong kho vẫn còn. Nếu bản sao có trước khi tháng được tạo, bỏ file JSON của tháng đó ở cả hai nơi trong lần phục hồi có kiểm soát vì đồng bộ kho không xóa file đích. Mở lại lịch sau khi kiểm tra kho trên bản chạy cục bộ.

Timer chạy một lượt vào mỗi tối. Lỗi đọc hoặc bảy ngày liên tiếp đọc được bài mà không nhận sự kiện làm lượt đồng bộ thất bại, giữ bản trên VPS và gửi thông báo trên máy dev. Sáu ngày đầu có thể đồng bộ danh sách rỗng. Ảnh thừa được dọn sau khi JSON mới đã lên.

## Cài trên máy dev

Cần Google Chrome, Node.js 24+, GNOME Keyring mở khoá, `notify-send`, Bash, rsync, OpenSSH, `flock` và systemd user. Dùng checkout cố định và chạy từ thư mục gốc repo trong phiên desktop.

```bash
npm ci --omit=dev
npm ci --prefix scripts/events-worker --omit=dev
node scripts/events-worker/run.ts --login
```

Đăng nhập Instagram trong cửa sổ Chrome vừa mở, rồi đóng cửa sổ. Phiên giữ ở `~/.local/share/thehot-events/chrome-profile`. Nếu dùng `EVENTS_CHROME_PROFILE`, đặt cùng đường dẫn tuyệt đối lúc đăng nhập và trong cấu hình timer. Khi phiên hết hạn, chạy lại lệnh đăng nhập. Xem điều kiện cấp quyền truy cập tự động trong [ADR 0013](../adr/0013-scrape-events-from-instagram.md).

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

## Cập nhật trên máy dev

Sau khi bản mới vào `main`, cập nhật checkout, cài dependencies, chép unit và nạp lại cấu hình systemd. Với bản thêm `captionBody`, đợi web chạy bản mới rồi cập nhật worker vì web cũ từ chối snapshot có trường này.

```bash
cd ~/.local/share/thehot-events/repo
git pull
npm ci --omit=dev
npm ci --prefix scripts/events-worker --omit=dev
cp scripts/events-worker/systemd/thehot-events-* ~/.config/systemd/user/
systemctl --user daemon-reload
```

## Kiểm và dừng

```bash
systemctl --user list-timers thehot-events-sync.timer
systemctl --user start thehot-events-sync
journalctl --user -u thehot-events-sync
systemctl --user disable --now thehot-events-sync.timer
systemctl --user stop thehot-events-sync.service
```

Ba lệnh đầu lần lượt xem lịch, chạy tay và xem số bài đã đọc (`postsRead`), số trang bài worker mở (`postsOpened`) và số sự kiện hợp lệ. `postsRead` tính cả bài lấy từ bộ nhớ. Hai lệnh cuối dùng khi muốn dừng lịch và lượt đang chạy.

Để thử cục bộ, đặt [caption nguyên văn](../../scripts/events-worker/fixtures/DgzDgtzzgnn.txt) trong `<post-code>.txt`, thời điểm đăng theo mã bài trong `posted-at.json` và JPEG trong `<post-code>.jpg`. Dùng thư mục đích riêng cho lần thử.

```bash
EVENTS_SYNC_HOST= EVENTS_STAGING_DIR="$(mktemp -d)" EVENTS_SYNC_REMOTE_DIR="$(mktemp -d)" \
  EVENTS_FIXTURE_DIR=/path/to/fixtures scripts/events-worker/sync.sh
```

Timer chạy lúc 20:00 theo giờ máy dev, trễ ngẫu nhiên thêm tối đa 10 phút. Lần đầu bật timer, nếu chưa có mốc lưu, systemd chờ lịch kế tiếp. Sau đó, nếu máy tắt và lỡ lịch, `Persistent=true` cho chạy bù một lượt khi bật lại, vẫn áp dụng độ trễ ngẫu nhiên.

Service có thể khởi chạy trước khi mạng sẵn sàng. Khi lỗi, máy dev hiện thông báo và lượt đó dừng, không tự thử lại; timer chạy lại vào ngày hôm sau. Xử lý theo [runbook 002](runbooks/002-events-sync-failed.md).

Khi máy và mạng hoạt động, độ trễ thường khoảng một ngày cộng năm phút cache trang chủ, có thể thêm độ trễ của timer và thời gian đồng bộ. Trang chủ cập nhật khi có request sau mốc revalidation. Next.js cần quyền ghi thư mục `.next` của chính nó để lưu bản dựng lại.
