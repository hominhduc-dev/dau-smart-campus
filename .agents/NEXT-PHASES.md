# Bàn giao giai đoạn cuối – DAU Smart Campus

> Tài liệu cho agent nhận phần việc còn lại (Claude Code hoặc agent khác).
> Viết ngày 05/12/2026, tại commit `ad27c33` trên `main`. Đọc cùng `AGENTS.md` (luật chung, bắt buộc) và mục mới nhất của `HANDOFF.md`.
> Yêu cầu chi tiết (mã FR/NFR, tiêu chí, trạng thái): `docs/srs.md` §8 liệt kê yêu cầu còn mở theo task. Kiến trúc và hướng dẫn mở rộng: `docs/system-design.md` §14.

## 1. Dự án đang ở đâu

Cập nhật 2026-12-06 (`main` = `08df7ce`). Phần code đã xong khoảng 85%. Cả web lẫn API đều chạy thật và đã nối với nhau.

| Phần | Trạng thái | Ở đâu |
| --- | --- | --- |
| Giao diện 34 route, bám 100% canvas thiết kế (D13), responsive (D17) | xong | `apps/web` |
| Bản web SV/GV ≥ 1024 px: `WebSideNav`, `WebTopBar`, prop `web` của `MobileShell` (D31, T34, PR #2) | xong | `components/web/web-nav.tsx` |
| PWA offline: Service Worker viết tay, hàng đợi IndexedDB, Background Sync | xong | `public/sw.js`, `lib/offline-queue.ts` |
| Backend lõi: JWT + RBAC, sự cố idempotent, outbox, vòng đời, khoá lạc quan, điều phối chấm điểm, chat, Socket.IO + `sync` | xong | `apps/api/src/{auth,incidents,realtime,domain}` |
| Web ↔ API hai chế độ (D14) | xong | `lib/api.ts`, `lib/remote.ts`, `lib/realtime.ts` |
| SLA engine: BullMQ + vòng quét đối soát (D15) | xong | `apps/api/src/sla` |
| Thông báo khu vực, cảnh báo khẩn, Dashboard, Nhật ký, cấu hình SLA, tài khoản (D16) | xong | `apps/api/src/{alerts,admin}` + màn Admin |
| AI phân loại bằng Gemini, rơi về luật từ khoá (D18, T14) + duyệt phân loại ở Quản lý sự cố (D19, T23) | xong | `apps/api/src/ai`, `admin/incidents/classification-box.tsx` |
| Cơ sở vật chất & QR nối API (T18) | **PR #1 mở, đang xung đột** | xem Giai đoạn B |
| Thí nghiệm RQ1–RQ3, triển khai, báo cáo | **chưa** | |

Kiểm thử hiện có:
- API: 73 test vitest trên PostgreSQL + Redis thật (PR #1 nâng lên 85).
- `scripts/e2e-realtime.mjs` và `scripts/e2e-admin.mjs`: Playwright, 3 vai trò, chế độ API.
- `scripts/check-responsive.mjs`: đo tràn ngang 34 route ở 4 khổ màn hình.

## 2. Dựng môi trường trên máy chủ dự án

```bash
pnpm install
docker compose up -d                      # postgres:16 (tự tạo DB dau_campus_test) + redis:7
cp apps/api/.env.example apps/api/.env    # giữ nguyên là chạy được ở local
pnpm db:migrate && pnpm db:seed           # 14 bảng, dữ liệu demo, mật khẩu chung demo1234
pnpm dev:api                              # http://localhost:4000 – /health phải trả "sla":"bullmq"
echo "NEXT_PUBLIC_API_URL=http://localhost:4000" > apps/web/.env.local
pnpm dev:web                              # http://localhost:3000
```

Tài khoản demo:
- `minhanh@st.dau.edu.vn` (sinh viên)
- `tung.dt@dau.edu.vn` (giảng viên)
- `b.tv@dau.edu.vn` (KTV AV)
- `f.hv@dau.edu.vn` (KTV điện nước)
- `quantri@dau.edu.vn` (quản lý)

Ở màn đăng nhập có nút "Đăng nhập nhanh khi demo".

Không đặt `NEXT_PUBLIC_API_URL` thì web chạy bằng dữ liệu giả lập. Chế độ này phải luôn build và chạy được, vì CI và ảnh chụp thiết kế đều dùng nó.

## 3. Bẫy đã gặp, đừng lặp lại

- **BullMQ 6 chạy ESM** không tự nạp `ioredis`. Phải truyền client `new Redis(url, { maxRetriesPerRequest: null })` dựng sẵn (xem `sla.module.ts`). Truyền `{host, port}` thì log lỗi vô hạn, tiến trình phình bộ nhớ.
- **NestJS 12 ESM:** import tương đối phải có đuôi `.js`. Guard toàn cục bỏ qua ngữ cảnh không phải HTTP (WebSocket).
- **Validate:** dùng `@Body({ schema })`, `@Query({ schema })`, `@Param(name, { schema })` với zod 4. Không dùng class-validator.
- **Drizzle:** sửa `src/db/schema.ts` rồi chạy `pnpm --filter api db:generate --name <tên>`. Không sửa tay file SQL trong `drizzle/`. Migration hiện có: 0000 đến 0003.
- **Next 16:** `cacheComponents` đang bật. Không gọi `Date.now()` khi render, không dùng `usePathname` trong component dùng chung. React Compiler lint cấm `setState` đồng bộ trong `useEffect`; dùng giá trị suy ra (xem `admin/sla/sla-view.tsx`).
- **Zustand:** selector không trả về mảng hay đối tượng mới. Store có kiểu tường minh `UseBoundStore<StoreApi<AppState>>` để tránh vòng suy luận kiểu với `remote.ts`.
- **`next start` cũ còn chạy** (tiến trình `next-server`) sẽ phục vụ bản build đã xoá và trả 500. Trước khi chạy lại, dừng nó bằng `pkill -f next-server`.
- **Sự kiện realtime:** mọi thay đổi dữ liệu, outbox và audit nằm trong cùng một transaction. Không phát Socket.IO trực tiếp từ service. Sự kiện cho mọi người dùng thì gắn `broadcast: true` vào payload (D16).
- **Prisma đã bị loại (D11):** proxy chặn tải engine. Không quay lại Prisma.
- **Không thêm** `Co-Authored-By`, link phiên hay dòng ghi công AI vào commit hoặc PR. Commit với danh nghĩa chủ repo.

## 4. Việc còn lại theo thứ tự đề xuất

### Giai đoạn A – AI phân loại bằng LLM (T14)

**Hỏi chủ dự án trước** (AGENTS.md mục 10: gửi dữ liệu ra ngoài, dịch vụ trả phí):
- Dùng nhà cung cấp nào: Claude, OpenAI hay Gemini?
- Đã có API key chưa?
- Có cần ẩn tên người báo trước khi gửi mô tả ra ngoài không?

Yêu cầu:
- Module `apps/api/src/ai/`:
  - Hàm `classify(text, room, categories)` trả `{ category, priority, confidence, note, hint, source }`.
  - Timeout mặc định 3 giây (`AI_TIMEOUT_MS`).
  - Lỗi, quá giờ hoặc JSON sai thì rơi về `classifyByRules` và đặt `source: "RULE_FALLBACK"`.
  - Ép LLM trả JSON theo zod schema, sai schema coi như lỗi.
- **Không gọi LLM trong transaction tạo sự cố.** Hai cách:
  - (a) Gọi trước transaction, có timeout.
  - (b) Tạo sự cố với luật dự phòng, rồi worker BullMQ `ai-classify` cập nhật sau và phát sự kiện `incident.classified`.

  Cách (b) giữ `POST /incidents` nhanh và đúng luận điểm hướng sự kiện, nên chọn cách này. Khi đó cần đổi hạn SLA nếu mức ưu tiên thay đổi; `SlaScheduler` tự đặt lại job theo sự kiện.
- Không có API key (`AI_PROVIDER` trống) thì hệ thống vẫn chạy bình thường bằng luật dự phòng. CI không gọi LLM thật; test dùng client giả.
- Thay phần giả lập bằng dữ liệu thật:
  - Khung "Đề xuất tối ưu từ AI" trên Dashboard: có thể sinh từ thống kê, ví dụ thiết bị hỏng lặp lại theo `equipment_code`, không nhất thiết gọi LLM.
  - Hộp "AI phân tích báo cáo" ở màn `/admin/alerts`.
- Ghi lý do chọn nhà cung cấp vào DECISIONS.

**Xong khi:**
- Test bao các nhánh: LLM trả đúng, quá giờ, JSON sai, không có key.
- `/admin/incidents` hiện nguồn phân loại thật.
- Audit có dòng `ai.classify`.

### Giai đoạn B – Hoàn thiện phần còn giả lập trong phạm vi

1. **T18 – Cơ sở vật chất & QR – đã có PR #1 (`minhduc-dev/clever-babbage-sed274`), chưa merge.**
   - PR xung đột với `main` sau khi merge PR #2 ở: `messages/messages-view.tsx`, `rooms/[slug]/room-view.tsx`, `scan/scan-view.tsx`, `.agents/DECISIONS.md`, `.agents/HANDOFF.md`. Khi gộp, giữ cả phần `lg:` của bản web (D20) lẫn thay đổi của T18; ô gõ mã ở màn Quét (`resolveCode`) phải dùng mã phòng/thiết bị từ API thay vì `ROOMS`/`EQUIPMENT` mock nếu T18 đổi nguồn dữ liệu.
   - Lỗi đã ghi khi review, sửa trước khi merge: commit ký tên `Claude <noreply@anthropic.com>` và mô tả PR có dòng "Generated by Claude Code" (trái AGENTS.md §8 – viết lại tác giả trên nhánh, không đụng `main`); mặc định `QR base` trỏ `https://dau.edu.vn` (nên lấy từ env, mặc định là origin web); PR lẫn commit nhận T20; kiểm tra `expected` khi sửa thiết bị bỏ qua `name`; tiền tố QR vé sự kiện `/e/…` trùng tiền tố QR thiết bị.
   - Kiểm tra sau khi gộp: API typecheck + test + build; web typegen → tsc → eslint → build cả hai chế độ; `check-responsive.mjs`.
   - API: `GET/POST/PATCH /rooms`, `/equipment` (quản lý), đổi trạng thái thiết bị kèm audit.
   - Màn `admin/facilities/facilities-view.tsx` đang đọc `EQUIPMENT` từ `lib/mock-data.ts`.
   - "In nhãn QR hàng loạt": tạo trang in hoặc PDF bằng `uqr`, đã có `components/qr-code.tsx`.
2. **Còn giả lập, cân nhắc nếu kịp:**
   - Công tắc "Chỉ tính giờ làm việc" ở Cấu hình SLA: engine chưa hỗ trợ. Nếu làm, viết hàm thuần trong `domain/sla.ts` kèm test.
   - Ma trận quyền ở màn Tài khoản: RBAC thật đang nằm trong code.
   - Lọc người nhận cảnh báo theo khu vực thật. Hiện `recipients` là tổng số tài khoản đang hoạt động.

Các màn ngoài phạm vi (điểm danh, đặt phòng, sự kiện, trợ lý AI, đồ thất lạc) giữ là giao diện trình diễn (D07). **Không nối backend cho các màn này.**

### Giai đoạn C – Kiểm thử, thí nghiệm, triển khai

1. **T10 – E2E trong CI:**
   - Chuyển `scripts/e2e-*.mjs` thành `@playwright/test` ở `apps/web/e2e/`.
   - Thêm job CI dựng API + web ở chế độ API (Postgres + Redis service).
   - Thêm devDependency `@playwright/test` và ghi DECISIONS.
2. **T19 – RQ1, độ tin cậy:** script ở `bench/rq1/` đo:
   - N báo cáo gửi khi offline rồi online lại: số mất bằng 0, số trùng bằng 0.
   - M request song song cùng `Idempotency-Key`: tạo đúng 1.
   - Dừng API giữa chừng (kill tiến trình sau khi commit, trước khi relay phát): sự kiện vẫn phát sau khi khởi động lại, vì outbox.
   - Xuất CSV + bảng kết quả.
3. **T15 – RQ2, realtime:** k6 (có thư viện socket.io hoặc k6 ws) ở `bench/rq2/`:
   - 50 / 200 / 500 client kết nối.
   - Đo độ trễ từ lúc tạo sự cố hoặc phát cảnh báo khẩn đến lúc client nhận, báo p50/p95/p99.
   - Ghi cấu hình máy đo.
4. **T20 – RQ3, điều phối:** script mô phỏng ở `bench/rq3/`:
   - Dùng cùng bộ sự cố và nhân viên, so `scoreCandidates` với phân công tuần tự (round-robin) và "người rảnh nhất".
   - Chỉ số: thời gian hoàn thành trung bình, tỷ lệ đúng SLA, độ lệch tải.
   - Trọng số công thức **không được đổi** nếu chưa hỏi chủ dự án.
5. **T21 – Triển khai:**
   - `Dockerfile` cho api (Node 22) và web (Next standalone), `docker-compose.prod.yml` với Nginx reverse proxy (WebSocket upgrade cho `/socket.io`) + HTTPS.
   - Biến môi trường production: `JWT_SECRET` mới, `WEB_ORIGIN` đúng domain, `DATABASE_URL` (Supabase session pooler hoặc Postgres trên VPS), `REDIS_URL`.
   - Viết `docs/deploy.md`.
   - **Hỏi chủ dự án** chọn VPS hay dịch vụ nào trước khi làm (có thể tốn phí).

### Giai đoạn D – Báo cáo đồ án và slide (T22, chủ dự án làm chính, agent hỗ trợ)

- Sơ đồ ERD từ `schema.ts`.
- Sơ đồ kiến trúc: web PWA → API → PostgreSQL/Redis, outbox → Socket.IO.
- Sơ đồ tuần tự cho báo sự cố offline và cảnh báo khẩn.
- Máy trạng thái của sự cố.
- Bảng kết quả RQ1–RQ3 từ giai đoạn C.
- Ảnh chụp màn hình lấy từ `docs/screenshots/` hoặc chụp lại bằng Playwright.

## 5. Quy trình mỗi phiên

1. Làm theo `.agents/workflows/start-session.md`: đọc HANDOFF, TASKS, `git status`, nhận task, tạo nhánh `claude/<loại>/<mô-tả>`.
2. Trình bày kế hoạch 3–6 bước cho chủ dự án trước khi sửa code. Hỏi trước nếu đụng các mục ở AGENTS.md mục 10.
3. Kiểm tra trước khi báo xong:
   - API: `pnpm --filter api typecheck && pnpm test:api && pnpm --filter api build`
   - Web: `pnpm --filter web exec next typegen && pnpm --filter web exec tsc --noEmit && pnpm --filter web exec eslint src && pnpm build:web`, chạy ở **cả hai** chế độ khi sửa web.
   - Sửa giao diện thì chạy lại `scripts/check-responsive.mjs`. Sửa luồng thì chạy lại `scripts/e2e-*.mjs`.
4. Cuối phiên làm theo `.agents/workflows/end-session.md`: cập nhật TASKS, thêm mục mới lên đầu HANDOFF, ghi DECISIONS nếu có quyết định kỹ thuật. Commit theo Conventional Commits tiếng Việt, merge fast-forward vào `main`, push.
