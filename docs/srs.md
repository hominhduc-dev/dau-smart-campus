# Đặc tả yêu cầu phần mềm (SRS) – DAU Smart Campus

> Phiên bản 1.1 · 06/12/2026 · thêm FR-SLA-08 (chuyển cấp thủ công, D23) · khớp với commit hiện tại trên `main`.
> Cấu trúc theo IEEE 830, rút gọn cho đồ án một người làm.
> Tài liệu đi kèm: [`system-design.md`](system-design.md) (phân tích thiết kế), [`design-system.md`](design-system.md) (giao diện), [`../AGENTS.md`](../AGENTS.md) (luật cho agent).

## Cách dùng tài liệu này (cho người và agent)

- Mỗi yêu cầu có **mã duy nhất**: `FR-<nhóm>-<số>` cho chức năng, `NFR-<số>` cho phi chức năng. Commit, test và PR nhắc yêu cầu bằng mã này.
- Cột **Trạng thái** cho biết yêu cầu đã chạy thật chưa:

  | Ký hiệu | Nghĩa |
  | --- | --- |
  | ✅ | Đã hiện thực ở cả API và web, có test |
  | 🟡 | Một phần, hoặc chỉ có giao diện / dữ liệu giả lập |
  | ⬜ | Chưa làm |
  | ⛔ | Ngoài phạm vi, chỉ có giao diện trình diễn (D07) |

- Cột **Hiện thực** trỏ tới file hoặc endpoint; cột **Kiểm chứng** trỏ tới test hoặc script.
- Agent nhận việc: chọn yêu cầu 🟡 hoặc ⬜, đọc **tiêu chí chấp nhận**, làm, viết test, đổi trạng thái thành ✅ trong cùng commit. Thêm hoặc đổi yêu cầu thì tăng phiên bản ở đầu file và ghi lý do vào `.agents/DECISIONS.md`.
- Mức ưu tiên theo MoSCoW: **M** bắt buộc cho bảo vệ · **S** nên có · **C** có thì tốt.

---

## 1. Giới thiệu

### 1.1 Mục đích

Hệ thống quản lí và tối ưu vận hành trường Đại học cho Trường Đại học Kiến trúc Đà Nẵng (DAU), lấy bài toán tiếp nhận, phân loại, điều phối và theo dõi sự cố cơ sở vật chất **theo thời gian thực** làm trọng tâm. Sinh viên, giảng viên quét QR tại phòng để báo sự cố; hệ thống đề xuất phân loại và nhân viên xử lý; kỹ thuật viên nhận việc trên điện thoại; Phòng Quản trị theo dõi SLA, phát thông báo khu vực và cảnh báo khẩn.

### 1.2 Câu hỏi nghiên cứu (định hướng yêu cầu phi chức năng)

| Mã | Câu hỏi | Yêu cầu liên quan |
| --- | --- | --- |
| RQ1 | Kiến trúc hướng sự kiện (outbox, idempotency, hàng đợi offline) có bảo đảm **không mất, không trùng** báo cáo và sự kiện khi mạng chập chờn hoặc tiến trình chết không? | NFR-01 → NFR-05 |
| RQ2 | Độ trễ từ lúc phát sự kiện tới lúc người dùng nhận qua Socket.IO là bao nhiêu khi số kết nối tăng? | NFR-06, NFR-07 |
| RQ3 | Điều phối chấm điểm có trọng số có rút ngắn thời gian xử lý và cân bằng tải hơn phân công tuần tự không? | FR-DIS-01 → 04, NFR-08 |

### 1.3 Phạm vi

**Trong phạm vi:** QR phòng và thiết bị, báo sự cố (có offline), AI phân loại + luật dự phòng, vòng đời sự cố, SLA và chuyển cấp, điều phối nhân viên, chat theo sự cố, thông báo theo khu vực, cảnh báo khẩn, dashboard, nhật ký hệ thống, cấu hình SLA, tài khoản.

**Ngoài phạm vi** (chỉ giao diện trình diễn, không nối backend – D07): điểm danh, đặt phòng, sự kiện, trợ lý AI chat, đồ thất lạc, bảo trì định kỳ. Không làm: học phí, tín chỉ, điểm số.

### 1.4 Thuật ngữ

| Thuật ngữ | Nghĩa |
| --- | --- |
| Sự cố | Một báo cáo hư hỏng/nguy cơ tại một phòng (có thể gắn thiết bị). Mã dạng `SC-0128`. |
| Người báo | Sinh viên hoặc giảng viên tạo sự cố. |
| KTV | Kỹ thuật viên thuộc một tổ (AV, điện nước, điện lạnh, CNTT…). |
| Điều phối / Quản lý | Phòng Quản trị: phân công, theo dõi, phát thông báo. |
| SLA | Thời hạn xử lý theo mức ưu tiên. |
| Chuyển cấp | Báo lên cấp cao hơn khi chậm xử lý (bậc 1: trưởng tổ, bậc 2: Phòng Quản trị). |
| Outbox | Bảng sự kiện ghi cùng transaction với dữ liệu nghiệp vụ, relay đọc rồi phát đi. |
| Idempotency-Key | Khoá do client sinh cho mỗi yêu cầu ghi; gửi lại cùng khoá không tạo bản ghi mới. |
| Chế độ demo / API | Web chạy bằng dữ liệu giả lập (không đặt `NEXT_PUBLIC_API_URL`) hoặc gọi API thật (D14). |

### 1.5 Tài liệu tham chiếu

- Thiết kế giao diện: canvas "DAU Smart Campus – UI Design" (artifact), `docs/design-system.md`.
- Quyết định kỹ thuật: `.agents/DECISIONS.md` (D01–D17).
- Endpoint chi tiết: `apps/api/README.md`.

---

## 2. Mô tả tổng quát

### 2.1 Bối cảnh sản phẩm

Hệ thống gồm hai ứng dụng trong một monorepo:
- `apps/web`: Next.js 16 PWA, gồm giao diện mobile cho SV/GV/KTV và Web Admin cho quản lý.
- `apps/api`: NestJS 12, PostgreSQL 16 khi phát triển / Supabase PostgreSQL 17 ở production (Drizzle ORM), Redis 7 (BullMQ), Socket.IO.

Kiến trúc chi tiết ở `system-design.md`.

### 2.2 Tác nhân

