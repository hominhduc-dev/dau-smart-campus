# Nhật ký quyết định kỹ thuật

Ghi mọi quyết định ảnh hưởng tới agent khác hoặc báo cáo đồ án. Mới nhất ở trên. Mỗi mục 3–5 dòng.

```
## D<số> · YYYY-MM-DD · <tiêu đề> · <agent>
**Bối cảnh:** vì sao phải quyết định.
**Quyết định:** chọn gì.
**Hệ quả:** điều agent khác phải theo.
```

---

## D21 · 2026-12-06 · Benchmark RQ1/RQ2 bằng Node + Playwright, không dùng k6 · codex, claude
**Bối cảnh:** T19 phải đo hàng đợi IndexedDB trên trình duyệt thật (không chỉ gửi HTTP); T15 cần client Socket.IO có JWT. k6 không chạy được client Socket.IO (giao thức riêng trên WebSocket).
**Quyết định:** thêm `playwright` (devDependency của `apps/web`) cho RQ1; RQ2 dùng `socket.io-client` sẵn có trong `apps/api`. Mỗi script tự khởi động API (và web dev bản sao tạm) trên database benchmark riêng `BENCH_DATABASE_URL`, đối chiếu kết quả trực tiếp trong PostgreSQL. RQ2 đo độ trễ đầu-cuối bằng cùng một đồng hồ của tiến trình đo (tránh lệch giờ giữa máy và container).
**Hệ quả:** chạy lại theo `bench/rq1/README.md`, `bench/rq2/README.md`; kết quả commit trong `bench/rq*/results/`. Không chạy benchmark trên `dau_campus`. Số liệu là máy dev, loopback – chưa phải máy chủ 2 vCPU (NFR-06).

## D20 · 2026-12-06 · Bản web SV/GV dùng chung route, bật bằng prop `web` của MobileShell · claude
**Bối cảnh:** canvas có trang "Web – Sinh viên & Giảng viên"; trước đó màn SV/GV trên máy tính chỉ là khung 640 px ở giữa.
**Quyết định:** không thêm route. `MobileShell` nhận `web={{ active, title, sub, back }}`; từ 1024 px hiện `WebSideNav` + `WebTopBar`, ẩn TabBar và `PageHeader`, từng màn thêm lưới `lg:`. Dưới 1024 px giữ nguyên bản mobile (khác canvas: canvas dùng thanh menu ngang dưới 860 px, code dùng TabBar để thống nhất với PWA). KTV chỉ dùng mobile; Cảnh báo khẩn giữ toàn màn hình. Màn Quét QR thêm ô gõ mã (P.302, TB-P302-01) vì máy tính thường không có camera sau.
**Hệ quả:** màn mới của SV/GV phải truyền `web` và kiểm tra ở 1024/1440 px.
**Bổ sung (T25):** `WebTopBar` có ô tìm kiếm lọc ngay trên máy (sự cố của tôi, phòng, thiết bị; không dấu, không gọi API) và đường dẫn; thẻ sự cố dùng chung `components/incident-card.tsx`.

## D19 · 2026-12-05 · Duyệt phân loại: nguồn MANUAL, so khớp phân loại thay vì version · claude
**Bối cảnh:** FR-AI-04 – quản lý chấp nhận hoặc sửa phân loại AI. Phải tránh duyệt nhầm khi AI vừa đổi kết quả, nhưng không được chặn oan vì KTV đổi trạng thái (cũng tăng `version`).
**Quyết định:** `ai_source` thêm `MANUAL`; cột `classification_reviewed_at/by` (đã duyệt → job AI không ghi đè). Client gửi `expected { category, priority, aiSource }`, server so với bản hiện tại → khác thì `409 CLASSIFICATION_CHANGED`. Chấp nhận không tăng `version`; sửa tay tăng. Đổi mức: hạn dời đúng chênh lệch thời hạn (`domain/sla.ts#reprioritize`); hạn mới đã qua → `409 SLA_DEADLINE_PAST` để giao diện cảnh báo, gửi lại kèm `acknowledgePastDeadline` thì lưu và SLA engine đặt OVERDUE ngay; đang OVERDUE mà hạn mới còn ở tương lai → quay về trạng thái trước khi quá hạn (`overdueRevertTarget`), bậc chuyển cấp về 0.
**Hệ quả:** thống kê "AI đúng" (cho báo cáo) = số `incident.classification_confirm` / (confirm + `incident.reclassify` có `previousSource = LLM`) trong `audit_logs`. Migration 0004 chỉ `ADD VALUE` + `ADD COLUMN`, không dùng `'MANUAL'` trong cùng file.

