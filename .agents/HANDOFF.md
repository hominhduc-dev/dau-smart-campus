# Nhật ký bàn giao

Mỗi phiên làm việc **thêm một mục mới lên đầu** (mới nhất ở trên). Giữ tối đa 10 mục; mục cũ hơn chuyển sang `.agents/archive/HANDOFF-<năm>.md`.

## Mẫu

```
## YYYY-MM-DD HH:mm · <agent> · <task ID>
**Đã làm:** 1–3 gạch đầu dòng, kèm commit/nhánh.
**Kiểm tra:** lệnh đã chạy và kết quả (tsc / eslint / build / test).
**Dở dang:** việc chưa xong, file đang sửa dở.
**Tiếp theo:** bước cụ thể + lệnh để bắt đầu.
**Câu hỏi cho chủ dự án:** (nếu có)
```

---

## 2026-12-06 · claude · T20 (RQ3, NFR-08)

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`)
- `bench/rq3`: mô phỏng sự kiện rời rạc gọi đúng `scoreCandidates` của API (không đổi trọng số). So 4 chiến lược: chấm điểm, round-robin, người rảnh nhất, round-robin theo tổ.
  - Cấu hình: 2 đội (5 KTV seed / 10 KTV mở rộng) × 3 mức tải × 30 seed × 2 mô hình tay nghề (chính + độ nhạy) = 1 440 lượt.
  - So sánh theo cặp (common random numbers), CI 95 % theo t.
  - Sự cố khẩn được làm ngay (tạm dừng việc thường, làm tiếp phần còn lại).
- Kết quả `results/summary.md` + `runs.csv`, tất định từng byte. README ghi giả định, kết quả và giới hạn. Script gốc `pnpm bench:rq3`, `pnpm test:rq3`.
- Kết quả chính: chấm điểm có thời gian hoàn thành TB thấp nhất ở cả 6 cấu hình. Giảm 65–91 % so với round-robin / người rảnh nhất, 12–58 % so với theo tổ. Đạt SLA 96–99 %.
  - Độ nhạy: vẫn thắng round-robin và theo tổ; thua người rảnh nhất 3 % ở đội 10 KTV tải thấp.
  - **Cân bằng tải không đạt:** CV phút làm việc cao hơn round-robin / người rảnh nhất. NFR-08 → 🟡.
  - Đội seed không có KTV PCCC → SLA khẩn ~60 % ở mọi chiến lược.
- Docs: `srs.md` NFR-08 + §8; `system-design.md` §6; D21; T20 xong; AGENTS §2 thêm lệnh.

**Kiểm tra:** `pnpm test:rq3` (12 test), `tsc -p bench/rq3/tsconfig.json`, chạy `pnpm bench:rq3` hai lần cho kết quả giống hệt. Không sửa code `apps/`, nên không chạy lại test web/API.

**Dở dang:** không.

**Tiếp theo:** đưa bảng "Kết quả chính" và mục "Điều cần nói rõ khi bảo vệ" trong `bench/rq3/README.md` vào chương thực nghiệm. Có dữ liệu thật thì sửa `params.ts`, chạy `pnpm bench:rq3`.

**Câu hỏi cho chủ dự án:** NFR-08 có vế "giảm độ lệch tải" mà mô phỏng cho thấy chấm điểm không đạt so với round-robin. Anh chọn diễn đạt lại thành "giữ hàng đợi mỗi KTV ngắn", hay giữ nguyên và báo cáo là đạt một phần? Không đổi trọng số khi chưa có quyết định của anh.

---

## 2026-12-06 · claude · T18 (FR-ROOM-04, 05)

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`)
- Phòng cố định (D20): `lib/floorplan.ts#ROOM_CELLS` (135 phòng, `WC <tầng>.<thứ tự>`, `roomSlug`, `roomKind`) → seed `apps/api/src/db/rooms.data.ts`; test `rooms-data.test.ts` so khớp mã/slug/tầng/khối/dãy. Phòng Lab sửa về tầng 8 theo sơ đồ. Web tra phòng qua `ALL_ROOMS` (mock-data), `/rooms/[slug]` và `/report/[target]` sinh tĩnh đủ 135 phòng.
- API thiết bị (`src/rooms/equipment.*`): `GET /equipment` (QL, số liệu từ sự cố thật), `GET /equipment/:code` (công khai), `POST /equipment` (Idempotency-Key, mã `TB-<SLUG>-NN` server sinh dưới khoá dòng phòng), `PATCH /equipment/:code` (`expected`, 409 `EQUIPMENT_CHANGED` / `OPEN_INCIDENTS` / `MOVE_BLOCKED`). Outbox `equipment.created/updated` + audit cùng transaction.
- Web: `/admin/facilities` nối API (form thêm/sửa RHF + Zod, tải QR PNG, gợi ý thay thế theo luật, chế độ giả lập áp cùng luật); `/admin/facilities/print` in nhãn A4 3 × 5 theo tầng/loại; `lib/qr.ts` (`NEXT_PUBLIC_QR_BASE_URL`); route chuyển hướng `/r/[slug]`, `/e/[code]`; trang báo sự cố lấy thiết bị từ API (thiết bị thêm sau, đã chuyển phòng); trang phòng lấy thiết bị từ API. Nhãn nhật ký `equipment.create/update`.
- Docs: `srs.md` FR-ROOM-01/02/04/05; `system-design.md` §8, §8.3, §9.2, §9.3, §10.3, §13; README API; D20; T18.