| Tác nhân | Vai trò hệ thống (`role`) | Mục tiêu chính |
| --- | --- | --- |
| Sinh viên | `STUDENT` | Báo sự cố nhanh, kể cả khi mất mạng; theo dõi và xác nhận kết quả. |
| Giảng viên | `LECTURER` | Như sinh viên; sự cố trong giờ dạy được ưu tiên cao hơn. |
| Kỹ thuật viên | `TECHNICIAN` | Nhận việc, cập nhật tiến độ, trao đổi với người báo. |
| Quản lý / Điều phối | `MANAGER` | Phân công, theo dõi SLA, phát thông báo và cảnh báo khẩn, cấu hình, xem nhật ký. |
| SLA engine | hệ thống (`actorLabel = "SLA engine"`) | Nhắc, đặt quá hạn, chuyển cấp đúng giờ. |
| Dịch vụ AI | hệ thống | Đề xuất danh mục, mức ưu tiên, gợi ý xử lý. Chỉ đề xuất, không tự quyết. |

### 2.3 Ràng buộc

- **C-01** Một người làm, hạn dưới 3 tháng. Ưu tiên chiều sâu cho realtime và độ tin cậy hơn số lượng tính năng.
- **C-02** Stack cố định: Next.js 16, NestJS 12, Drizzle, PostgreSQL 16, Redis 7, Socket.IO. Đổi stack phải hỏi chủ dự án.
- **C-03** Giao diện bám 100% canvas thiết kế ở khổ điện thoại và desktop Admin (D13).
- **C-04** Tiếng Việt có dấu trong giao diện; số thập phân dùng dấu phẩy.
- **C-05** Mã phòng theo sơ đồ thật (`P.302`, `Khối nhà số 1`…), không dùng "A302 / Nhà A".
- **C-06** Repo public: không commit `.env`, khoá API, MSSV, số điện thoại, dữ liệu cá nhân thật.
- **C-07** AI chỉ đề xuất. Cảnh báo khẩn luôn cần người có thẩm quyền xác nhận.

### 2.4 Giả định

- Mỗi phòng và thiết bị có mã QR dẫn tới `/rooms/<slug>`.
- Người dùng có tài khoản trường (email `@dau.edu.vn` hoặc `@st.dau.edu.vn`). Đăng nhập SSO của trường **chưa có**; hiện dùng email + mật khẩu.
- KTV dùng điện thoại có trình duyệt hỗ trợ Service Worker.

---

## 3. Yêu cầu chức năng

### 3.1 Xác thực và phân quyền (AUTH)

| Mã | Yêu cầu | Ưu tiên | Trạng thái | Hiện thực | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| FR-AUTH-01 | Đăng nhập bằng email + mật khẩu, nhận JWT (mặc định 8 giờ). Sai thông tin trả 401, thời gian phản hồi không lộ email có tồn tại hay không. | M | ✅ | `POST /auth/login`, `auth.module.ts` (bcrypt + DUMMY_HASH) | `api.e2e.test.ts` |
| FR-AUTH-02 | Mọi route mặc định cần đăng nhập; route công khai đánh dấu `@Public`. | M | ✅ | `AuthGuard` toàn cục | e2e |
| FR-AUTH-03 | Phân quyền theo vai trò (`@Roles`) và theo quan hệ với sự cố (người báo / người được giao). Người không liên quan nhận 404, không phải 403, để không lộ sự tồn tại. | M | ✅ | `auth.ts`, `incidents.service.ts#getVisible` | e2e |
| FR-AUTH-04 | Web lưu phiên, tự khôi phục khi mở lại; đã đăng nhập mà mở lại màn đăng nhập (`/`) hoặc đăng ký (`/register`) thì tự chuyển về trang của vai trò (`useSignedInRedirect`); token hết hạn → xoá phiên, về màn đăng nhập; trang Admin chặn vai trò khác. Chế độ API: Quản lý mở trang PWA SV/GV (`/home`, `/notifications`, `/incidents`…) tự chuyển sang trang Quản trị tương ứng (thông báo → `/admin/alerts`, sự cố → `/admin/incidents`, còn lại → `/admin`; được ở lại `/emergency`, `/map`, `/install`, `/offline`, `/profile`), KTV mở `/home` về `/tech`; chuông thông báo Quản trị cũng mở trang Quản trị tương ứng. | M | ✅ | `lib/api.ts`, `components/ensure-role.tsx`, `lib/role-routes.ts` + `RoleGuard` trong `components/mobile/shell.tsx`, `components/admin/top-bar.tsx` | `scripts/e2e-realtime.mjs` |
| FR-AUTH-05 | Màn Tài khoản liệt kê người dùng, không trả mật khẩu. | S | ✅ | `GET /users` | e2e |
| FR-AUTH-06 | Thêm, khoá tài khoản và sửa ma trận quyền từ giao diện. | C | ✅ | Thêm tài khoản (`POST /users`, mật khẩu tạm, KTV kèm hồ sơ điều phối) và khoá / mở khoá (`PATCH /users/:id`, hiệu lực ngay: server ngắt socket, web đăng xuất về màn đăng nhập). Ma trận quyền chỉ đọc – quyền gắn với `@Roles` trong mã, chủ dự án chọn giữ (D29) | `api.e2e.test.ts`, `scripts/e2e-admin.mjs` |
| FR-AUTH-07 | Đăng nhập SSO tài khoản trường. | C | ⛔ | Bỏ theo quyết định chủ dự án (dùng email + mật khẩu JWT) | — |
| FR-AUTH-08 | Tự đăng ký tài khoản Sinh viên bằng Gmail sinh viên đúng định dạng `ten_mssv@dau.edu.vn` kèm xác thực mã OTP 6 chữ số gửi qua email (hết hạn 5 phút, chờ gửi lại 60 giây, tối đa 5 lần nhập sai), bắt buộc `Idempotency-Key` và giới hạn tần suất theo IP. | S | ✅ | `POST /auth/register/otp`, `POST /auth/register`, `auth/otp.ts`, `app/register` + `components/ui/otp-input.tsx` (bỏ nút đăng nhập nhanh demo trên màn đăng nhập) | `api.e2e.test.ts` |

### 3.2 QR, phòng và thiết bị (ROOM)