## D18 · 2026-12-05 · AI phân loại: Gemini qua REST, chạy sau theo sự kiện · claude
**Bối cảnh:** T14 cần LLM phân loại sự cố nhưng không được làm chậm hay làm hỏng `POST /incidents` (RQ1), và phải chạy được khi không có khoá (CI, demo).
**Quyết định:** chủ dự án chọn **Gemini**. Gọi `generateContent` bằng `fetch` (không thêm SDK), ép JSON bằng `responseJsonSchema`, kiểm lại bằng zod; model mặc định `gemini-flash-latest`, đổi qua `AI_MODEL`. Theo cách (b) của NEXT-PHASES: tạo sự cố bằng luật, job BullMQ `ai-classify` cập nhật sau và phát `incident.classified`; chỉ ghi đè khi sự cố còn `NEW` và chưa ai sửa (`version`). Che email/SĐT/dãy số dài trước khi gửi; không gửi tên hay ID người báo.
**Hệ quả:** thêm biến `AI_*` vào `.env.example`; test dùng client giả qua `AiClassifier.useClient`, không gọi LLM thật. Đề xuất trên Dashboard/màn cảnh báo sinh từ thống kê (`GET /ai/insights`), không gọi LLM. Muốn thêm nhà cung cấp khác: viết lớp mới theo `LlmClient` trong `src/ai/gemini.ts`.

## D17 · 2026-12-05 · Responsive: khung mobile 430 → 640 px, Admin dùng menu ngăn kéo dưới 1024 px · claude
**Bối cảnh:** chủ dự án cần mọi màn dùng tốt trên mọi khổ; thiết kế chỉ có khổ điện thoại và desktop Admin.
**Quyết định:** biến `--app-w` (430 px, từ 768 px là 640 px) cho mọi khung mobile và phần tử fixed. Admin < 1024 px: thanh trên + menu ngăn kéo thay cho menu trái xếp chồng. Giữ nguyên thiết kế ở khổ điện thoại và desktop Admin.
**Hệ quả:** token mới `size.mobile-max-tablet`; `admin-sidebar` ghi đúng 260 px.

## D16 · 2026-12-05 · Thông báo/cảnh báo khẩn qua outbox với cờ broadcast · claude
**Bối cảnh:** thông báo khu vực và cảnh báo khẩn phải đến mọi người dùng, không gắn với một sự cố; cảnh báo khẩn cần người có thẩm quyền xác nhận.
**Quyết định:** bảng `alerts` + `alert_acks` (migration 0003). Sự kiện outbox mang `broadcast: true` → `audienceOf` phát cho mọi vai trò, `sync` trả cả sự kiện broadcast. `POST /alerts` kiểu `EMERGENCY` bắt buộc `confirm: true` (người phát là người xác nhận). Ack "đã xem" không ghi đè "an toàn"/"cần hỗ trợ".
**Hệ quả:** số người nhận hiện là số tài khoản đang hoạt động (chưa lọc theo khu vực thật). Phần "Tỷ lệ sử dụng tài nguyên" và đề xuất AI trên Dashboard vẫn là giả lập vì thuộc module ngoài phạm vi / T14.

## D15 · 2026-12-05 · SLA engine: BullMQ + vòng quét đối soát · claude
**Bối cảnh:** T12 cần nhắc 75%, đặt OVERDUE, chuyển cấp đúng giờ và không sót kể cả khi Redis/API gặp sự cố.
**Quyết định:** thêm `bullmq` + `ioredis` (BullMQ 6 chạy ESM cần client ioredis dựng sẵn). Job trễ đặt khi OutboxRelay phát sự kiện; bước SLA idempotent (khoá dòng + kiểm tra lại bằng `domain/sla.ts`); vòng quét đối soát mỗi `SLA_SWEEP_MS`. OVERDUE đặt cho NEW/ASSIGNED/ACCEPTED/IN_PROGRESS; ON_HOLD và AWAITING_CONFIRMATION không chạy đồng hồ. Cột mới: `sla_paused_at`, `sla_warned_at`, `escalation_level` (migration 0002).
**Hệ quả:** CI cần dịch vụ Redis. Chạy không Redis vẫn đúng, chỉ trễ tối đa một chu kỳ quét.

