# Runbook 002: Đồng bộ sự kiện từ Instagram thất bại

> Trạng thái: Nháp · Cập nhật: 2026-12-23 · Liên quan: [Mục lục runbook](README.md), [Đồng bộ sự kiện](../events-sync.md), [ADR 0013](../../adr/0013-scrape-events-from-instagram.md)

**Mức:** P3. Web vẫn chạy và giữ các sự kiện đã có. Nâng lên P2 khi sự kiện trong vài ngày tới chưa có trên web.

**Dấu hiệu:** máy dev hiện thông báo "Đồng bộ Instagram thất bại", hoặc `/events` thiếu bài mới.

## Kiểm nhanh

Chạy trên máy dev:

```bash
systemctl --user status thehot-events-sync.service --no-pager
journalctl --user -u thehot-events-sync -n 40 --no-pager
```

Tìm dòng `[events-worker] status=…` hoặc lỗi ngay trước dòng `Failed with result`.

| Log có | Nguyên nhân | Xử lý |
|---|---|---|
| `failed while reading captions`, `postsRead=0`, dừng sau vài giây | Chrome không mở được bài. Lần 2026-12-23 là Instagram chặn vì mở quá nhiều bài (HTTP 429) | [Mục A](#a-instagram-chặn-tạm-thời) |
| `Instagram yêu cầu đăng nhập hoặc xác minh` | Phiên đăng nhập hết hạn | [Mục B](#b-phiên-đăng-nhập-hết-hạn) |
| `Cannot find package` | Đã cập nhật code nhưng chưa cài thư viện | [Mục C](#c-thiếu-thư-viện-sau-khi-cập-nhật) |
| `oom-kill` | Unit cũ giới hạn RAM thấp hơn `MemoryMax=1536M` | Chép lại unit theo [Cập nhật trên máy dev](../events-sync.md#cập-nhật-trên-máy-dev) |
| `7 ngày liên tiếp không nhận được sự kiện` | Quán không đăng sự kiện, hoặc cách viết caption đã đổi | Mở trang Instagram của quán để so với [quy tắc nhận sự kiện](../events-sync.md) |
| `Không tìm thấy bài ảnh`, `Không tìm được poster`, `Không tìm thấy thời điểm đăng` | Instagram đổi giao diện | Sửa `scripts/events-worker/scrape.ts` bằng PR |
| Lỗi `rsync` hoặc `ssh` sau `status="ok"` | Không nối được tới VPS | Kiểm mạng và khoá đồng bộ. Lượt sau gửi lại đủ dữ liệu |

## Xử lý

### A. Instagram chặn tạm thời

Lệnh dưới in lỗi gốc mà log đang giấu. Nó mở trang của quán và một bài, không ghi dữ liệu. Chỉ chạy một lần, vì mỗi lượt mở thêm trang có thể kéo dài việc bị chặn.

```bash
cd ~/.local/share/thehot-events/repo
node --input-type=module -e '
import { scrapePosts } from "./scripts/events-worker/scrape.ts";
for await (const post of scrapePosts(AbortSignal.timeout(60000))) { console.log("Đọc được", post.code); break; }
'
```

1. `Đọc được …`: hết bị chặn. Chạy `systemctl --user start thehot-events-sync`.
2. `net::ERR_HTTP_RESPONSE_CODE_FAILURE` khi mở `/p/…`: Instagram đang từ chối. Dừng thử và để timer chạy lại vào 20:00 hôm sau. Chưa biết Instagram chặn trong bao lâu.
3. Bị chặn hơn hai ngày: tắt timer bằng `systemctl --user disable --now thehot-events-sync.timer`, nghỉ vài ngày rồi bật lại.

Không đổi tài khoản, đổi địa chỉ mạng hay tăng số lần thử để né việc chặn.

Sự kiện gấp thì nhập tay vào `homeEvents` trong `src/components/sites/the-hot/home/content.ts` bằng PR ([mô hình dữ liệu](../../architecture/data-model.md)).

### B. Phiên đăng nhập hết hạn

```bash
cd ~/.local/share/thehot-events/repo
node scripts/events-worker/run.ts --login
```

Đăng nhập trong cửa sổ Chrome vừa mở, hoàn tất bước xác minh nếu có, đóng cửa sổ, rồi chạy `systemctl --user start thehot-events-sync`.

### C. Thiếu thư viện sau khi cập nhật

```bash
cd ~/.local/share/thehot-events/repo
npm ci --omit=dev
npm ci --prefix scripts/events-worker --omit=dev
systemctl --user start thehot-events-sync
```

## Xong khi

- Log có `status="ok"` với `postsRead` lớn hơn 0, và service kết thúc bằng `Finished`.
- `https://thehot.vn/events` có sự kiện mới sau khoảng năm phút.

## Diễn tập

| Ngày | Môi trường | Người | Kết quả | Thời gian |
|---|---|---|---|---|
| Chưa diễn tập | | | | |

## Lịch sử sự cố

- **2026-12-22, 22:44 đến 22:45:** lượt đầu thiếu thư viện `zod`, lượt hai vượt giới hạn RAM. Cài thư viện, nâng giới hạn ở PR #75, lượt ba đạt.
- **2026-12-23, 10:39 và 20:08:** cả hai lượt hỏng ở `reading captions`. Kiểm lúc khoảng 22:00: trang của quán trả 200, cả năm bài mở thử trả 429. Chưa khôi phục.

## Phòng ngừa

Chưa làm: ghi mã HTTP vào log, và chỉ mở những bài chưa có trong kho. Hiện mỗi lượt mở lại tối đa 12 bài kể cả bài đã lưu.