| Mã | Yêu cầu | Ưu tiên | Trạng thái | Hiện thực | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| FR-ROOM-01 | Quét QR bằng camera hoặc chọn ảnh có QR, mở trang phòng/thiết bị. | M | ✅ | `app/scan`, html5-qrcode; camera điện thoại mở thẳng `/r/<slug>`, `/e/<mã>`; `GET /equipment/:code` cho thiết bị thêm sau; "Quét gần đây" là lịch sử thật trên máy (localStorage, D47) | thủ công, `scripts/e2e-facilities.mjs` |
| FR-ROOM-02 | Trang phòng hiện thông tin phòng, thiết bị, sự cố đang mở; công khai, không cần đăng nhập. | M | ✅ | `GET /rooms`, `GET /rooms/:slug`, `app/rooms/[slug]` (đủ 135 phòng; thiết bị, loại phòng, sức chứa từ API ở chế độ API – không hiện lớp học/điểm danh giả lập, D47) | e2e |
| FR-ROOM-03 | Sơ đồ toà nhà 8 tầng số hoá từ mặt bằng thật, tô màu phòng có sự cố. | S | ✅ | `components/floor-plan.tsx` + `lib/floorplan.ts`; chế độ API tô màu theo `GET /rooms/status` (mọi sự cố mở, không lộ người báo), ô WC dùng mã thật `WC 2.1`…; "Đang có lớp" chỉ ở demo (chưa có thời khoá biểu) | `api.e2e.test.ts`, `scripts/e2e-realtime.mjs` |
| FR-ROOM-04 | Danh sách phòng cố định theo sơ đồ mặt bằng (135 phòng, D20); quản lý thiết bị: thêm, sửa tên, chuyển phòng, đổi trạng thái, kèm nhật ký và số lần hỏng 90 ngày tính từ sự cố thật. | S | ✅ | `GET/POST /equipment`, `PATCH /equipment/:code`, `db/rooms.data.ts`, `app/admin/facilities` | `api.e2e.test.ts`, `rooms-data.test.ts`, `scripts/e2e-facilities.mjs` |
| FR-ROOM-05 | In nhãn QR hàng loạt cho phòng/thiết bị; tải QR từng phòng/thiết bị thành PNG. | S | ✅ | `app/admin/facilities/print` (A4, 3 × 5 nhãn, chọn tầng và loại nhãn), `lib/qr.ts` | `scripts/e2e-facilities.mjs` |

### 3.3 Báo sự cố (REP)

| Mã | Yêu cầu | Ưu tiên | Trạng thái | Hiện thực | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| FR-REP-01 | Báo sự cố từ trang phòng/thiết bị: mô tả (bắt buộc), loại gợi ý (Điện, Thiết bị, Nước, Vệ sinh, An toàn), số ảnh. Phòng và thiết bị điền sẵn từ QR. | M | ✅ | `app/report/[target]`, `POST /incidents` | e2e |
| FR-REP-02 | Mọi yêu cầu tạo sự cố **bắt buộc** header `Idempotency-Key`. Gửi lại cùng khoá trả `200 + duplicate: true` và sự cố cũ; khoá đã dùng cho yêu cầu khác trả 409. | M | ✅ | `incidents.service.ts#create`, bảng `idempotency_keys` | e2e: 20 request song song chỉ tạo 1 |
| FR-REP-03 | Mất mạng khi gửi: báo cáo vào hàng đợi IndexedDB, hiện "Đã lưu vào hàng đợi"; có mạng lại thì tự gửi (Background Sync hoặc khi trang mở). Không mất, không trùng. Server từ chối hẳn (4xx) thì báo cáo hiện "Không gửi được" kèm lý do, không chặn các báo cáo sau (D33). | M | ✅ | `lib/offline-queue.ts`, `public/sw.js` | `scripts/e2e-realtime.mjs` |
| FR-REP-04 | Màn Hàng đợi offline hiện các báo cáo chờ gửi và đã gửi. | S | ✅ | `app/offline` | thủ công |
| FR-REP-05 | Mã sự cố tăng dần dạng `SC-0128`, cấp trong transaction. | M | ✅ | `nextval(seq)` | e2e |
| FR-REP-06 | Phòng không tồn tại hoặc thiết bị không thuộc phòng → 422. | M | ✅ | `create` | e2e |
| FR-REP-07 | Gộp báo cáo trùng (cùng phòng, cùng thiết bị hoặc cùng danh mục, trong 2 giờ, sự cố còn đang xử lý) và hiện số báo cáo trùng; người báo sau theo dõi được sự cố. | S | ✅ | `domain/dedupe.ts`, `create` (khoá dòng phòng), cột `follower_ids`, `incident.duplicate_merged` (D24) | `domain.test.ts`, `api.e2e.test.ts`, `scripts/e2e-realtime.mjs` |
| FR-REP-08 | Tải ảnh thật lên lưu trữ. | C | ✅ | `UploadsModule` / `UploadsService` (`POST /uploads`, `GET /uploads/:name`, giới hạn JSON body 10 MB, kiểm tra magic bytes PNG/JPEG/WebP), lưu trên Supabase Storage (`incident-photos`) qua REST API `fetch` (fallback ổ đĩa cục bộ khi dev/test, D38), cột `photo_urls` trên `incidents` và `work_reports` | `uploads.test.ts`, `out-of-scope.e2e.test.ts` |

### 3.4 Phân loại bằng AI (AI)

| Mã | Yêu cầu | Ưu tiên | Trạng thái | Hiện thực | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| FR-AI-01 | Đề xuất danh mục, mức ưu tiên, độ tin cậy, ghi chú cho điều phối và gợi ý cho KTV từ mô tả sự cố. | M | ✅ | Gemini (`src/ai/`, D18): job `ai-classify` sau `incident.created` → `incident.classified`; tạo sự cố vẫn phân loại ngay bằng luật | `ai.test.ts`, `api.e2e.test.ts` (AI phân loại) |
| FR-AI-02 | LLM lỗi, quá thời gian (mặc định 3 s) hoặc trả sai schema → tự dùng luật từ khoá, ghi `ai_source = RULE_FALLBACK`. | M | ✅ | `src/ai/classify.ts` (`AI_TIMEOUT_MS`, zod); audit `ai.classify` ghi lý do | `ai.test.ts` |
| FR-AI-03 | Câu có "đang học / đang diễn ra / lớp đang" nâng mức MEDIUM/LOW lên HIGH. | S | ✅ | `classifyByRules` | `domain.test.ts` |
| FR-AI-04 | Điều phối viên chấp nhận hoặc sửa phân loại AI; lần sửa được ghi nhật ký. | S | ✅ | `POST /incidents/:id/classification/confirm`, `PATCH /incidents/:id/classification` (D19); `admin/incidents/classification-box.tsx` | `api.e2e.test.ts` (Duyệt phân loại), `domain.test.ts`, `scripts/e2e-admin.mjs` |
| FR-AI-05 | Gợi ý tối ưu trên Dashboard (thiết bị hỏng lặp lại, khu vực nhiều sự cố) và phân tích AI ở màn cảnh báo khẩn. | C | ✅ | `GET /ai/insights` (thống kê, không gọi LLM); Dashboard + `admin/alerts` | `api.e2e.test.ts` (insights) |