**Kiểm tra:** API typecheck + 85 test (12 mới) + build. Web typegen, tsc, eslint, build cả hai chế độ. Chế độ API: `e2e-facilities.mjs` (mới), `e2e-admin.mjs`, `e2e-realtime.mjs`, `check-responsive.mjs` (thêm trang in) qua; xem PDF in 15 nhãn/trang. Chế độ giả lập: thử thêm/sửa thiết bị, cảnh báo, chuyển hướng QR.

**Dở dang:** không. Còn lại ngoài T18: ô WC trên `/map` chưa nối mã `WC x.y`; trang báo sự cố rút gọn tên thiết bị còn 2 từ (thiết kế cũ).

**Tiếp theo:** anh Đức xem lại rồi merge vào `main`. Khi triển khai (T21) đặt `NEXT_PUBLIC_QR_BASE_URL` = địa chỉ web thật trước khi in nhãn. Chạy thử: `pnpm db:seed && pnpm dev:api`, web build với `NEXT_PUBLIC_API_URL=http://localhost:4000`, rồi `node scripts/e2e-facilities.mjs`.

---

## 2026-12-05 23:03 · claude · T23 (FR-AI-04)

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`, đã merge `main` 134ad26)
- API: `POST /incidents/:id/classification/confirm` và `PATCH /incidents/:id/classification` (QL). So khớp `expected` thay vì `version` (D19). Sửa tay: nguồn `MANUAL`, hạn SLA dời theo mức (`domain/sla.ts#reprioritize`), hạn mới đã qua → `409 SLA_DEADLINE_PAST` cho tới khi đồng ý; hạ mức khi OVERDUE → quay về trạng thái trước (`domain/lifecycle.ts#overdueRevertTarget`). Sự kiện `incident.classification_confirmed`, `incident.reclassified`; audit `incident.classification_confirm`, `incident.reclassify`. Job AI không ghi đè phân loại đã duyệt. Migration 0004.
- Web: `admin/incidents/classification-box.tsx` (Chấp nhận / Sửa phân loại, form RHF + Zod, cảnh báo hạn quá khứ → "Vẫn lưu", gợi ý phân công lại khi đổi danh mục), action store `confirmClassification` / `reclassify` (chế độ demo áp cùng luật), thông báo cho KTV/người báo khi đổi mức. Phụ đề `/admin/incidents` đúng theo chế độ + "Đang tải sự cố…". Nhãn nhật ký cho `ai.classify` và hai hành động mới.
- Docs: `srs.md` FR-AI-01/02/04/05 → ✅; `system-design.md` §7, §8, §8.1–8.3, §9.2, §9.3; README API; D19; T23.

