# Hướng dẫn triển khai Production (Backend VPS + Frontend Vercel)

## 1. Kiến trúc triển khai

- **Frontend (`apps/web`):** Deploy lên **Vercel** (HTTPS).
- **Backend (`apps/api` + PostgreSQL 16 + Redis 7):** Đóng gói bằng `Dockerfile.api` và `docker-compose.prod.yml`, chạy trên VPS tại `127.0.0.1:4100`, đi qua Nginx Reverse Proxy (HTTPS + WebSocket `/socket.io/`).

## 2. Triển khai Backend trên VPS

Thư mục chạy trên VPS: `~/dau-smart-campus`.

1. Tạo file `.env.prod` trên VPS:
   ```env
   POSTGRES_PASSWORD=<mat-khau-postgres-manh>
   JWT_SECRET=<chuoi-ngau-nhien-it-nhat-32-ky-tu>
   WEB_ORIGIN=https://<domain-vercel-cua-ban>
   VAPID_PUBLIC_KEY=<vapid-public-key>
   VAPID_PRIVATE_KEY=<vapid-private-key>
   VAPID_SUBJECT=mailto:quantri@dau.edu.vn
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
     - `VPS_HOST` = `187.77.133.167`
     - `VPS_USER` = `duc`
     - `VPS_SSH_KEY` = nội dung private key SSH có quyền đăng nhập vào VPS.