### 3.5 Vòng đời sự cố (LIFE)

| Mã | Yêu cầu | Ưu tiên | Trạng thái | Hiện thực | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| FR-LIFE-01 | Trạng thái: `NEW → ASSIGNED → ACCEPTED → IN_PROGRESS (⇄ ON_HOLD) → AWAITING_CONFIRMATION → RESOLVED`; `OVERDUE` do SLA engine đặt. Bảng chuyển đổi và người được phép ở `system-design.md` §5. | M | ✅ | `domain/lifecycle.ts` | `domain.test.ts`, e2e |
| FR-LIFE-02 | Chuyển trạng thái sai thứ tự → 409; đúng thứ tự nhưng sai người → 403. | M | ✅ | `checkTransition` | e2e |
| FR-LIFE-03 | Khoá lạc quan: client gửi `version` đang thấy; đã bị người khác đổi → 409 "tải lại". | M | ✅ | cột `version`, `FOR UPDATE` | e2e |
| FR-LIFE-04 | Mỗi lần đổi trạng thái ghi lịch sử (`incident_status_events`), tin hệ thống trong luồng chat, sự kiện outbox, nhật ký – trong cùng transaction. | M | ✅ | `transition` | e2e |
| FR-LIFE-05 | Người báo xác nhận hoàn thành (`AWAITING_CONFIRMATION → RESOLVED`) hoặc trả lại (`→ IN_PROGRESS`). | M | ✅ | | e2e |
| FR-LIFE-06 | Người báo chấm 1–5 sao khi sự cố đã hoàn thành; chấm lại được. | S | ✅ | `POST /incidents/:id/rating` | e2e |
| FR-LIFE-07 | KTV xác nhận có mặt tại phòng bằng quét QR (phòng hoặc thiết bị trong phòng) trước khi bắt đầu hoặc tiếp tục xử lý; QR sai phòng bị chặn. Không quét được thì gõ mã in dưới QR. KTV được trả việc về điều phối (`→ NEW`, bắt buộc lý do). | S | ✅ | `domain/presence.ts`, `transition` (422 `PRESENCE_REQUIRED` / `QR_INVALID` / `WRONG_ROOM`), `app/tech/[id]/check-in.tsx`, `components/qr-scanner.tsx` (D22) | `domain.test.ts`, `api.e2e.test.ts`, `scripts/e2e-tech.mjs` |
| FR-LIFE-08 | KTV báo kết quả kèm ảnh, vật tư, ghi chú; đã khắc phục cần ghi chú và ≥ 1 ảnh. Người báo và QL xem được kết quả. | S | ✅ | bảng `work_reports`, `checkReport` (422 `REPORT_INCOMPLETE`), `app/tech/[id]/complete`, `components/work-reports.tsx`. Ảnh chỉ đếm số lượng, chưa lưu tệp (D10) | `domain.test.ts`, `api.e2e.test.ts`, `scripts/e2e-tech.mjs` |

### 3.6 Điều phối (DIS)

| Mã | Yêu cầu | Ưu tiên | Trạng thái | Hiện thực | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| FR-DIS-01 | Với mỗi sự cố, tính điểm mọi KTV đang trong ca: `Điểm = 0,35·Chuyên môn + 0,25·(1 − Tải) + 0,20·Khoảng cách + 0,20·Tốc độ`. Định nghĩa từng thành phần ở `system-design.md` §6. | M | ✅ | `domain/dispatch.ts`, `GET /incidents/:id/candidates` | `domain.test.ts` |
| FR-DIS-02 | Quản lý phân công (thường chọn điểm cao nhất) từ các trạng thái `NEW`, `ASSIGNED`, `ACCEPTED`, `OVERDUE`; ghi điểm vào lịch sử và tin hệ thống. | M | ✅ | `POST /incidents/:id/assign` | e2e |
| FR-DIS-03 | Màn Điều phối: hàng đợi sự cố chưa phân công, bảng điểm 4 ứng viên đầu, khối lượng công việc từng KTV. | M | ✅ | `admin/dispatch` (khối lượng công việc vẫn giả lập) | `scripts/e2e-realtime.mjs` |
| FR-DIS-04 | Đổi trọng số công thức phải ghi DECISIONS (ảnh hưởng RQ3) và hỏi chủ dự án. | M | ✅ | quy trình | — |
| FR-DIS-05 | Tự động phân công khi độ tin cậy cao. | C | ⬜ | — | — |

### 3.7 SLA và chuyển cấp (SLA)

| Mã | Yêu cầu | Ưu tiên | Trạng thái | Hiện thực | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| FR-SLA-01 | Hạn SLA = thời điểm tạo + thời hạn theo mức ưu tiên (mặc định EMERGENCY 30 phút · HIGH 4 giờ · MEDIUM 24 giờ · LOW 72 giờ), đọc từ `sla_policies` lúc tạo. | M | ✅ | `create` | e2e |
| FR-SLA-02 | Đạt 75% thời hạn → nhắc KTV và điều phối (một lần). | M | ✅ | `sla.module.ts`, `domain/sla.ts` | e2e + domain |
| FR-SLA-03 | Quá hạn → `OVERDUE`, chuyển cấp bậc 1 (trưởng tổ). Quá hạn thêm 2 giờ → bậc 2 (Phòng Quản trị). | M | ✅ | như trên | e2e |
| FR-SLA-04 | `ON_HOLD` dừng đồng hồ; tiếp tục thì hạn cộng đúng thời gian đã dừng. `AWAITING_CONFIRMATION` không chạy đồng hồ. | M | ✅ | `resumeDeadline` | e2e |
| FR-SLA-05 | Mỗi bước SLA idempotent: chạy lặp, chạy trễ, job cũ của hạn đã đổi đều không gây tác dụng phụ. | M | ✅ | `SlaService.run` (khoá dòng + kiểm tra lại) | e2e |
| FR-SLA-06 | Quản lý sửa thời hạn theo mức ưu tiên (15 phút – 14 ngày); áp dụng cho sự cố mới; ghi nhật ký. | S | ✅ | `GET/PUT /sla-policies`, `admin/sla` | e2e + `scripts/e2e-admin.mjs` |
| FR-SLA-08 | Quản lý chuyển cấp thủ công lên bậc tiếp theo (trưởng tổ → Phòng Quản trị) trước khi SLA tự chuyển; bắt buộc lý do; bấm lặp không nhảy bậc; SLA engine không hạ bậc đã chuyển. | S | ✅ | `POST /incidents/:id/escalate`, `nextEscalationLevel`, `admin/incidents/escalation-box.tsx` (D23) | `domain.test.ts`, `api.e2e.test.ts`, `scripts/e2e-admin.mjs` |
| FR-SLA-07 | Tuỳ chọn chỉ tính giờ làm việc (07:00–21:00, trừ Chủ nhật, ngày lễ). | C | ✅ | `domain/sla.ts#addWorkingMinutes`, `PUT /sla-settings`, công tắc ở `/admin/sla`; khẩn cấp luôn 24/7; Tết âm lịch khai qua `SLA_HOLIDAYS` (D30) | `domain.test.ts`, `api.e2e.test.ts`, `scripts/e2e-admin.mjs` |