**Kiểm tra:** API typecheck + 73 test (13 mới) + build; migration 0004 chạy trên DB sạch và DB dev. Web typegen, tsc, eslint, build cả hai chế độ. `e2e-admin.mjs` (thêm bước chấp nhận SC-0127, sửa SC-0122 có cảnh báo hạn quá khứ, thấy dòng nhật ký), `e2e-realtime.mjs`, `check-responsive.mjs` qua; thử tay chế độ giả lập.

**Dở dang:** không.

**Tiếp theo:** anh Đức xem lại T14 + T23 rồi merge nhánh vào `main`; sau đó T18.

---

## 2026-12-05 23:00 · claude · tài liệu SRS + thiết kế hệ thống

**Đã làm:**
- `docs/srs.md`: yêu cầu FR (11 nhóm) và NFR có mã, ưu tiên MoSCoW, trạng thái hiện thực ✅/🟡/⬜/⛔, trỏ tới code và test; 5 use case; truy vết RQ1–RQ3; §8 liệt kê yêu cầu còn mở theo task.
- `docs/system-design.md`: kiến trúc, 10 sơ đồ Mermaid (kiến trúc, use case, 4 sơ đồ tuần tự, máy trạng thái, ERD 14 bảng, luồng hai chế độ web, triển khai), từ điển dữ liệu, bảng endpoint + sự kiện, điều phối, SLA, độ tin cậy, bảo mật, hướng dẫn mở rộng cho agent.
- Sửa lệch tên hành động nhật ký: seed và màn Nhật ký dùng `incident.status_change` như API.
- AGENTS.md, README, NEXT-PHASES trỏ tới hai tài liệu.

**Kiểm tra:** render thử 10 sơ đồ Mermaid (đều hợp lệ); đối chiếu endpoint, bảng, trạng thái, sự kiện với code; API 42 test; web tsc + eslint.

**Quy ước mới:** sửa hành vi thì cập nhật `srs.md` (trạng thái yêu cầu) và `system-design.md` trong cùng commit.

---

