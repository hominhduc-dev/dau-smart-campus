# Bàn giao mã nguồn và hệ thống

Tài liệu cho người nhận bàn giao DAU Smart Campus: hệ thống đang chạy trên những dịch vụ nào, cách chuyển quyền, việc phải làm ngay sau khi nhận, chạy demo và xử lý lỗi. Cách cài đặt và chạy trên máy xem [README](../README.md#bắt-đầu); chi tiết triển khai production xem [`deploy.md`](deploy.md).

> Tài liệu chỉ ghi **tên** biến và dịch vụ, không ghi giá trị bí mật. Giá trị thật được trao riêng (trực tiếp hoặc qua trình quản lý mật khẩu), không gửi qua chat công khai và không commit vào repo.

## 1. Những gì được bàn giao

| Hạng mục | Vị trí |
| --- | --- |
| Mã nguồn web + API, migration, seed | Repo GitHub này |
| Báo cáo đồ án (Word nguồn chuẩn, PDF bản in, bản chữ) | `docs/bao-cao-do-an-tot-nghiep.docx`, `.pdf`, `docs/report.md` |
| Tài liệu yêu cầu, thiết kế, triển khai | `docs/srs.md`, `docs/system-design.md`, `docs/deploy.md` |
| Sơ đồ (draw.io) | `docs/diagrams/` |
| Thực nghiệm RQ1–RQ3 và kết quả | `bench/rq1`, `bench/rq2`, `bench/rq3` |
| Hệ thống production đang chạy | Web: Vercel · API: VPS (Docker + Nginx) · CSDL và ảnh: Supabase |

## 2. Dịch vụ đang dùng

| Dịch vụ | Dùng cho | Cấu hình nằm ở | Cách bàn giao |
| --- | --- | --- | --- |
| GitHub (repo) | Mã nguồn, CI/CD | Settings của repo | Chuyển quyền sở hữu repo, hoặc người nhận tạo repo mới rồi đẩy mã lên (mục 3) |
| GitHub Actions | `ci.yml` (kiểm thử mỗi PR), `deploy-api.yml` (build image, deploy VPS), `migrate-db.yml` (migration CSDL) | Settings → Secrets and variables → Actions: secret `VPS_SSH_KEY`, `VPS_HOST`, `VPS_USER`; variable `VPS_DEPLOY_ENABLED` | Secret **không** đi theo khi chuyển repo sang tài khoản khác: phải tạo lại |
| GitHub Container Registry | Image `ghcr.io/<chủ repo>/dau-smart-campus-api` | Workflow tự đặt theo chủ repo | Đổi chủ repo thì đổi `API_IMAGE` trên VPS (mục 3) |
| Vercel | Web production (`apps/web`) | Project Settings → Environment Variables: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_QR_BASE_URL` | Chuyển project sang tài khoản/team của người nhận, hoặc import lại repo, Root Directory `apps/web` |
| VPS | API + Redis bằng Docker Compose, Nginx + HTTPS Let's Encrypt | `~/dau-smart-campus/.env.prod`, `deploy/nginx-api.conf` | Chuyển quyền truy cập máy chủ (đổi mật khẩu root/khoá SSH) hoặc dựng VPS mới theo `deploy.md` |
| Tên miền API | `dau-api.<IP VPS>.sslip.io` (sslip.io miễn phí, phân giải theo IP) | Nginx, `NEXT_PUBLIC_API_URL` | Đổi VPS thì đổi IP trong tên miền, cấp lại chứng chỉ, sửa `NEXT_PUBLIC_API_URL` và `WEB_ORIGIN` |
| Supabase | PostgreSQL 17 (session pooler cổng 5432), Storage bucket `incident-photos` | `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_STORAGE_BUCKET` trong `.env.prod` | Chuyển project sang organization của người nhận, hoặc tạo project mới rồi chạy migration + seed |
| Google AI Studio | Khoá Gemini cho AI phân loại | `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL` | Người nhận tạo khoá mới bằng tài khoản Google của mình |
| SMTP (Gmail App Password) hoặc Resend | Gửi mã OTP khi tự đăng ký | `SMTP_*` hoặc `RESEND_API_KEY` | Người nhận tạo App Password/khoá mới |
| Web Push (VAPID) | Thông báo đẩy | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Sinh cặp khoá mới: `pnpm --filter api exec web-push generate-vapid-keys` (người dùng phải bật lại thông báo) |

**Chi phí và giới hạn cần biết:** VPS tính phí theo tháng – hết hạn thì API dừng. Gói miễn phí của Supabase tự tạm dừng project khi lâu không có truy cập; vào trang quản trị Supabase để bật lại trước buổi demo. Khoá Gemini miễn phí có giới hạn số lần gọi; vượt giới hạn thì hệ thống tự dùng luật từ khoá, không lỗi.

## 3. Checklist chuyển giao

**Mã nguồn**

- [ ] Chọn một cách: *chuyển quyền* repo (GitHub → Settings → Danger Zone → Transfer ownership; lịch sử, issue, PR đi theo, địa chỉ cũ tự chuyển hướng) hoặc *đẩy sang repo mới* của người nhận (`git remote set-url origin <repo mới> && git push --all && git push --tags`).
- [ ] Gắn tag cho bản nộp, khớp với PDF báo cáo: `git tag -a v1.0.0 -m "Bản nộp đồ án" && git push --tags`.
- [ ] Tạo lại secret và variable GitHub Actions ở repo mới (mục 2).
- [ ] Trên VPS: đặt `API_IMAGE=ghcr.io/<chủ repo mới>/dau-smart-campus-api:latest` trong `.env` cạnh `docker-compose.prod.yml` (giá trị mặc định trong file đang trỏ tới chủ repo cũ), và đổi `git remote` của thư mục `~/dau-smart-campus`.

**Đổi toàn bộ secret** – người bàn giao đã biết các giá trị cũ, nên phải đổi sau khi nhận:

- [ ] `JWT_SECRET` (sinh mới: `openssl rand -base64 48`; mọi người dùng phải đăng nhập lại).
- [ ] Mật khẩu CSDL Supabase (Project Settings → Database → Reset password) → cập nhật `DATABASE_URL`.
- [ ] `SUPABASE_SECRET_KEY`, `AI_API_KEY`, `SMTP_PASS` / `RESEND_API_KEY`, cặp khoá VAPID.
- [ ] Khoá SSH vào VPS và secret `VPS_SSH_KEY`; xoá khoá SSH của người bàn giao khỏi `~/.ssh/authorized_keys`.
- [ ] Gỡ quyền của người bàn giao trên Vercel, Supabase, VPS, repo GitHub (nếu không còn cần).
- [ ] Sau khi đổi: `docker compose -f docker-compose.prod.yml up -d` trên VPS, kiểm tra `GET /health` của API và đăng nhập thử trên web.

**Dữ liệu**

- [ ] Production hiện chứa dữ liệu seed (tài khoản mẫu, mật khẩu `demo1234`). Nếu đưa vào dùng thật: đổi mật khẩu hoặc khoá các tài khoản mẫu, và **không** chạy `pnpm db:seed` trên production (lệnh này xoá toàn bộ dữ liệu).

## 4. Demo ngày bảo vệ

**Trước buổi bảo vệ 1 ngày**

- [ ] Mở web production, đăng nhập thử ba vai trò (SV, KTV, Quản lý); nếu Supabase bị tạm dừng thì bật lại.
- [ ] Chuẩn bị phương án dự phòng trên máy cá nhân: chạy đủ hệ thống local theo [README](../README.md#bắt-đầu) và thử một lượt kịch bản demo.
- [ ] Phương án cuối khi không có mạng và không chạy được API: `pnpm dev:web` không đặt `NEXT_PUBLIC_API_URL` – giao diện chạy bằng dữ liệu giả lập.
- [ ] In sẵn 1–2 nhãn QR phòng từ `/admin/facilities` để quét thật bằng điện thoại.
- [ ] Đưa dữ liệu về kịch bản ban đầu: `pnpm db:seed` (**chỉ trên DB local hoặc DB demo riêng**).

**Thứ tự demo gợi ý (5–7 phút)**

1. Ba cửa sổ ẩn danh: Sinh viên (`/home`), Quản lý (`/admin/dispatch`), KTV (`/tech`).
2. Sinh viên quét QR → báo sự cố → sự cố hiện ngay ở màn Điều phối (realtime).
3. Quản lý xem bảng điểm → Phân công → KTV nhận việc, quét QR có mặt, báo kết quả → sinh viên xác nhận.
4. Mất mạng: bản build production, DevTools → Offline → báo sự cố → bật mạng → tự gửi, không trùng.
5. Cảnh báo khẩn từ `/admin/alerts` → người nhận bấm "Tôi đã an toàn".
6. `/admin/operations`: chỉ số hiệu quả vận hành.

## 5. Kiểm thử

| Kiểm thử | Chuẩn bị | Lệnh | Kết quả mong đợi |
| --- | --- | --- | --- |
| API (Vitest) | PostgreSQL có DB `dau_campus_test`, Redis (README mục Bắt đầu) | `pnpm test:api` | 158/158 ca, 7 tệp |
| Kiểu + build API | – | `pnpm --filter api typecheck && pnpm build:api` | Không lỗi |
| Web | – | `pnpm --filter web exec next typegen && pnpm --filter web exec tsc --noEmit && pnpm --filter web exec eslint src && pnpm build:web` | Không lỗi |
| E2E (Playwright) | `pnpm db:seed`, `pnpm dev:api`, web build production nối API ở cổng 3000, `pnpm dlx playwright install chromium` | `node scripts/e2e-realtime.mjs` (và `e2e-tech`, `e2e-admin`, `e2e-offline`, `e2e-facilities`, `check-responsive`) | 6/6 kịch bản đạt; chú thích đầu mỗi file ghi chuẩn bị riêng |
| RQ1, RQ2 | Xem README trong thư mục | `node bench/rq1/run.mjs`, `node bench/rq2/run.mjs` | So với kết quả trong `bench/rq*/results/` |
| RQ3 | – | `pnpm test:rq3 && pnpm bench:rq3` | Ghi kết quả vào `bench/rq3/results/` |

CI (`.github/workflows/ci.yml`) chạy kiểm thử API và build web cho mỗi pull request và mỗi lần đẩy lên `main`.

## 6. Xử lý lỗi thường gặp

| Hiện tượng | Nguyên nhân và cách xử lý |
| --- | --- |
| API báo `ENETUNREACH` khi nối Supabase | Đang dùng host trực tiếp `db.<ref>.supabase.co` (chỉ IPv6). Dùng **Session pooler** cổng **5432** (`aws-1-ap-southeast-1.pooler.supabase.com`), thêm `sslmode=require`. Không dùng cổng 6543 |
| API không khởi động ở production, báo `JWT_SECRET chưa đặt hoặc quá yếu` | Đặt chuỗi ngẫu nhiên ≥ 32 ký tự (`openssl rand -base64 48`) |
| `pnpm db:migrate` / `pnpm db:seed` không làm gì trên Windows | Script chỉ chạy khi gọi trực tiếp theo đường dẫn kiểu Linux. Build rồi gọi hàm: `pnpm --filter api build`, sau đó trong `apps/api`: `node --input-type=module -e "import { runMigrations } from './dist/db/migrate.js'; import { seed } from './dist/db/seed.js'; await runMigrations(process.argv[1]); await seed(process.argv[1]);" <DATABASE_URL>` (xem `bench/rq1/README.md`) |
| `pnpm test:api` lỗi kết nối hoặc thiếu DB | Chưa có PostgreSQL ở `localhost:5432` hoặc chưa tạo DB `dau_campus_test`; đổi địa chỉ bằng `TEST_DATABASE_URL` |
| Web không gọi được API, lỗi CORS / Socket.IO không kết nối | `WEB_ORIGIN` của API phải đúng địa chỉ web (nhiều địa chỉ ngăn cách dấu phẩy); Nginx phải chuyển tiếp WebSocket `/socket.io/` (`deploy/nginx-api.conf`) |
| Web đã cập nhật nhưng trình duyệt vẫn hiện bản cũ | Service Worker giữ cache: DevTools → Application → Service Workers → Unregister, rồi tải lại; trên điện thoại xoá dữ liệu trang |
| Đổi `NEXT_PUBLIC_API_URL` trên Vercel không có tác dụng | Biến `NEXT_PUBLIC_*` gắn vào lúc build: phải Redeploy |
| Không nhận được mã OTP khi đăng ký | Chưa cấu hình `SMTP_*` hoặc `RESEND_API_KEY`, hoặc Gmail chặn: dùng App Password. Tài khoản seed vẫn đăng nhập được |
| Ảnh sự cố không hiển thị sau khi đổi Supabase project | Bucket `incident-photos` phải tồn tại và để công khai; ảnh cũ nằm ở project cũ |
| Cổng 3000 hoặc 4000 đang bận | Đóng tiến trình cũ, hoặc đổi `PORT` của API (sửa `NEXT_PUBLIC_API_URL` theo) |
| Đăng nhập báo quá số lần thử | Giới hạn 5 lần sai / 15 phút theo IP + email; chờ hết thời gian hoặc xoá khoá `rl:*` trong Redis |