### 3.8 Trao đổi và thông báo cá nhân (CHAT)

| Mã | Yêu cầu | Ưu tiên | Trạng thái | Hiện thực | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| FR-CHAT-01 | Mỗi sự cố có một luồng trao đổi giữa người báo, KTV, điều phối; có tin hệ thống cho mỗi thay đổi. Gửi tin không thành công thì báo lỗi và giữ lại nội dung đã gõ. | M | ✅ | `POST /incidents/:id/messages`, `app/incidents/[id]` | e2e |
| FR-CHAT-02 | Người liên quan nhận tin mới và thay đổi trạng thái theo thời gian thực, không cần tải lại. | M | ✅ | Socket.IO, `lib/realtime.ts` | `scripts/e2e-realtime.mjs` |
| FR-CHAT-03 | Thông báo cá nhân sinh từ sự kiện (đã tiếp nhận, đã phân công, được giao việc, quá hạn, tin nhắn mới); giữ qua lần tải lại trang. | S | ✅ | `lib/remote.ts#notificationOf` | e2e |
| FR-CHAT-04 | Màn Tin nhắn liệt kê hội thoại theo sự cố; hỗ trợ ẩn/xoá cuộc trò chuyện theo từng tài khoản. | S | ✅ | `app/messages` dựng luồng từ sự cố người dùng liên quan (báo, theo dõi, được giao; QL thấy tất cả), sắp theo tin chưa đọc; trạng thái đã đọc lưu theo thiết bị (`lib/chat-read.ts`, D26); vuốt sang trái ẩn/xoá cuộc trò chuyện lưu bền vào bảng `hidden_chats` (`GET /incidents/hidden-chats`, `PUT/DELETE /incidents/:id/hide-chat`), không xoá sự cố/nhật ký của người khác | `api.e2e.test.ts`, `scripts/e2e-realtime.mjs` (KTV gửi → SV thấy "Chưa đọc", mở luồng → hết) |

### 3.9 Thông báo khu vực và cảnh báo khẩn (ALERT)

| Mã | Yêu cầu | Ưu tiên | Trạng thái | Hiện thực | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| FR-ALERT-01 | Quản lý gửi thông báo theo phạm vi (toàn trường, khoa, lớp, khu vực, cá nhân) và mức độ; bắt buộc `Idempotency-Key`. | M | ✅ | `POST /alerts`, `admin/alerts` | e2e |
| FR-ALERT-02 | Cảnh báo khẩn – loại `EMERGENCY` hoặc mức `CRITICAL` ("Nghiêm trọng – sơ tán") ở bất kỳ loại nào (D43) – **bắt buộc** người phát xác nhận (`confirm: true`); lưu người xác nhận, yêu cầu báo an toàn, phát `alert.emergency`. | M | ✅ | `CreateAlertBody`, `isEmergencyAlert` (API + `lib/api.ts`), `admin/alerts` (mặc định loại "Khẩn cấp", chế độ API mặc định cả toà nhà chính; mức Nghiêm trọng đổi nút thành "Tôi xác nhận & phát cảnh báo") | e2e |
| FR-ALERT-03 | Mọi người dùng đang kết nối nhận thông báo/cảnh báo ngay; người mất kết nối nhận bù khi kết nối lại. | M | ✅ | outbox `broadcast: true`, `sync` | e2e + `scripts/e2e-admin.mjs` |
| FR-ALERT-04 | Người nhận báo "an toàn" hoặc "cần hỗ trợ"; mở cảnh báo hoặc đánh dấu đã đọc ghi "đã xem". "Đã xem" không ghi đè hai trạng thái kia. | M | ✅ | `POST /alerts/:id/ack` | e2e |
| FR-ALERT-05 | Quản lý theo dõi số đã gửi / đã xem / an toàn / cần hỗ trợ gần thời gian thực và kết thúc cảnh báo. | M | ✅ | `GET /alerts/:id/stats`, `POST /alerts/:id/resolve` | e2e |
| FR-ALERT-06 | Chỉ gửi tới người trong khu vực / khoa / lớp / cá nhân được chọn; xem trước và lưu số người nhận theo tiêu chí. | S | ✅ | `domain/audience.ts`, `alerts.audience_ids`, `GET /alerts/audience`; "trong khu vực" = có hoạt động ở phòng thuộc khu vực trong 12 giờ hoặc KTV trong ca phụ trách tầng (D25) | `domain.test.ts`, `api.e2e.test.ts`, `scripts/e2e-admin.mjs` |
| FR-ALERT-07 | Đẩy thông báo hệ điều hành (Web Push/FCM) khi ứng dụng đóng. | C | ✅ | `PushModule` (`GET /push/vapid-public-key`, `POST/DELETE /push/subscribe`), bảng `push_subscriptions`, `PushService` nghe `OutboxRelay.onPublished` và đẩy qua `web-push` bao phủ đủ 4 vai trò (`alert.sent`, `alert.emergency` mở `/emergency`, `alert.ack` mức `HELP`, `incident.*` gồm KTV trả việc, `chat.message_sent`, `booking.*`, `maintenance.*`, `event.*`, `campus.loan_created`, `lost_found.*`, `attendance.session_updated`); `sw.js` xử lý `push` & `notificationclick` (cảnh báo khẩn gửi `urgent` → `requireInteraction`, rung, `urgency: high`); khoá VAPID phải cố định (thiếu thì API sinh khoá tạm và cảnh báo); đăng ký bị dịch vụ push từ chối (401/403/404/410, Apple 400 `VapidPkHashMismatch`) bị xoá; `POST /push/test` trả `{ sent, removed }`; thiết bị của Quản lý nhận đường dẫn trong khu Quản trị (`adminUrlFor`: `/notifications`, `/emergency` → `/admin/alerts`; `/incidents/…`, `/tech/…` → `/admin/incidents`; `/booking` → `/admin/bookings`; `/events/…` → `/admin/events`; `/lost-found` → `/admin/lost-found`; `/attendance` → `/admin/attendance`); web so khoá của đăng ký cũ với khoá máy chủ, khác thì huỷ và đăng ký lại, đồng bộ lại mỗi lần mở app khi đã cấp quyền (`syncWebPush`); web: lời nhắc bật thông báo ở Trang chủ (`NotifyPrompt`, "Để sau" ẩn 7 ngày), màn `/install` hướng dẫn cài PWA theo iOS/Android rồi bật thông báo (iPhone chỉ nhận Web Push khi mở từ màn hình chính) | `push.test.ts`, `out-of-scope.e2e.test.ts` |
| FR-ALERT-08 | Khi có cảnh báo khẩn đang hiệu lực mà người nhận (SV/GV/KTV) chưa báo "Tôi đã an toàn", ứng dụng bị khoá ở màn toàn màn hình `/emergency` – kể cả khi mở app lúc cảnh báo đang hiệu lực. Chỉ được xem thêm sơ đồ lối thoát (`/map`) và trang mất mạng; bấm link, nút quay lại hay gõ địa chỉ trang khác đều bị đưa về `/emergency`; không có nút thu nhỏ. "Tôi cần hỗ trợ" chưa mở khoá. Mở khoá khi báo an toàn hoặc cảnh báo kết thúc (D44). | M | ✅ | `useEmergencyLock` + `EmergencyTakeover` (`components/emergency-takeover.tsx`, gắn ở `app/providers.tsx`); chỉ ở chế độ API, Quản lý không bị khoá | thủ công |