## 2026-12-05 22:32 · claude · T14

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`)
- API `src/ai/`: `GeminiClient` (fetch, `responseJsonSchema`), `classify()` thuần có timeout `AI_TIMEOUT_MS` và rơi về `classifyByRules`, che email/SĐT/MSSV trước khi gửi. `AiService.run` + `AiScheduler`: sau `incident.created` → job BullMQ `ai-classify` → transaction cập nhật phân loại + hạn SLA + outbox `incident.classified` + audit `ai.classify`. `GET /ai/insights` (đề xuất từ thống kê + báo cáo khẩn mới nhất). `/health` báo `ai`.
- Web: `/admin/incidents` hiện nguồn thật (LLM / luật từ khoá) + gợi ý cho KTV; Dashboard "Đề xuất tối ưu từ AI" và hộp "AI phân tích báo cáo" ở `/admin/alerts` lấy từ `/ai/insights` (chế độ giả lập giữ nguyên); quản lý nhận thông báo khi AI đổi mức ưu tiên.

**Kiểm tra:** API typecheck + 60 test (18 mới: LLM đúng, quá giờ, không phải JSON, sai schema, lỗi HTTP, không có key, che dữ liệu, hợp đồng REST Gemini, e2e áp kết quả / fallback / stale / luồng sự kiện / insights) + build. Web typegen, tsc, eslint, build cả hai chế độ. `scripts/e2e-admin.mjs`, `scripts/e2e-realtime.mjs`, `scripts/check-responsive.mjs` qua hết. Chạy thật với `AI_PROVIDER=gemini` + khoá giả: Gemini trả 400 "API key not valid" → audit `ai.classify` ghi lý do, sự cố giữ phân loại luật, `POST /incidents` vẫn ≈ 13 ms.

**Dở dang:** chưa thử với khoá Gemini thật (container không có khoá). Nhánh BullMQ của `ai-classify` chỉ được thử bằng tay, test tự động đi nhánh chạy nền trong tiến trình. Nút "Chấp nhận" / "Sửa phân loại" ở `/admin/incidents` vẫn chưa có chức năng (có từ trước).

**Tiếp theo:** anh Đức đặt `AI_PROVIDER=gemini` + `AI_API_KEY` vào `apps/api/.env`, chạy `pnpm dev:api`, xem `/health` có `"ai":{"provider":"gemini/gemini-flash-latest","mode":"bullmq"}`, báo một sự cố rồi xem `/admin/audit` có dòng `ai.classify` với `applied: true`. Nếu thường xuyên quá 3 s: đặt `AI_THINKING_LEVEL=low` hoặc chọn model Flash-Lite qua `AI_MODEL`. Sau đó merge vào `main`, nhận T18.

**Câu hỏi cho chủ dự án:** có cần làm nút "Sửa phân loại" (quản lý sửa tay danh mục/mức ưu tiên, kèm audit) không? Hiện chưa có API cho việc này.

---

## 2026-12-05 22:20 · claude · bàn giao giai đoạn cuối

**Đã làm:** viết `.agents/NEXT-PHASES.md` – hiện trạng, cách dựng môi trường, các bẫy đã gặp, việc còn lại theo thứ tự (A: AI LLM · B: Cơ sở vật chất & QR · C: E2E CI, RQ1–RQ3, triển khai · D: báo cáo). Thêm T18–T22 vào TASKS, cập nhật ghi chú T08/T10/T14/T15.

**Kiểm tra:** không đổi code; `main` sạch tại `ad27c33` trước commit này.

**Tiếp theo:** agent mới đọc `AGENTS.md` → `.agents/NEXT-PHASES.md` → TASKS, rồi nhận T14 (cần anh Đức trả lời nhà cung cấp LLM + API key) hoặc T18 nếu chưa có key.

**Câu hỏi cho chủ dự án:** nhà cung cấp LLM (Claude / OpenAI / Gemini) và API key; nơi triển khai (VPS hay dịch vụ nào).

---

## 2026-12-05 22:40 · claude · T17

**Đã làm:** responsive cho toàn bộ 34 route. Khung mobile theo `--app-w`; Admin có `AdminTopBar` (menu ngăn kéo, Esc/chạm nền để đóng) dưới 1024 px; hàng SLA xuống dòng trên điện thoại. Thêm `scripts/check-responsive.mjs`, mục Responsive trong `docs/design-system.md`.

**Kiểm tra:** typegen, tsc, eslint, build. Đo 34 route × 4 khổ (360/768/1024/1440): không màn nào tràn ngang; chụp ảnh đối chiếu từng khổ; thử menu ngăn kéo bằng Playwright.

**Tiếp theo:** T14 AI LLM (chờ anh Đức chọn nhà cung cấp + API key).

---

## 2026-12-05 22:10 · claude · T16

**Đã làm:**
- API: `src/alerts` (phát thông báo/cảnh báo khẩn idempotent, ack, thống kê, kết thúc) và `src/admin` (stats, audit-logs + domain events, sla-policies, categories, users). Seed thêm 4 thông báo và nhật ký khớp lịch sử sự cố. 42 test.
- Web (chế độ API): màn Thông báo lấy từ `/alerts`, "Đánh dấu đã đọc" ghi "đã xem" lên server; cảnh báo khẩn hiện banner realtime, màn Cảnh báo khẩn gửi đã xem/an toàn/cần hỗ trợ; Admin: Dashboard, Thông báo & cảnh báo khẩn (theo dõi số liệu mỗi 2 s, nút Kết thúc cảnh báo), Nhật ký (tìm phía server, xuất CSV), Cấu hình SLA (lưu thật), Tài khoản.

**Kiểm tra:** API typecheck + 42 test + build; web typegen, tsc, eslint, build cả hai chế độ. `scripts/e2e-admin.mjs` và `scripts/e2e-realtime.mjs` qua hết (banner khẩn tới SV sau ≈ 0,1–0,2 s; QL thấy "Báo an toàn" sau ≈ 1,8 s).

**Còn giả lập:** tỷ lệ sử dụng tài nguyên + đề xuất AI trên Dashboard, hộp phân tích AI ở màn cảnh báo, ma trận quyền (RBAC thật nằm trong code), công tắc "Chỉ tính giờ làm việc" chưa có trong SLA engine, màn Cơ sở vật chất & QR.

**Tiếp theo:** T14 AI LLM phân loại; sau đó T15 + thí nghiệm RQ1/RQ3, triển khai.

---

## 2026-12-05 20:45 · claude · T12

**Đã làm:**
- `apps/api/src/sla`: SlaService (nhắc 75%, quá hạn → OVERDUE + bậc 1, quá 2 giờ → bậc 2; mỗi bước một transaction có outbox + audit, idempotent) và SlaScheduler (BullMQ job trễ đặt từ OutboxRelay, vòng quét đối soát). Hàm thuần `domain/sla.ts`.
- ON_HOLD dừng đồng hồ SLA, tiếp tục thì cộng phần đã dừng vào hạn. `/health` báo chế độ SLA. Migration 0002.
- Web: thông báo realtime cho nhắc SLA, quá hạn, chuyển cấp. CI thêm Redis.

**Kiểm tra:** API typecheck + 35 test (8 test mới cho SLA, có test BullMQ thật) + build; web tsc + eslint + build. Chạy thật: đẩy hạn SC-0128 về quá khứ → màn KTV đổi sang "Quá hạn" sau ≈ 2,8 s và có thông báo, không tải lại trang.

**Dở dang:** màn Cấu hình SLA ở Admin vẫn là dữ liệu giả lập (chưa đọc/sửa bảng `sla_policies`).

**Tiếp theo:** giai đoạn 2 – nối thông báo khu vực/khẩn cấp, Dashboard, Nhật ký, Cấu hình SLA với API.

---

## 2026-12-05 21:10 · claude · T13

**Đã làm:**
- Web hai chế độ (D14): `lib/api.ts` (fetch + phiên JWT + chuyển đổi dữ liệu), `lib/remote.ts` (REST), `lib/realtime.ts` (Socket.IO, `sync` bù sự kiện lỡ); store gọi API cho báo cáo, đổi trạng thái (kèm `version`), phân công, chat, đánh giá; màn Điều phối lấy bảng điểm từ `GET /incidents/:id/candidates`.
- Đăng nhập thật + nút demo đăng nhập tài khoản seed; `EnsureRole` thành guard; Đăng xuất xoá phiên; trang chi tiết có trạng thái "Đang tải…".
- Hàng đợi offline và Service Worker gửi lại lên API thật (token trong IndexedDB `meta`, SW v4).
- API: seed khớp đủ kịch bản web (SC-0110…SC-0133, Phòng Lab), cột `ai_hint`/`duplicates` (migration 0001), `POST /incidents/:id/rating`; 27 test.

**Kiểm tra:** API typecheck + 27 test + build; web typegen, tsc, eslint, build (cả hai chế độ). `scripts/e2e-realtime.mjs` qua hết: SV báo → QL thấy sau ≈ 0,3 s → phân công → KTV thấy → SV có thông báo → offline vào hàng đợi, có mạng tự gửi → gửi lại cùng khoá trả `duplicate` → KTV nhận việc → SV thấy realtime → chat hai chiều.

**Dở dang:** thông báo khu vực/khẩn cấp, đổi phòng, bảng tải việc ở Điều phối vẫn là dữ liệu giả lập. `/api/incidents` giả lập giữ lại cho chế độ demo.

**Tiếp theo:** T12 SLA engine (BullMQ) đặt OVERDUE + chuyển cấp; hoặc T08 tách shared-types. Chạy thử: `pnpm db:seed && pnpm dev:api`, rồi `NEXT_PUBLIC_API_URL=http://localhost:4000 pnpm dev:web`.

