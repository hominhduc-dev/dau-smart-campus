# Hướng dẫn triển khai Production (Backend VPS + CSDL Supabase + Frontend Vercel)

## 1. Kiến trúc triển khai

- **Frontend (`apps/web`):** Deploy lên **Vercel** (HTTPS).
- **Backend (`apps/api` + Redis 7):** Đóng gói bằng `Dockerfile.api` và `docker-compose.prod.yml`, chạy trên VPS tại `127.0.0.1:4100`, đi qua Nginx Reverse Proxy (HTTPS + WebSocket `/socket.io/`).
- **CSDL:** Supabase PostgreSQL 17 (vùng `ap-southeast-1`, Singapore), API kết nối qua `DATABASE_URL` trong `.env.prod`. Không chạy PostgreSQL trên VPS: `docker-compose.prod.yml` chỉ có `api` và `redis`.
- **Lưu trữ ảnh:** Supabase Storage (bucket công khai `incident-photos`), upload qua REST API bằng `fetch` với `SUPABASE_SECRET_KEY`; không cần volume `dau_uploads` trên VPS (bỏ trống cấu hình thì tự fallback ổ đĩa cục bộ khi chạy dev/test).

### Địa chỉ đang chạy

- API: `https://dau-api.<IP VPS>.sslip.io` – Nginx + chứng chỉ Let's Encrypt. sslip.io tự phân giải tên miền về IP nằm trong tên, nên không cần mua tên miền; đổi sang tên miền riêng thì cấp lại chứng chỉ và sửa `NEXT_PUBLIC_API_URL`.
- Web: `https://dau-smart-campus.vercel.app` – `NEXT_PUBLIC_API_URL` trỏ tới API ở trên; `.env.prod` đặt `WEB_ORIGIN=https://dau-smart-campus.vercel.app`.

### Kết nối Supabase

- Dùng **Session pooler** (Supavisor), host `aws-1-ap-southeast-1.pooler.supabase.com`, **cổng 5432**, thêm `?uselibpqcompat=true&sslmode=require`.
- Không dùng kết nối trực tiếp `db.<ref>.supabase.co`: host này chỉ có IPv6, mạng Docker bridge trên VPS chỉ có IPv4 (lỗi `ENETUNREACH`).
- Không dùng cổng **6543** (Transaction pooler): chế độ đó không giữ phiên nên mất `LISTEN/NOTIFY` và session-level state. Cổng 5432 (session) giữ được giao dịch, `FOR UPDATE SKIP LOCKED`, prepared statements, `LISTEN/NOTIFY`.
- Giới hạn pool phía API: `DB_POOL_MAX=5` (mặc định trong code là 10) để không vượt số kết nối của gói Supabase.
- Độ trễ đo từ container API tới Supabase: khoảng 10 ms mỗi truy vấn (trung vị 5 lần `SELECT 1`).

## 2. Triển khai Backend trên VPS

Thư mục chạy trên VPS: `~/dau-smart-campus`.

1. Tạo file `.env.prod` trên VPS:
   ```env
   DATABASE_URL=postgresql://postgres.<ref>:<mat-khau>@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres?uselibpqcompat=true&sslmode=require
   DB_POOL_MAX=5
   JWT_SECRET=<chuoi-ngau-nhien-it-nhat-32-ky-tu>
   WEB_ORIGIN=https://<domain-vercel-cua-ban>
   VAPID_PUBLIC_KEY=<vapid-public-key>
   VAPID_PRIVATE_KEY=<vapid-private-key>
   VAPID_SUBJECT=mailto:quantri@dau.edu.vn
   # Lưu ảnh sự cố trên Supabase Storage (không cần volume dau_uploads trên VPS)
   SUPABASE_URL=https://<ref>.supabase.co
   SUPABASE_SECRET_KEY=<supabase-secret-key>
   SUPABASE_STORAGE_BUCKET="incident-photos"
   # Tuỳ chọn AI:
   # AI_PROVIDER=gemini
   # GEMINI_API_KEY=...
   ```
2. Khởi chạy stack:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```
3. Nạp dữ liệu demo ban đầu (nếu cần):
   ```bash
   docker compose -f docker-compose.prod.yml exec api node dist/db/seed.js
   ```
4. Cấu hình Nginx Reverse Proxy theo mẫu `deploy/nginx-api.conf` (hoặc tạo Reverse Proxy Site trong CloudPanel trỏ vào `http://127.0.0.1:4100`, bật WebSocket cho `/socket.io/`, cấp SSL Let's Encrypt).

## 3. Triển khai Frontend trên Vercel

- **Build Command:** `pnpm build:web`
- **Output Directory:** `apps/web/.next`
- **Environment Variables:**
  - `NEXT_PUBLIC_API_URL=https://<domain-api-tren-vps>`

## 4. CI/CD tự động (`.github/workflows/deploy-api.yml`)

Khi push vào `main`:
1. GitHub Actions build `Dockerfile.api` và đẩy image lên `ghcr.io/<owner>/dau-smart-campus-api:latest`.
2. Để bật bước tự động SSH deploy lên VPS, vào **GitHub Repo → Settings → Secrets and variables → Actions**:
   - **Variables:** `VPS_DEPLOY_ENABLED` = `true`
   - **Secrets:**
     - `VPS_HOST` = `<VPS_HOST>`
     - `VPS_USER` = `<VPS_USER>`
     - `VPS_SSH_KEY` = nội dung private key SSH có quyền đăng nhập vào VPS.

## 5. Migration CSDL (`.github/workflows/migrate-db.yml`)

Chạy khi push vào `main` có thay đổi `apps/api/drizzle/**`, `schema.ts`, `migrate.ts`, `drizzle.config.ts` (hoặc chạy tay bằng `workflow_dispatch`):
1. **verify-migrations:** dựng PostgreSQL 16 sạch, chạy `migrate.js` hai lần (kiểm tra idempotent) rồi seed không kèm lịch sử; đóng gói `dist/db` + `drizzle` thành artifact. Lưu ý production là PostgreSQL 17 trên Supabase.
2. **migrate-prod** (cần `VPS_DEPLOY_ENABLED=true`): chép artifact lên VPS, chạy `node dist/db/migrate.js` trong container `api` (dùng `DATABASE_URL` của Supabase), rồi kiểm tra `GET /health` có `"db":"ok"`.