### 3.10 Quản trị: dashboard và nhật ký (ADM)

| Mã | Yêu cầu | Ưu tiên | Trạng thái | Hiện thực | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| FR-ADM-01 | Dashboard theo 7 ngày / 30 ngày / học kỳ: tổng sự cố, tỷ lệ xử lý, thời gian xử lý trung bình, điểm hài lòng, so với kỳ liền trước, sự cố theo khu vực, hàng đợi cần điều phối. | M | ✅ | `GET /stats`, `admin/dashboard-view.tsx` | e2e |
| FR-ADM-02 | Danh sách sự cố cho quản lý: lọc theo trạng thái, ưu tiên, khu vực; xem chi tiết; xuất danh sách đang lọc ra CSV. | M | ✅ | `GET /incidents` (web tải kèm chi tiết bằng một yêu cầu `?detail=true`, không N+1), `admin/incidents` (CSV UTF-8 có BOM, chặn công thức Excel) | `scripts/e2e-admin.mjs` |
| FR-ADM-03 | Nhật ký mọi thay đổi dữ liệu (ai, lúc nào, đối tượng, thay đổi); tìm kiếm phía server; xuất CSV. | M | ✅ | `audit_logs`, `GET /audit-logs`, `admin/audit` | e2e |
| FR-ADM-04 | Xem chuỗi domain event (outbox) của một sự cố. | S | ✅ | `GET /audit-logs/events` | e2e |
| FR-ADM-05 | Danh mục sự cố kèm số sự cố 30 ngày; thêm/sửa danh mục và từ khoá. | S | ✅ | `GET /categories`, `PATCH /categories/:code`, `GET /categories/public` (công khai, mọi màn web đọc tên/tổ/từ khoá qua `lib/categories.ts` – D47) (tổ, ưu tiên mặc định, từ khoá; audit `category.update`); `app/admin/sla/category-form.tsx`. Mã danh mục cố định – loại mới thêm bằng từ khoá, chủ dự án chọn giữ (D27) | `api.e2e.test.ts`, `scripts/e2e-admin.mjs` |
| FR-ADM-06 | Tỷ lệ sử dụng tài nguyên (phòng, studio). | C | ✅ | `AdminService.stats()` tính `resourceUtilization` từ bảng `bookings`, hiển thị trên Dashboard Admin | `api.e2e.test.ts` |
| FR-ADM-07 | Màn Hiệu quả vận hành theo 7 ngày / 30 ngày / học kỳ, so với kỳ liền trước: thời gian xử lý và thời gian chờ phân công (trung vị, p90), thời gian theo giai đoạn (chờ điều phối, chờ KTV nhận, di chuyển, sửa, tạm hoãn, chờ xác nhận) kèm chỗ nghẽn, tỷ lệ đạt SLA theo mức ưu tiên, tỷ lệ sửa đạt ngay lần đầu, độ lệch tải KTV (CV), thiết bị hỏng lặp lại (số lần, thời gian giữa hai lần hỏng) và tỷ lệ tái phát trong 30 ngày. | S | ✅ | `GET /stats/operations`, `domain/kpi.ts`, `db/seed-history.ts` (lịch sử 120 ngày cho `pnpm db:seed`), `app/admin/operations` (D36) | `kpi.test.ts`, `api.e2e.test.ts` |

### 3.11 Các module mở rộng (OUT)

| Mã | Màn | Trạng thái | Hiện thực | Kiểm chứng |
| --- | --- | --- | --- | --- |
| FR-OUT-01 | Điểm danh QR (`/attendance`, `/attendance/session`) | ✅ | `apps/api/src/attendance/attendance.module.ts`, token HMAC 30 giây, tổng hợp chuyên cần; realtime `attendance.session_updated` & `attendance.checked_in` qua outbox + `query-bridge.ts` | `out-of-scope.e2e.test.ts` |
| FR-OUT-02 | Sự kiện (`/events`, `/events/[slug]`, `/admin/events`) | ✅ | `apps/api/src/events/events.module.ts`, đăng ký, danh sách chờ tự thăng hạng, check-in, xuất CSV; realtime `event.*` qua outbox + `query-bridge.ts` | `out-of-scope.e2e.test.ts` |
| FR-OUT-03 | Đặt phòng (`/booking`, `/admin/bookings`) | ✅ | `apps/api/src/bookings/bookings.module.ts`, chống trùng lịch bằng transaction, khoá phòng/thiết bị có sự cố; realtime `booking.created/approved/rejected/cancelled` tới QL và người đặt (`audienceIds`) + `query-bridge.ts` | `out-of-scope.e2e.test.ts` |
| FR-OUT-04 | Trợ lý AI (`/assistant`) | ✅ | `apps/api/src/assistant/assistant.module.ts`, Gemini kèm ngữ cảnh DB thật + fallback luật + đặt phòng trực tiếp | `out-of-scope.e2e.test.ts` |
| FR-OUT-05 | Đồ thất lạc (`/lost-found`, `/admin/lost-found`) | ✅ | `apps/api/src/lost-found/lost-found.module.ts`, đăng tin nhặt được / tìm đồ kèm chụp/chọn ảnh (`photo_urls`), xác nhận đã trả; realtime `lost_found.created/resolved` qua outbox + `query-bridge.ts` | `out-of-scope.e2e.test.ts` |
| FR-OUT-06 | Bảo trì định kỳ (`/admin/maintenance`, `/tech/maintenance`) | ✅ | `apps/api/src/maintenance/maintenance.module.ts`, lịch tuần, chu kỳ nhóm thiết bị, đề xuất AI từ thống kê sự cố; realtime `maintenance.scheduled/updated` tới QL & KTV (`audienceRoles`) + `query-bridge.ts` | `out-of-scope.e2e.test.ts` |