## D14 · 2026-12-05 · Web hai chế độ: giả lập và API thật · claude
**Bối cảnh:** T13 nối web với API, nhưng vẫn cần chạy giao diện khi không có backend (trình diễn, CI, chụp ảnh).
**Quyết định:** `NEXT_PUBLIC_API_URL` quyết định chế độ. Store Zustand vẫn là bộ nhớ đệm duy nhất; ở chế độ API mỗi action gọi REST (`lib/remote.ts`) rồi tải lại sự cố bị ảnh hưởng, Socket.IO (`lib/realtime.ts`) báo thay đổi của người khác. Thêm cột `ai_hint`, `duplicates` (migration 0001) và `POST /incidents/:id/rating`. Token cho Service Worker lưu trong IndexedDB `meta` (DB phiên bản 2).
**Hệ quả:** màn hình không đổi cách đọc dữ liệu. Danh sách tải chi tiết từng sự cố (đủ cho quy mô một trường); khi dữ liệu lớn cần endpoint gộp. Thông báo realtime lưu ở localStorage theo tài khoản.

## D13 · 2026-12-05 · Giao diện bám 100% canvas thiết kế · duc
**Bối cảnh:** So sánh cạnh nhau cho thấy app lệch thiết kế ở Trang chủ, Phòng, Báo cáo, Yêu cầu, thanh tab, Dashboard.
**Quyết định:** chủ dự án yêu cầu bám đúng 100% canvas "DAU Smart Campus – UI Design". Thanh tab có Chat (`/messages`), Trang chủ lưới 9 ô, form báo cáo chỉ có Mô tả + khối AI sơ bộ, bỏ nhãn "Hướng phát triển" (thay phần đó của D07), bỏ nút thử gửi trùng ở `/offline` (RQ1 chứng minh bằng test API).
**Hệ quả:** sửa giao diện phải đối chiếu artboard tương ứng trên canvas trước; muốn khác thiết kế thì sửa canvas trước và ghi lý do.

## D12 · 2026-12-05 · Backend NestJS 12 dạng ESM, test bằng vitest + SWC · claude
**Bối cảnh:** NestJS 12 chuyển gói lõi sang ESM; Jest chỉ chạy được gói ESM-only trên Node 24.9+.
**Quyết định:** `apps/api` là ESM (`"type": "module"`, `module: nodenext`, import tương đối có `.js`), build bằng `tsc`, test bằng vitest + `unplugin-swc` (để có decorator metadata). Validate bằng Standard Schema (zod) thay cho class-validator.
**Hệ quả:** quên đuôi `.js` sẽ lỗi lúc chạy dù `tsc` có thể không báo – chạy `pnpm test:api` trước khi báo xong.

## D11 · 2026-12-05 · Đổi Prisma sang Drizzle ORM · duc
**Bối cảnh:** Prisma 7 tải schema engine từ binaries.prisma.sh lúc generate/migrate; môi trường agent chặn host này nên không chạy và kiểm thử được backend.
**Quyết định:** dùng Drizzle ORM (thuần TypeScript, không cần binary) + `pg`, vẫn chạy trên PostgreSQL của Supabase. Schema ở `src/db/schema.ts`, migration SQL ở `drizzle/`.
**Hệ quả:** không thêm Prisma; transaction, `FOR UPDATE SKIP LOCKED`, `ON CONFLICT` viết trực tiếp bằng Drizzle – sát SQL, dễ giải thích khi bảo vệ.

## D10 · 2026-12-05 · Endpoint giả lập POST /api/incidents · claude
**Bối cảnh:** Chưa có NestJS nhưng cần chứng minh thật (không mô phỏng) rằng gửi lại không tạo trùng – RQ1.
**Quyết định:** Route Handler `app/api/incidents/route.ts` kiểm tra header `Idempotency-Key`, lưu khoá trong bộ nhớ tiến trình, trả `201` lần đầu và `200 + duplicate: true` cho bản gửi lại. Mã sự cố từ `SC-0500`.
**Hệ quả:** khi có NestJS, giữ nguyên hợp đồng (header, mã trạng thái, body `{id, duplicate}`) và đổi URL trong `lib/offline-queue.ts` + `public/sw.js`.

