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

## 2026-12-06 · claude · T26–T33 (hoàn thiện SRS)

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`, mỗi task một commit)
- T26 FR-REP-07 gộp báo cáo trùng (D24) · T27 FR-ALERT-06 thông báo theo khu vực/khoa/lớp/cá nhân (D25) · T28 FR-CHAT-04 màn Tin nhắn theo sự cố, đếm chưa đọc (D26).
- T29 FR-ADM-05 sửa danh mục: `PATCH /categories/:code` (tổ, ưu tiên mặc định, từ khoá), mã cố định (D27) · T30 FR-ROOM-03 sơ đồ tô màu theo `GET /rooms/status`, ô WC mang mã `WC 2.1`… · T31 NFR-11 giới hạn tần suất đăng nhập sai / tạo sự cố, 429 + Retry-After (D28).
- T32 FR-AUTH-06 thêm tài khoản (`POST /users`, mật khẩu tạm), khoá/mở khoá có hiệu lực ngay – guard đọc `users.active` (D29) · T33 FR-SLA-07 SLA chỉ tính giờ làm việc, migration 0008 `app_settings`, khẩn cấp vẫn 24/7 (D30).

**Kiểm tra:** API typecheck → 119 test → build. Web typegen → tsc → eslint → build cả hai chế độ. Chế độ API: `e2e-admin`, `e2e-realtime`, `e2e-tech`, `e2e-facilities` qua (thêm bước cho từng task). Demo: `check-responsive` không màn nào tràn; thử nhanh /map, /messages, /admin/users, /admin/sla.

**Dở dang:** không. Còn lại trong SRS chỉ là mục cần chủ dự án quyết (dưới đây) và T15/T19/T21/T22.

**Tiếp theo:** benchmark T15/T19 phải chạy API với `RATE_LIMIT=off` (giới hạn 10 sự cố/10 phút/tài khoản, 5 lần đăng nhập sai/15 phút). Chạy lại e2e nhiều lần liên tiếp: `pnpm db:seed` và xoá khoá `rl:*` trong Redis.

**Câu hỏi cho chủ dự án:**
- (Đã trả lời: giữ ma trận quyền chỉ đọc, giữ mã danh mục cố định.)
- Mức C còn ⬜ cần quyết: FR-AUTH-07 SSO (hệ thống trường), FR-REP-08 lưu ảnh thật (lưu ở đâu, dung lượng), FR-DIS-05 tự phân công (trái nguyên tắc "AI chỉ đề xuất"), FR-ALERT-07 Web Push (gửi qua dịch vụ push của trình duyệt).

---

## 2026-12-06 · claude · T25 (rà soát, FR-SLA-08)

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`)
- Rà các nút chưa chạy trong phạm vi (nút của màn ngoài phạm vi D07 giữ nguyên). Mới: chuyển cấp thủ công FR-SLA-08 – `POST /incidents/:id/escalate`, `domain/sla.ts#nextEscalationLevel`, SLA breach không hạ bậc; web `admin/incidents/escalation-box.tsx` (lý do bắt buộc), thông báo realtime cho QL/KTV, nhãn nhật ký "Chuyển cấp thủ công".
- `/admin/incidents`: "Xuất báo cáo" xuất CSV danh sách đang lọc; dải ảnh đúng số ảnh (trước luôn hiện "+1 ảnh"). Dashboard: "Bỏ qua" ẩn đề xuất AI. Thông báo: "Lưu nháp" lưu trên máy, mở/xoá nháp. Hồ sơ: "Cài ứng dụng" dùng `beforeinstallprompt` (`lib/install-prompt.ts`), có hướng dẫn cho iOS.
- Người báo: "Xử lý trong …" tính từ lịch sử thật (trước cố định 2,1 giờ). Chat: "Gửi vị trí" gửi phòng/tầng/khối; "Đính kèm ảnh" tắt (D10); đề xuất đổi phòng chỉ ở demo.
- Docs: SRS 1.1 (FR-SLA-08, FR-ADM-02 thêm CSV), `system-design.md` §7, §8.3, §9.2, §9.3; README API; D23.

**Kiểm tra:** API typecheck → 95 test → build. Web typegen → tsc → eslint → build (hai chế độ). Chế độ API: `e2e-admin` (thêm bước chuyển cấp + CSV), `e2e-tech`, `e2e-realtime`, `e2e-facilities` qua. Demo: `check-responsive` không màn nào tràn; thử tay chuyển cấp, cài ứng dụng, lưu nháp, bỏ qua đề xuất.

**Dở dang:** không.

**Tiếp theo:** nhóm SRS đã thống nhất: FR-REP-07 (gộp báo cáo trùng) → FR-ALERT-06 → FR-CHAT-04 → FR-ADM-05 → FR-ROOM-03 → NFR-11.

**Câu hỏi cho chủ dự án:** FR-SLA-08 là yêu cầu mới (nút "Chuyển cấp" có sẵn trong thiết kế) – anh xem lại có giữ trong phạm vi báo cáo không.

---