---

## 2026-12-05 20:30 · claude · Bám 100% thiết kế (D13)

**Đã làm:**
- Mobile: TabBar có Chat; Trang chủ lưới 9 ô + Hoạt động sắp tới; Phòng (điểm danh, đếm ngược, danh sách mục); Báo cáo (chip 5 loại, chỉ Mô tả, AI đánh giá sơ bộ, màn đã gửi 4 bước); Báo cáo & yêu cầu của tôi; Tin nhắn là màn gốc; Cá nhân; Chat sự cố; Quét QR (chip, Chọn ảnh quét file); Hàng đợi offline; Thông báo; Đăng nhập.
- KTV: nhãn trạng thái, "Xong hôm nay", Tin nhắn; dữ liệu demo thêm SC-0133 và 5 việc đã xong.
- Admin: sidebar đúng thứ tự thiết kế (không còn nhóm riêng), Dashboard "Campus Operations Dashboard" có bộ lọc 7 ngày/30 ngày/Học kỳ, Quản lý sự cố (3 bộ lọc, khung chi tiết), Điều phối.
- Dữ liệu demo: thêm SC-0125/0122/0121, user s-d/s-c/s-e, SC-0126 ở Phòng Lab do Lê Văn D, SC-0124 do GV báo.
- Canvas: bỏ MSSV ở màn Đăng nhập, sửa các tên khu vực cũ còn sót.

