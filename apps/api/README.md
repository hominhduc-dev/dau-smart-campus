# DAU Smart Campus – API

NestJS 12 (ESM) · Drizzle ORM · PostgreSQL (Supabase) · Socket.IO · vitest.

## Chạy

```bash
cp .env.example .env            # điền DATABASE_URL (Supabase: Session pooler, cổng 5432)
pnpm db:migrate                 # áp dụng migration trong drizzle/
pnpm db:seed                    # dữ liệu demo, mật khẩu chung demo1234 + lịch sử 120 ngày (SEED_HISTORY=0 để bỏ)
pnpm dev                        # http://localhost:4000
```

Không có Supabase: chạy PostgreSQL bằng Docker và tạo DB `dau_campus`, `dau_campus_test` (lệnh ở README gốc, mục Bắt đầu); `docker compose up -d` ở gốc repo chỉ chạy Redis.

| Lệnh | Việc |
| --- | --- |
| `pnpm db:generate` | Sinh migration SQL sau khi sửa `src/db/schema.ts` |
| `pnpm db:studio` | Xem dữ liệu bằng Drizzle Studio |
| `pnpm test` | 158 ca kiểm thử (7 tệp): domain + e2e trên DB `dau_campus_test` (`TEST_DATABASE_URL` để đổi) |
| `pnpm typecheck` / `pnpm build` | Kiểm tra kiểu / build ra `dist/` |

## Tài khoản demo