---

## 4. Yêu cầu phi chức năng

| Mã | Nhóm | Yêu cầu (đo được) | Trạng thái | Cách kiểm chứng |
| --- | --- | --- | --- | --- |
| NFR-01 | Độ tin cậy (RQ1) | 0 báo cáo bị mất và 0 bị trùng khi gửi lúc offline rồi online lại, với N ≥ 100 báo cáo. | ✅ 100 báo cáo qua form, cắt 24 phản hồi sau commit: 0 mất, 0 trùng | `bench/rq1` (T19) |
| NFR-02 | Độ tin cậy | M ≥ 20 request song song cùng `Idempotency-Key` tạo đúng 1 bản ghi. | ✅ | e2e (20 song song), `bench/rq1` |
| NFR-03 | Độ tin cậy | Thay đổi nghiệp vụ, sự kiện outbox và nhật ký nằm trong cùng một transaction; tiến trình chết sau commit thì sự kiện vẫn được phát sau khi khởi động lại. | ✅ kết thúc cưỡng bức API sau commit → tiến trình mới phát lại sau ~2,4 s, client nhận qua `sync` | `bench/rq1` (T19) |
| NFR-04 | Độ tin cậy | Relay outbox chạy nhiều instance không phát trùng (`FOR UPDATE SKIP LOCKED`). | ✅ thiết kế | rà soát `realtime.module.ts` (chưa đo hai relay song song) |
| NFR-05 | Độ tin cậy | Mốc SLA không bị sót khi Redis mất job hoặc API tắt đúng lúc: vòng quét đối soát bắt trễ tối đa một chu kỳ (`SLA_SWEEP_MS`, mặc định 60 s). | ✅ | e2e (sweep) |
| NFR-06 | Hiệu năng (RQ2) | Độ trễ phát sự kiện tới client p95 ≤ 1 s với 200 kết nối đồng thời trên máy chủ 2 vCPU. Mục tiêu sẽ chốt sau khi đo. | 🟡 máy dev (loopback): p95 114 ms với 200 client, 117 ms với 500, 0 mất; chưa đo trên 2 vCPU | `bench/rq2` (T15) |
| NFR-07 | Hiệu năng | Client mất kết nối nhận bù đủ sự kiện qua `sync` (tối đa 500 sự kiện mỗi lần). | ✅ | e2e |
| NFR-08 | Điều phối (RQ3) | So với phân công tuần tự, điều phối chấm điểm giảm thời gian xử lý trung bình và độ lệch tải trên cùng bộ dữ liệu mô phỏng. | 🟡 thời gian: đạt (giảm 65–91 % so với round-robin, 12–58 % so với round-robin theo tổ, 30 seed, CI 95 %); độ lệch tải: không đạt so với round-robin / người rảnh nhất | `bench/rq3` (T20), `results/summary.md` |
| NFR-09 | Khả dụng offline | Các màn chính mở được khi offline (shell đã cache); điều hướng lỗi mạng rơi về `/offline`. | ✅ | `public/sw.js` |
| NFR-10 | Bảo mật | Mật khẩu băm bcrypt; JWT ký bằng `JWT_SECRET` (production từ chối khoá thiếu/mẫu/< 32 ký tự); CORS và Socket.IO chỉ nhận `WEB_ORIGIN`; validate mọi input bằng zod; không lộ sự cố của người khác. | ✅ | e2e |
| NFR-11 | Bảo mật | Giới hạn tần suất đăng nhập và tạo sự cố. | ✅ đăng nhập sai 5 lần / 15 phút theo (IP, email); 10 sự cố mới / 10 phút theo tài khoản; 429 + Retry-After (D28) | `api.e2e.test.ts` "Giới hạn tần suất", `domain.test.ts` |
| NFR-12 | Truy vết | Mọi thay đổi dữ liệu nghiệp vụ có dòng `audit_logs`. | ✅ | e2e |
| NFR-13 | Khả năng truy cập | Phần tử bấm được ≥ 44 px, nút chỉ có icon có `aria-label`, `text-subtle` chỉ dùng cho icon/placeholder (tương phản ≥ 3:1). | ✅ | rà soát + `design-system.md` |
| NFR-14 | Responsive | Không màn nào tràn ngang ở 360 / 768 / 1024 / 1440 px; Admin dưới 1024 px dùng menu ngăn kéo; màn SV/GV và KTV từ 1024 px có bản web (menu bên, lưới nhiều cột – D31, D41). | ✅ | `scripts/check-responsive.mjs` |
| NFR-15 | Bảo trì | API: typecheck + test + build xanh; Web: typegen + tsc + eslint + build xanh ở cả chế độ demo và API; CI chạy trên mỗi push. | ✅ | `.github/workflows/ci.yml` |
| NFR-16 | Triển khai | Chạy được bằng Docker Compose (api, Redis, Nginx có WebSocket) với HTTPS; PostgreSQL trên dịch vụ quản lý (production: Supabase). | ✅ | `Dockerfile.api`, `docker-compose.prod.yml`, `deploy/nginx-api.conf`, `docs/deploy.md`, CI/CD `.github/workflows/deploy-api.yml`, `.github/workflows/migrate-db.yml` |
| NFR-17 | Ngôn ngữ | Toàn bộ giao diện tiếng Việt có dấu; múi giờ hiển thị Asia/Ho_Chi_Minh. | ✅ | rà soát |

---

## 5. Use case chính

Biểu đồ use case và sơ đồ tuần tự ở `system-design.md` §3–§4. Dưới đây là đặc tả rút gọn.