**Kiểm tra:** tsc, eslint, build qua; chụp so sánh 15 màn mobile/KTV và 3 màn Admin cạnh thiết kế.

**Dở dang:** icon dùng lucide nên khác nét nhỏ so với SVG vẽ tay trong canvas; nhãn trạng thái phụ thuộc dữ liệu (ví dụ "Đã phân công" thay vì "Đang xử lý" ở ảnh chụp thiết kế).

**Tiếp theo:** T13 nối web với API.

---

## 2026-12-05 18:50 · claude · T09

**Đã làm:**
- `apps/api` NestJS 12 (ESM) + Drizzle ORM + PostgreSQL: schema 13 bảng, migration `drizzle/0000_init.sql`, seed demo (mật khẩu `demo1234`).
- Auth JWT + guard RBAC toàn cục; `/incidents` tạo idempotent (bảng `idempotency_keys`), outbox + audit cùng transaction, máy trạng thái, khoá lạc quan `version`, điều phối chấm điểm + phân công, chat; `/rooms` công khai; `/health`.
- `OutboxRelay` (FOR UPDATE SKIP LOCKED) → `EventsGateway` Socket.IO, phòng theo người liên quan, `sync` bù sự kiện lỡ.
- `docker-compose.yml` (PostgreSQL + Redis), CI GitHub Actions (test API trên PostgreSQL, build web).
- Đổi Prisma → Drizzle theo quyết định của chủ dự án (D11).

**Kiểm tra:** `pnpm --filter api typecheck`, `pnpm test:api` 25/25 (có test 20 request song song cùng khoá → 1 sự cố, lỗi giữa chừng không để lại outbox), `pnpm build:api`; chạy thử API thật trên cổng 4100.

**Dở dang:** web chưa gọi API thật (T13). SLA engine chưa có (T12).

**Tiếp theo:** T12 SLA engine bằng BullMQ hoặc T13 nối web – nên làm T13 trước để demo end-to-end.

**Câu hỏi cho chủ dự án:** thanh tab "Sự cố" hay "Chat"? Khi nào có chuỗi kết nối Supabase để thử migrate trên DB thật?

---

## 2026-12-05 18:20 · claude · T07 + sửa canvas