| Email | Vai trò |
| --- | --- |
| `sv1@dau.edu.vn` (`sv1`) | Sinh viên (demo nhanh) |
| `minhanh_230001@dau.edu.vn` | Sinh viên (tài khoản kịch bản SC-0128) |
| `gv@dau.edu.vn` (`gv`) | Giảng viên |
| `ktv1@dau.edu.vn` (`ktv1`) | Kỹ thuật viên AV (được giao #SC-0128) |
| `ktv2@dau.edu.vn` (`ktv2`) | Kỹ thuật viên điện nước |
| `ktv3@dau.edu.vn` .. `ktv6@dau.edu.vn` | Kỹ thuật viên (Điện, Điện lạnh, CNTT, Xưởng) |
| `ql1@dau.edu.vn` (`ql1`) | Quản lý (Phòng Quản trị) |

## API

Mọi route cần `Authorization: Bearer <accessToken>` trừ các route ghi “công khai”.

| Method | Route | Ai | Ghi chú |
| --- | --- | --- | --- |
| POST | `/auth/login` | công khai | `{ email, password }` → `{ accessToken, user }` |
| GET | `/auth/me` | đã đăng nhập | |
| GET | `/rooms/status` | công khai | Sơ đồ: số sự cố đang mở + mức cao nhất mỗi phòng (không lộ người báo) |
| GET | `/rooms`, `/rooms/:slug` | công khai | Trang mở ra sau khi quét QR: thiết bị + sự cố đang mở. 135 phòng cố định theo sơ đồ (D20), không có route ghi |
| GET | `/equipment?roomCode=` | quản lý | Thiết bị kèm `failures90d`, `openIncidents`, `lastIncidentAt`, `replaceSuggested` (≥ 3 lần / 90 ngày) |
| GET | `/equipment/:code` | công khai | Trang báo sự cố mở từ QR thiết bị (`roomSlug`, `failures90d`) |
| POST | `/equipment` | quản lý | **Bắt buộc `Idempotency-Key`**. `{ roomCode, name, status? }` – mã `TB-<SLUG>-NN` do server sinh |
| PATCH | `/equipment/:code` | quản lý | `{ name?, roomCode?, status?, expected: { name, status, roomCode }, acknowledgeOpenIncidents? }` – 409 `EQUIPMENT_CHANGED` / `OPEN_INCIDENTS` / `MOVE_BLOCKED` |
| POST | `/incidents` | đã đăng nhập | **Bắt buộc header `Idempotency-Key`** (UUID). `201` tạo mới · `200 + merged: true` khi gộp vào sự cố trùng đang mở (cùng phòng, cùng thiết bị/danh mục, trong `DEDUPE_WINDOW_MIN` = 120 phút) · `200 + duplicate: true` khi gửi lại |
| GET | `/incidents?status=NEW,ASSIGNED` | đã đăng nhập | SV/GV: sự cố mình báo · KTV: việc được giao · Quản lý: tất cả |
| GET | `/incidents/:id` | người liên quan, quản lý | Kèm `history` và `messages` |
| PATCH | `/incidents/:id/status` | theo máy trạng thái | `{ to, note?, version?, presence?: { qr }, report?: { materials, photos, workMin } }` – sai thứ tự `409`, sai quyền `403`, phiên bản cũ `409`. KTV bắt đầu/tiếp tục cần QR đúng phòng (`422 PRESENCE_REQUIRED / QR_INVALID / WRONG_ROOM`); báo xong / tạm hoãn / trả việc (`→ NEW`) cần báo cáo (`422 REPORT_INCOMPLETE`) |
| GET | `/incidents/:id/candidates` | quản lý | Bảng điểm điều phối (RQ3) |
| POST | `/incidents/:id/assign` | quản lý | `{ staffId }` |
| POST | `/incidents/:id/messages` | người liên quan, quản lý | `{ text }` |
| POST | `/incidents/:id/rating` | người báo | `{ stars: 1–5 }`, chỉ khi sự cố đã hoàn thành |
| POST | `/alerts` | quản lý | **Bắt buộc `Idempotency-Key`**. `{ kind, level, area, title, body, requireAck?, confirm }` + `target: { zone | unit | userId }` theo loại (khu vực / khoa-lớp / cá nhân) – `EMERGENCY` phải có `confirm: true` |
| GET | `/alerts/audience` | quản lý | `?kind=&zone=&unit=&userId=` → `{ recipients }` – xem trước số người nhận (FR-ALERT-06) |
| GET | `/alerts` | đã đăng nhập | 30 thông báo mới nhất gửi tới người hỏi (quản lý: tất cả), kèm `myAck` |
| POST | `/alerts/:id/ack` | đã đăng nhập | `{ status: SEEN \| SAFE \| HELP }` – "đã xem" không ghi đè "an toàn"/"cần hỗ trợ" |
| GET | `/alerts/:id/stats` · POST `/alerts/:id/resolve` | quản lý | Đã gửi / đã xem / an toàn / cần hỗ trợ · kết thúc cảnh báo |
| GET | `/stats?range=7d\|30d\|semester` | quản lý | Số liệu Dashboard + kỳ liền trước |
| GET | `/stats/operations?range=7d\|30d\|semester` | quản lý | Hiệu quả vận hành (FR-ADM-07): thời gian theo giai đoạn (trung vị, p90, tỷ trọng) + chỗ nghẽn, đạt SLA theo mức ưu tiên, sửa đạt lần đầu, trả việc, độ lệch tải KTV (CV), thiết bị hỏng lặp lại, tái phát 30 ngày + kỳ liền trước. Cách tính: `docs/system-design.md` §7.1 |
| GET | `/audit-logs?q=&limit=` · `/audit-logs/events?aggregateId=` | quản lý | Nhật ký hệ thống · chuỗi domain event của một sự cố |
| GET/PUT | `/sla-policies` | quản lý | Thời hạn theo mức ưu tiên (phút), áp dụng cho sự cố mới, ghi audit |
| GET/PUT | `/sla-settings` | quản lý | `{businessHours}` – chỉ tính giờ làm việc 07:00–21:00, trừ Chủ nhật/ngày lễ (`SLA_HOLIDAYS`); khẩn cấp luôn 24/7 |
| GET | `/categories` · `/users` | quản lý | Danh mục kèm số sự cố 30 ngày · tài khoản (không có mật khẩu) |
| POST | `/users` | quản lý | Thêm tài khoản (Idempotency-Key), trả mật khẩu tạm một lần; KTV cần `technician: {skill, floor}` |
| PATCH | `/users/:id` | quản lý | `{active}` khoá / mở khoá – có hiệu lực ngay (guard đọc trạng thái từ DB) |
| PATCH | `/categories/:code` | quản lý | Sửa tổ phụ trách, ưu tiên mặc định, từ khoá luật dự phòng (mã cố định – D27) |
| POST | `/incidents/:id/classification/confirm` | quản lý | `{ expected: { category, priority, aiSource } }` – chấp nhận phân loại; phân loại khác `expected` → `409 CLASSIFICATION_CHANGED`; đã duyệt → 200, không ghi thêm |
| POST | `/incidents/:id/escalate` | quản lý | `{ reason, expectedLevel }` – chuyển cấp bậc tiếp theo (trưởng tổ → Phòng Quản trị); bấm lặp trả 200 không ghi; `409 ESCALATION_CHANGED / MAX_ESCALATION` |
| PATCH | `/incidents/:id/classification` | quản lý | `{ category, priority, expected, acknowledgePastDeadline? }` – sửa tay, nguồn `MANUAL`, hạn SLA dời theo mức; hạn mới đã qua → `409 SLA_DEADLINE_PAST`; trả `reassignSuggested` |
| GET | `/ai/insights` | quản lý | Đề xuất tối ưu từ thống kê (thiết bị hỏng lặp lại, danh mục hay trễ SLA, khu vực nhiều sự cố) + phân tích báo cáo khẩn mới nhất |
| GET | `/health` | công khai | Kết nối DB + số sự kiện outbox chờ phát + chế độ SLA (`bullmq` / `sweep`) + AI (`provider`, `mode`: `bullmq` / `inline` / `off`) |

### Realtime (Socket.IO)

```ts
const socket = io("http://localhost:4000", { auth: { token } });
socket.on("event", (e) => { /* { id, type, incidentId, payload, createdAt } */ });
socket.on("connect", async () => {
  const missed = await socket.emitWithAck("sync", { afterId: lastEventId }); // bù sự kiện lỡ khi mất kết nối
});
```

Sự kiện: `alert.sent`, `alert.emergency`, `alert.resolved` (cờ `broadcast` cho mọi người, hoặc `audienceIds` khi gửi theo đối tượng), `alert.ack`, `sla.policy_updated`, `category.updated`, `user.created`, `user.updated` (chỉ quản lý), `incident.created`, `incident.assigned`, `incident.status_changed`, `incident.sla_warning`, `incident.escalated`, `incident.classified`, `incident.classification_confirmed`, `incident.reclassified`, `incident.rated`, `chat.message_sent`. Người nhận: quản lý, người báo, người được giao.

## Độ tin cậy (RQ1)

- **Idempotency:** khoá ghi vào bảng `idempotency_keys` trong cùng transaction với sự cố. Request trùng khoá chạy song song chờ ở ràng buộc unique rồi nhận lại kết quả cũ – test gửi 20 request cùng lúc chỉ tạo 1 sự cố.
- **Transactional outbox:** sự cố, lịch sử, tin nhắn hệ thống, `outbox_events` và `audit_logs` cùng một transaction. `OutboxRelay` đọc bằng `FOR UPDATE SKIP LOCKED` (chạy nhiều instance không phát trùng), phát qua Socket.IO, rồi đánh dấu `published_at`. Tiến trình chết giữa chừng → transaction rollback → sự kiện được phát lại.
- **SLA engine (`src/sla`):** mỗi sự kiện sự cố đã phát → BullMQ đặt 3 job trễ: 75% thời hạn (nhắc), hạn (OVERDUE + chuyển cấp bậc 1), hạn + 2 giờ (bậc 2). `jobId` gồm mã sự cố + bước + mốc giờ nên đặt lặp không trùng. Mỗi bước khoá dòng và kiểm tra lại bằng `domain/sla.ts` trước khi ghi → job lặp, job cũ, job trễ đều vô hại. Vòng quét đối soát (`SLA_SWEEP_MS`, mặc định 60 s) bắt mọi bước bị sót khi Redis mất dữ liệu hoặc API tắt đúng lúc đến hạn; không có `REDIS_URL` thì chỉ chạy vòng quét. `ON_HOLD` dừng đồng hồ, tiếp tục thì hạn cộng đúng khoảng đã dừng.
- **AI phân loại (`src/ai`, D18):** `POST /incidents` phân loại ngay bằng luật từ khoá rồi trả về. Sự kiện `incident.created` đã phát → job BullMQ `ai-classify` (`jobId` theo mã sự cố; không có Redis thì chạy nền trong tiến trình) gọi Gemini **ngoài** transaction, timeout `AI_TIMEOUT_MS` (mặc định 3 s), ép JSON theo schema và kiểm lại bằng zod. Kết quả ghi trong một transaction: chỉ khi sự cố còn `NEW` và `version` chưa đổi; đổi hạn SLA nếu mức ưu tiên đổi; outbox `incident.classified` + audit `ai.classify`. Lỗi/quá giờ/JSON sai → giữ phân loại theo luật, audit ghi lý do. Email, số điện thoại, dãy số dài (MSSV) bị che trước khi gửi. Cấu hình: `AI_PROVIDER=gemini`, `AI_API_KEY`, `AI_MODEL` (mặc định `gemini-flash-latest`), `AI_THINKING_LEVEL`; để trống `AI_PROVIDER` thì chỉ dùng luật.
- **Khoá lạc quan:** cột `version` tăng mỗi lần đổi trạng thái; client gửi `version` đang thấy để không ghi đè thay đổi của người khác.
- **Giới hạn tần suất (NFR-11, `src/auth/rate-limit.ts`, D28):** đăng nhập sai 5 lần / 15 phút theo (IP, email), đúng thì xoá bộ đếm; tạo sự cố mới 10 / 10 phút theo tài khoản (gửi lại cùng `Idempotency-Key` không tính). Vượt → 429 `RATE_LIMITED` + `Retry-After`. Chỉnh bằng `RATE_LOGIN_MAX`, `RATE_LOGIN_WINDOW_S`, `RATE_INCIDENT_MAX`, `RATE_INCIDENT_WINDOW_S`; **benchmark đặt `RATE_LIMIT=off`**. Sau Nginx đặt `TRUST_PROXY=1`.

## Cấu trúc

```
src/
  db/          schema.ts (Drizzle) · db.module.ts · migrate.ts · seed.ts · seed-history.ts (lịch sử 120 ngày, tất định)
  domain/      lifecycle (máy trạng thái) · classify (luật dự phòng) · dispatch (chấm điểm) · sla (mốc SLA) · kpi (chỉ số vận hành)
  auth/        JWT + guard RBAC toàn cục (@Public, @Roles)
  incidents/   controller · service · schemas (zod, Standard Schema của Nest 12)
  realtime/    EventsGateway (Socket.IO) · OutboxRelay
  sla/         SlaService (bước SLA idempotent + vòng quét) · SlaScheduler (BullMQ)
  rooms/ health/
drizzle/       migration SQL – commit cùng code
test/          domain.test.ts · kpi.test.ts · ai.test.ts · api.e2e.test.ts · out-of-scope.e2e.test.ts
```