## 2026-12-06 · claude · T24 (FR-LIFE-07, 08)

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`)
- API: KTV bắt đầu/tiếp tục (`→ IN_PROGRESS`) phải gửi `presence.qr` của phòng hoặc thiết bị trong đúng phòng (`domain/presence.ts`, 422 `PRESENCE_REQUIRED` / `QR_INVALID` / `WRONG_ROOM`). Báo xong / tạm hoãn / trả việc cần báo cáo (`checkReport`, 422 `REPORT_INCOMPLETE`); lưu bảng `work_reports` (migration 0005), lịch sử có `meta.presence`. Thêm chuyển `→ NEW` (trả việc, xoá người được giao). `GET /incidents/:id` trả `reports`.
- Web: `tech/[id]/check-in.tsx` (camera, chọn ảnh, gõ mã in dưới QR), `components/qr-scanner.tsx` dùng chung với `/scan`; form `tech/[id]/complete` mới (kết quả, ảnh ≥ 1, vật tư, phút làm, lý do); `components/work-reports.tsx` hiện ở màn người báo và admin; nhật ký có nhãn "Báo đã khắc phục" / "Tạm hoãn" / "Trả việc", nguồn "PWA · quét QR". Nhãn QR mức sửa lỗi M + `BarcodeDetector` (D22).
- Sửa tràn ngang 360 px ở `/admin/facilities` (`components/admin/table.tsx` thêm `relative` cho khung cuộn bảng).
- Docs: `srs.md` FR-LIFE-07/08 ✅; `system-design.md` §5, §8, §9, §10.3; README API; D22. HANDOFF cũ chuyển sang `.agents/archive/HANDOFF-2026.md`.

**Kiểm tra:** web typegen → tsc → eslint → build (hai chế độ); API typecheck → 93 test → build. Chế độ API: `scripts/e2e-tech.mjs` (mới), `e2e-realtime`, `e2e-admin`, `e2e-facilities` đều qua; `check-responsive` không màn nào tràn.

**Dở dang:** không.

**Tiếp theo:** rà toàn bộ dự án và hoàn thiện code (trừ T15, T19), rồi các nhóm SRS: FR-REP-07 → FR-ALERT-06 → FR-CHAT-04 → FR-ADM-05 → FR-ROOM-03 → NFR-11. Chạy e2e mới: `pnpm db:seed`, API + web chế độ API, `node scripts/e2e-tech.mjs`.

**Câu hỏi cho chủ dự án:** không.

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

## 2026-12-06 10:00 · claude · bàn giao

**Trạng thái `main`:** `08df7ce` – đã gồm T12, T13, T14, T16, T17, T23, T34 (PR #2 merge, CI `api` + `web` xanh).
**PR đang mở:** #1 (T18, `minhduc-dev/clever-babbage-sed274`) xung đột với `main` ở 3 file web + DECISIONS/HANDOFF; còn các lỗi review ghi ở `.agents/NEXT-PHASES.md` Giai đoạn B mục 1.

**Tiếp theo cho agent nhận việc:**
1. `git fetch origin && git checkout main && git pull` rồi đọc `.agents/NEXT-PHASES.md` (mục 1 đã cập nhật).
2. T18: checkout nhánh PR #1, `git merge origin/main`, gộp xung đột theo NEXT-PHASES, sửa lỗi review, chạy kiểm tra, push để PR tự cập nhật. Không force push lên `main`.
3. Sau T18: T10 (E2E trong CI) → T19/T15/T20 (thí nghiệm RQ1–RQ3) → T21 (triển khai).

**Câu hỏi cho chủ dự án:** có áp dụng cách Việt hoá SLA ("Thời hạn xử lý") vào giao diện không (đụng D13)? Có xoá nhánh `claude/feat/web-desktop` đã merge không?

---

## 2026-12-06 02:40 · claude · T34 (bản web, trước đây ghi T24)

**Đã làm:** (nhánh `claude/feat/web-desktop`)
- `components/web/web-nav.tsx`: `WebSideNav` (menu bên, số chưa đọc/chờ gửi, thẻ người dùng) và `WebTopBar` (tiêu đề, quay lại, chuông, nút quét QR). `MobileShell` nhận prop `web`; `PageHeader` tự ẩn từ 1024 px.
- Bản web cho 11 màn theo canvas: đăng nhập chia đôi; trang chủ (lối tắt + sự cố đang theo dõi + sự kiện); quét QR (khung camera + ô gõ mã + quét gần đây); phòng; báo cáo; kết quả gửi; hàng đợi offline; yêu cầu của tôi (lưới 2 cột); chat sự cố (thẻ, tin nhắn tự cuộn); tin nhắn (2 khung); thông báo (+ cột phạm vi nhận tin); cảnh báo khẩn (2 cột, vẫn toàn màn); cá nhân.
- Docs: D31 (trước đây ghi D20), `design-system.md`, `system-design.md` §10.5, `srs.md` NFR-14.

**Kiểm tra:** typegen, tsc, eslint, build qua. `check-responsive.mjs` ở 390/768/1024/1440: không màn nào tràn ngang; xem ảnh chụp 1440/1024/768/390 – dưới 1024 px giống hệt trước. Thử ô gõ mã: P.302, "p 308", TB-P302-01 mở đúng trang, mã sai báo lỗi.

**Dở dang:** khung phải của màn Tin nhắn chỉ là lời nhắc mở chat sự cố (chat theo sự cố vẫn là trang riêng); danh sách tin nhắn vẫn là dữ liệu trình diễn.

**Tiếp theo:** đã merge PR #2. Việc sau: nối danh sách Tin nhắn với API (lấy từ sự cố đang theo dõi).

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