**Đã làm:**
- PWA offline thật: `app/manifest.ts` + icon, `public/sw.js` (cache shell, Background Sync), `components/pwa.tsx` (đăng ký SW, nghe online/offline, nạp hàng đợi), `lib/offline-queue.ts` (IndexedDB qua `idb`), endpoint `app/api/incidents` kiểm tra Idempotency-Key.
- `lib/store.ts`: thêm `flushQueue`, `applySent`, `hydrateQueue`; báo cáo offline có khoá UUID và lưu IndexedDB. Trang `/offline` có nút gửi lại ngay và nút "Thử gửi lại báo cáo này" để demo chống trùng.
- Canvas thiết kế: đổi toàn bộ mã cũ (A302, Nhà A, khu C, B203, C101…) sang mã thật theo D05.

**Kiểm tra:** typegen, tsc, eslint, build qua. Playwright với mạng tắt thật (`context.setOffline`): mở trang từ cache SW, tạo báo cáo, tải lại trang vẫn còn trong hàng đợi, bật mạng tự gửi (SC-0500, SC-0501), gửi lại cùng khoá → server trả bản trùng. Lỗi console duy nhất là `ERR_INTERNET_DISCONNECTED` lúc cố ý tắt mạng.

**Dở dang:** chưa có Web Push (cần VAPID key + backend).

**Tiếp theo:** T08 tách `packages/shared-types`, rồi T09 dựng NestJS – giữ hợp đồng `/api/incidents` (D10).

**Câu hỏi cho chủ dự án:** vẫn chờ quyết định thanh tab "Sự cố" hay "Chat".

---

## 2026-12-05 17:30 · claude · T02–T06, T11

**Đã làm:**
- 5 màn Admin theo thiết kế: `/admin/sla`, `/admin/alerts`, `/admin/facilities` (cây 8 tầng từ floorplan, QR thật), `/admin/users` (ma trận quyền bấm được), `/admin/audit` (tìm kiếm + luồng domain event). Bỏ route khung `/admin/[section]`.
- Màn `/messages` và toàn bộ màn hướng phát triển (điểm danh SV/GV, sự kiện + chi tiết, đặt phòng, trợ lý AI, đồ thất lạc, Admin bảo trì/duyệt đặt phòng/sự kiện). Lối vào ở Trang chủ (mục "Tiện ích khác") và Cá nhân.
- Thêm `components/admin/table.tsx`, `components/qr-code.tsx`, `components/future/future-tag.tsx`, `lib/future-data.ts`; export type `Tone` từ `lib/labels.ts`.

**Kiểm tra:** typegen, tsc, eslint, build qua; Playwright chụp 17 màn mới (390×844 và 1440×1000) – không có lỗi console.

**Dở dang:** không. Mã phòng trong thiết kế (A302/Nhà A/khu C) đã đổi sang mã thật P.xxx theo D05.

**Tiếp theo:** T07 (PWA) hoặc T08 (tách shared-types) trước khi dựng backend.

**Câu hỏi cho chủ dự án:** TabBar giữ tab "Sự cố" thay vì "Chat" như bản thiết kế (Tin nhắn mở từ Trang chủ) – anh có muốn đổi theo thiết kế không?

---

## 2026-12-05 16:40 · claude · T01

**Đã làm:**
- Dựng monorepo pnpm + `apps/web` (Next.js 16.5, Tailwind 4, Cache Components).
- 15 màn mobile (SV/GV + KTV), Admin: tổng quan, quản lý sự cố, điều phối; 5 màn Admin còn lại là khung chờ.
- README, `docs/design-system.md`, `docs/design-tokens.json`, bộ file phối hợp agent (`AGENTS.md`, `CLAUDE.md`, `.agents/`).

**Kiểm tra:** `next typegen`, `tsc --noEmit`, `eslint src`, `next build` đều qua; Playwright click thử luồng báo cáo, KTV, offline, điều phối – không lỗi console.

**Dở dang:** không.

**Tiếp theo:** nhận T02 (Cấu hình SLA) hoặc T07 (PWA). Thiết kế các màn Admin còn lại có trên canvas “DAU Smart Campus – UI Design”.

**Câu hỏi cho chủ dự án:** chọn T08/T09 (backend) bắt đầu khi nào?