### UC-01 Báo sự cố bằng QR

- **Tác nhân:** sinh viên / giảng viên.
- **Tiền điều kiện:** đã đăng nhập; phòng có mã QR.
- **Luồng chính:**
  1. Quét QR → trang phòng.
  2. Chọn "Báo cáo sự cố".
  3. Nhập mô tả, chọn loại gợi ý, chụp ảnh.
  4. Gửi. Client sinh `Idempotency-Key`.
  5. API tạo sự cố, phân loại sơ bộ, tính hạn SLA, ghi outbox.
  6. Màn kết quả hiện mã `SC-xxxx` và tiến trình 4 bước.
  7. Điều phối thấy sự cố mới ngay lập tức.
- **Luồng thay thế:**
  - 4a. Mất mạng → vào hàng đợi IndexedDB, hiện "Đã lưu vào hàng đợi". Có mạng lại thì Service Worker hoặc trang tự gửi cùng khoá cũ.
  - 5a. Phòng không tồn tại → 422, form báo lỗi.
  - 5b. Gửi lại cùng khoá → 200 `duplicate: true`, không tạo thêm.
- **Hậu điều kiện:** sự cố `NEW` có hạn SLA; SLA engine đã đặt các mốc.
- **Yêu cầu:** FR-REP-01..06, FR-AI-01, FR-SLA-01, NFR-01, NFR-02.

### UC-02 Điều phối và phân công

- **Tác nhân:** quản lý.
- **Luồng chính:**
  1. Màn Điều phối hiện hàng đợi.
  2. Chọn sự cố → hệ thống tính bảng điểm ứng viên.
  3. Bấm "Phân công (đề xuất)".
  4. API kiểm tra trạng thái cho phép phân công, khoá dòng, cập nhật, ghi outbox.
  5. KTV thấy việc mới; người báo nhận thông báo "đã phân công".
- **Luồng thay thế:**
  - 4a. Sự cố đã ở trạng thái không phân công được → 409.
  - 4b. Nhân viên không trong ca → 422.
- **Yêu cầu:** FR-DIS-01..03, FR-CHAT-02, FR-CHAT-03.

### UC-03 Xử lý sự cố (KTV)

- **Tác nhân:** kỹ thuật viên.
- **Luồng chính:**
  1. Mở "Việc của tôi".
  2. Bấm "Nhận việc" (`ACCEPTED`, gửi kèm `version`).
  3. Tới phòng, quét QR xác nhận có mặt (`IN_PROGRESS`).
  4. Xử lý.
  5. Báo kết quả (`AWAITING_CONFIRMATION`).
  6. Người báo xác nhận (`RESOLVED`) và chấm sao.
- **Luồng thay thế:**
  - 4a. Chờ linh kiện → `ON_HOLD`, SLA dừng; tiếp tục → `IN_PROGRESS`, hạn lùi tương ứng.
  - 2a. Người khác vừa cập nhật → 409, giao diện tải lại trạng thái thật.
  - 6a. Người báo chưa hài lòng → trả về `IN_PROGRESS`.
- **Yêu cầu:** FR-LIFE-01..08, FR-SLA-04.

### UC-04 SLA quá hạn và chuyển cấp

- **Tác nhân:** SLA engine.
- **Luồng chính:**
  1. Job BullMQ đến hạn (hoặc vòng quét tìm thấy).
  2. Khoá dòng, kiểm tra lại bước đến hạn.
  3. Ghi `OVERDUE` / bậc chuyển cấp, lịch sử, tin hệ thống, outbox, nhật ký.
  4. KTV và điều phối nhận thông báo; màn hình đổi sang "Quá hạn".
- **Yêu cầu:** FR-SLA-02..05, NFR-05.

### UC-05 Phát cảnh báo khẩn

- **Tác nhân:** quản lý; người nhận là mọi người dùng.
- **Luồng chính:**
  1. Chọn loại "Khẩn cấp", khu vực, mức độ, nội dung.
  2. Bấm "Tôi xác nhận & phát cảnh báo".
  3. API lưu cảnh báo với người xác nhận, ghi outbox `broadcast`.
  4. Mọi người dùng thấy banner đỏ ngay; mở màn cảnh báo → "đã xem".
  5. Người nhận bấm "Tôi đã an toàn" hoặc "Tôi cần hỗ trợ".
  6. Quản lý theo dõi số liệu.
  7. Kết thúc cảnh báo.
- **Luồng thay thế:** 2a. Thiếu xác nhận → 400.
- **Yêu cầu:** FR-ALERT-01..05, C-07.

---

## 6. Yêu cầu giao diện ngoài

- **Người dùng:** 34 route (bảng ở `system-design.md` §9). Thiết kế chuẩn trong canvas; quy tắc ở `design-system.md`.
- **Phần mềm:**
  - REST JSON qua HTTPS.
  - Socket.IO, bắt tay bằng JWT, sự kiện `event`, lệnh `sync`.
  - PostgreSQL 16; Redis 7.
  - Nhà cung cấp LLM (T14, chưa chọn).
- **Phần cứng:** camera điện thoại để quét QR (có phương án chọn ảnh).

---

## 7. Ma trận truy vết rút gọn

| Câu hỏi nghiên cứu | Yêu cầu | Bằng chứng khi bảo vệ |
| --- | --- | --- |
| RQ1 | FR-REP-02, FR-REP-03, FR-LIFE-03, FR-LIFE-04, FR-SLA-05, NFR-01..05 | `api.e2e.test.ts`, `scripts/e2e-realtime.mjs`, `bench/rq1/results/` (T19) |
| RQ2 | FR-CHAT-02, FR-ALERT-03, NFR-06, NFR-07 | `scripts/e2e-*.mjs` (độ trễ đơn lẻ), `bench/rq2/results/` (T15) |
| RQ3 | FR-DIS-01..04, NFR-08 | `domain.test.ts`, `bench/rq3` (T20) |

## 8. Việc mở theo yêu cầu (cho agent)

| Yêu cầu | Task | Ghi chú |
| --- | --- | --- |
| NFR-06 (đo lại trên máy chủ 2 vCPU) | T15 / T21 | Chạy `bench/rq2` sau khi triển khai |
| NFR-08 | T20 xong | Chủ dự án chọn: diễn đạt lại vế "độ lệch tải" hay giữ 🟡 (xem `bench/rq3/README.md`) |
| NFR-16 | T21 | Hỏi chủ dự án nơi triển khai |
| NFR-11 | T31 xong | |
| FR-SLA-07 | T33 xong | |