## D09 · 2026-12-05 · Service Worker viết tay thay vì Serwist/next-pwa · claude
**Bối cảnh:** Cần cache app shell + Background Sync; các plugin PWA phụ thuộc webpack, repo dùng Turbopack.
**Quyết định:** `public/sw.js` viết tay: precache trang shell kèm JS/CSS chúng tham chiếu, `/_next/static` cache-first, điều hướng network-first rồi fallback `/offline`, sync tag `report-queue` đọc IndexedDB và gửi lại. Chỉ đăng ký ở bản production (`components/pwa.tsx`).
**Hệ quả:** đổi cấu trúc IndexedDB phải sửa cả `lib/offline-queue.ts` và `public/sw.js`; đổi chiến lược cache phải tăng `VERSION` trong `sw.js`.

## D08 · 2026-12-05 · Thêm thư viện uqr để sinh mã QR · claude
**Bối cảnh:** Thiết kế vẽ QR giả bằng ô ngẫu nhiên; màn CSVC và phiên điểm danh cần mã quét được khi demo.
**Quyết định:** dùng `uqr` (không phụ thuộc, chạy đồng bộ, render được khi prerender) qua `components/qr-code.tsx`.
**Hệ quả:** mọi QR trong giao diện dùng `<QrCode value=… />`, không tự vẽ.

## D07 · 2026-12-05 · Code giao diện cả các màn "Hướng phát triển" · duc
**Bối cảnh:** Chủ dự án yêu cầu hoàn thiện toàn bộ giao diện như bản thiết kế, gồm cả màn ngoài phạm vi D01.
**Quyết định:** code làm bản trình diễn: dữ liệu tĩnh ở `lib/future-data.ts`, không thêm action vào store, gắn `<FutureTag />` trên mỗi màn và gom riêng nhóm "Hướng phát triển" trong menu Admin.
**Hệ quả:** không nối các màn này vào backend khi chưa có yêu cầu mới; D01 vẫn là phạm vi bảo vệ.

## D06 · 2026-12-05 · Một file hướng dẫn chung cho mọi agent · claude
**Bối cảnh:** Repo dùng chung cho Codex, Claude Code, Antigravity; hướng dẫn tách rời dễ lệch nhau.
**Quyết định:** `AGENTS.md` là nguồn chuẩn; `CLAUDE.md` chỉ import `@AGENTS.md` + phần riêng; `.agents/rules/` chỉ chứa quy tắc chuyên sâu theo ngữ cảnh.
**Hệ quả:** sửa quy tắc chung ở `AGENTS.md`, không sao chép sang file khác.

## D05 · 2026-12-05 · Mã phòng theo sơ đồ thật · claude
**Bối cảnh:** Thiết kế ban đầu dùng “Nhà A/A302”, trường thực tế là một toà 8 tầng, mã P.xxx, chia khối nhà số 1/nối/2/3.
**Quyết định:** dữ liệu phòng lấy từ `lib/floorplan.ts` (số hoá bảng sơ đồ mặt bằng của trường).
**Hệ quả:** không dùng mã kiểu “A302” trong code mới.

## D04 · 2026-12-05 · Không dùng usePathname trong thanh điều hướng · claude
**Bối cảnh:** Next.js 16 + Cache Components buộc hook đọc URL phải nằm trong Suspense, nếu không build lỗi.
**Quyết định:** mỗi trang tự truyền `active` cho `TabBar`, `TechNav`, `AdminShell`.
**Hệ quả:** trang mới phải truyền `active`.

## D03 · 2026-12-05 · Dữ liệu giả lập qua Zustand · claude
**Bối cảnh:** Backend chưa có nhưng cần demo luồng liên màn (báo cáo → điều phối → KTV → xác nhận).
**Quyết định:** `lib/store.ts` giữ trạng thái trong bộ nhớ; mỗi action ghi chú API/domain event tương ứng.
**Hệ quả:** khi có NestJS, thay action bằng gọi REST + nhận cập nhật Socket.IO, giữ nguyên giao diện.

## D02 · 2026-12-05 · Font qua @fontsource · claude
**Bối cảnh:** `next/font/google` cần mạng lúc build; môi trường CI/agent có thể chặn.
**Quyết định:** nạp Be Vietnam Pro từ `@fontsource/be-vietnam-pro` (400–800).
**Hệ quả:** không thêm `next/font/google`.

## D01 · 2026-12-05 · Phạm vi đồ án thu hẹp · duc
**Bối cảnh:** Làm một mình, dưới 3 tháng, trọng tâm realtime & độ tin cậy.
**Quyết định:** chỉ làm quản lý & điều phối sự cố; điểm danh, đặt phòng, sự kiện… là hướng phát triển.
**Hệ quả:** không code tính năng ngoài phạm vi nếu chủ dự án chưa yêu cầu.
