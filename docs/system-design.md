# Phân tích và thiết kế hệ thống – DAU Smart Campus

> Phiên bản 1.0 · 05/12/2026 · khớp với code trên `main`.
> Yêu cầu nằm ở [`srs.md`](srs.md) (mã `FR-*`, `NFR-*`). Tài liệu này mô tả hệ thống **đang chạy**, không phải dự định. Khi code đổi, sửa tài liệu trong cùng commit.
> Sơ đồ viết bằng Mermaid; GitHub và hầu hết trình xem Markdown hiển thị trực tiếp.

## Mục lục

1. [Tổng quan kiến trúc](#1-tổng-quan-kiến-trúc)
2. [Công nghệ và lý do chọn](#2-công-nghệ-và-lý-do-chọn)
3. [Mô hình use case](#3-mô-hình-use-case)
4. [Luồng nghiệp vụ chính (sơ đồ tuần tự)](#4-luồng-nghiệp-vụ-chính)
5. [Máy trạng thái sự cố](#5-máy-trạng-thái-sự-cố)
6. [Thuật toán điều phối](#6-thuật-toán-điều-phối)
7. [SLA engine](#7-sla-engine)
8. [Dữ liệu: ERD và từ điển dữ liệu](#8-dữ-liệu)
9. [Thiết kế API và realtime](#9-thiết-kế-api-và-realtime)
10. [Thiết kế phía web](#10-thiết-kế-phía-web)
11. [Độ tin cậy (RQ1)](#11-độ-tin-cậy)
12. [Bảo mật](#12-bảo-mật)
13. [Triển khai](#13-triển-khai)
14. [Hướng dẫn mở rộng cho agent](#14-hướng-dẫn-mở-rộng-cho-agent)

---

## 1. Tổng quan kiến trúc

Hệ thống chia thành hai ứng dụng giao tiếp qua REST và Socket.IO, xây quanh **kiến trúc hướng sự kiện với transactional outbox**:

- Mọi thay đổi nghiệp vụ ghi kèm một sự kiện vào bảng `outbox_events` trong **cùng transaction**.
- `OutboxRelay` đọc sự kiện chưa phát, đẩy qua Socket.IO tới đúng người nhận, rồi đánh dấu đã phát.
- Các module khác (SLA engine) nghe sự kiện đã phát để làm việc tiếp theo.

```mermaid
flowchart LR
  subgraph Client["Trình duyệt / PWA"]
    UI["Next.js 16 App Router<br/>Zustand store"]
    SW["Service Worker<br/>public/sw.js"]
    IDB[("IndexedDB<br/>queue · sent · meta")]
    UI <--> IDB
    SW <--> IDB
  end

  subgraph API["apps/api – NestJS 12"]
    REST["REST controllers<br/>auth · incidents · rooms · alerts · admin"]
    SVC["Services<br/>+ domain/ (hàm thuần)"]
    RELAY["OutboxRelay<br/>FOR UPDATE SKIP LOCKED"]
    GW["EventsGateway<br/>Socket.IO"]
    SLA["SLA engine<br/>SlaScheduler + SlaService"]
  end

  PG[("PostgreSQL<br/>27 bảng")]
  RD[("Redis 7<br/>BullMQ queue 'sla'")]

  UI -- "REST + JWT<br/>Idempotency-Key" --> REST
  SW -- "Background Sync<br/>POST /incidents" --> REST
  REST --> SVC
  SVC -- "1 transaction:<br/>dữ liệu + outbox + audit" --> PG
  RELAY -- "đọc sự kiện chưa phát" --> PG
  RELAY --> GW
  GW -- "event / sync" --> UI
  RELAY -- "onPublished" --> SLA
  SLA -- "job trễ" --> RD
  SLA -- "bước SLA trong transaction" --> PG
```

**Nguyên tắc kiến trúc**

| # | Nguyên tắc | Hệ quả trong code |
| --- | --- | --- |
| P1 | Không phát Socket.IO trực tiếp từ service | Service chỉ gọi `emit(tx, type, id, payload)` ghi outbox |
| P2 | Mọi ghi nghiệp vụ là một transaction gồm dữ liệu + lịch sử + outbox + audit | Hoặc tất cả cùng có, hoặc không có gì |
| P3 | Mọi bước có thể chạy lặp đều idempotent | Idempotency-Key cho tạo mới, `version` cho cập nhật, kiểm tra lại trạng thái cho SLA |
| P4 | Logic nghiệp vụ thuần nằm ở `apps/api/src/domain/` | Unit test không cần DB: `lifecycle`, `classify`, `dispatch`, `sla` |
| P5 | Web có một bộ nhớ đệm duy nhất (Zustand) | Màn hình không biết dữ liệu đến từ demo hay API (D14) |

## 2. Công nghệ và lý do chọn

| Thành phần | Công nghệ | Lý do (quyết định) |
| --- | --- | --- |
| Web | Next.js 16 (App Router, `cacheComponents`), React 19 + React Compiler, Tailwind 4 | PWA, render nhanh, một codebase cho mobile và Admin |
| Trạng thái client | Zustand 5, TanStack Query (màn Admin) | Nhẹ; store dùng chung cho demo và API (D03, D14) |
| Form | React Hook Form + Zod 4 | Validate cùng thư viện với API |
| Offline | Service Worker viết tay + `idb` | Kiểm soát Background Sync và cache (D09) |
| API | NestJS 12 (ESM), Standard Schema validation | Module rõ ràng, DI, WebSocket gateway sẵn (D12) |
| ORM | Drizzle 0.45 + drizzle-kit | Prisma bị chặn tải engine; Drizzle là SQL thuần, migration là file SQL (D11) |
| CSDL | PostgreSQL 17 (Supabase) / 16 (CI) | Transaction, `FOR UPDATE SKIP LOCKED`, JSONB (D37) |
| Lưu trữ tệp ảnh | Supabase Storage (`incident-photos`) | Upload qua REST API bằng `fetch` với `SUPABASE_SECRET_KEY`; fallback ổ đĩa cục bộ `uploads/` khi dev/test (D38) |
| Hàng đợi | Redis 7 + BullMQ 6 + ioredis | Job trễ chính xác cho SLA (D15) |
| Realtime | Socket.IO 4 | Phòng theo user/role, ack cho `sync`, tự kết nối lại |
| Kiểm thử | Vitest + SWC (API), Playwright (E2E) | Test trên PostgreSQL và Redis thật |

## 3. Mô hình use case

```mermaid
flowchart LR
  SV(["Sinh viên"]) & GV(["Giảng viên"]) --> U1["UC-01 Báo sự cố bằng QR"]
  SV & GV --> U6["Theo dõi, trao đổi, xác nhận, chấm sao"]
  SV & GV & KTV & QL --> U7["Nhận thông báo, báo an toàn / cần hỗ trợ"]
  KTV(["Kỹ thuật viên"]) --> U3["UC-03 Nhận và xử lý sự cố"]
  QL(["Quản lý / Điều phối"]) --> U2["UC-02 Điều phối, phân công"]
  QL --> U5["UC-05 Phát thông báo, cảnh báo khẩn"]
  QL --> U8["Dashboard, nhật ký, cấu hình SLA, tài khoản"]
  SLAE(["SLA engine"]) --> U4["UC-04 Nhắc, quá hạn, chuyển cấp"]
  AI(["Dịch vụ AI"]) -.đề xuất.-> U1
  U1 -.include.-> UQ["Hàng đợi offline"]
  U3 -.extend.-> UH["Tạm hoãn chờ linh kiện"]
```

Đặc tả từng use case ở `srs.md` §5. Phân quyền theo vai trò:

| Chức năng | SV | GV | KTV | QL |
| --- | :-: | :-: | :-: | :-: |
| Báo sự cố, theo dõi, xác nhận sự cố của mình | ✓ | ✓ | ✓ | ✓ |
| Xem sự cố được giao, nhận việc, cập nhật tiến độ | | | ✓ | |
| Xem mọi sự cố, điều phối, phân công | | | | ✓ |
| Chat theo sự cố | người liên quan | người liên quan | người liên quan | ✓ |
| Phát thông báo / cảnh báo khẩn | | | | ✓ |
| Dashboard, nhật ký, cấu hình SLA, tài khoản | | | | ✓ |

"Người liên quan" là người báo hoặc người được giao sự cố đó. Người không liên quan gọi chi tiết sự cố nhận 404.

Điều hướng theo vai trò ở web (chế độ API): `lib/role-routes.ts` quy định trang thuộc vai trò nào. Quản lý mở trang PWA SV/GV thì `RoleGuard` (trong `MobileShell`) chuyển sang trang Quản trị tương ứng; chuông thông báo Quản trị và push gửi tới thiết bị của Quản lý (`adminUrlFor` ở `push.module.ts`, bao gồm cả `/booking`, `/events`, `/lost-found`, `/attendance`) dùng cùng phép ánh xạ. Màn `/emergency` vẫn mở được cho Quản lý xem trước, nút quay lại về `/admin/alerts`. Web Push (`PushService`) bao phủ toàn bộ 4 vai trò: sự cố & trả việc, cảnh báo khẩn & báo cần hỗ trợ (`HELP`), chat, đặt phòng, mượn thiết bị, bảo trì định kỳ, sự kiện, đồ thất lạc và mở phiên điểm danh QR.

## 4. Luồng nghiệp vụ chính

### 4.1 Báo sự cố khi mạng chập chờn (UC-01, RQ1)

```mermaid
sequenceDiagram
  autonumber
  actor SV as Sinh viên
  participant UI as Web (store)
  participant IDB as IndexedDB
  participant SW as Service Worker
  participant API as POST /incidents
  participant DB as PostgreSQL
  participant R as OutboxRelay
  actor QL as Điều phối

  SV->>UI: Gửi báo cáo
  UI->>UI: key = crypto.randomUUID()
  alt Có mạng
    UI->>API: POST + Idempotency-Key
  else Mất mạng (hoặc fetch lỗi TypeError)
    UI->>IDB: enqueue({key, ...})
    UI->>SW: register sync "report-queue"
    UI-->>SV: "Đã lưu vào hàng đợi"
    Note over SW,IDB: Có mạng lại
    SW->>IDB: đọc queue + meta(apiUrl, token)
    SW->>API: POST + cùng Idempotency-Key
  end
  API->>DB: BEGIN
  API->>DB: INSERT idempotency_keys ON CONFLICT DO NOTHING
  alt Khoá mới
    API->>DB: INSERT incidents, status_events, messages, outbox_events, audit_logs
    API->>DB: COMMIT
    API-->>UI: 201 {id, duplicate:false}
  else Khoá đã có (gửi lặp / song song)
    API->>DB: SELECT sự cố cũ, COMMIT
    API-->>UI: 200 {id, duplicate:true}
  end
  UI->>IDB: markSent(key → id)
  R->>DB: SELECT outbox chưa phát FOR UPDATE SKIP LOCKED
  R-->>QL: Socket.IO "event" incident.created
```

Request trùng khoá chạy song song sẽ chờ ở ràng buộc unique của `idempotency_keys` tới khi transaction đầu commit, rồi rơi vào nhánh "đã có". Test gửi 20 request song song chỉ tạo đúng 1 sự cố.

**Gộp báo cáo trùng (FR-REP-07, D24):** trong transaction tạo, API khoá dòng phòng (các báo cáo cùng phòng xếp hàng), rồi tìm sự cố còn mở (`NEW`…`ON_HOLD`, `OVERDUE`) cùng phòng, tạo trong 120 phút (`DEDUPE_WINDOW_MIN`), cùng thiết bị khi cả hai có mã, nếu không thì cùng danh mục theo luật (`domain/dedupe.ts`). Khớp → tăng `duplicates`, cộng ảnh, thêm người báo vào `follower_ids`, tin hệ thống, outbox `incident.duplicate_merged`, audit `incident.merge_duplicate`; khoá idempotency trỏ tới sự cố đó. Không khớp → tạo mới như trên.

### 4.2 Điều phối và nhận việc (UC-02, UC-03)

```mermaid
sequenceDiagram
  autonumber
  actor QL as Quản lý
  participant API
  participant DB as PostgreSQL
  participant R as Relay + Gateway
  actor KTV
  actor SV as Người báo

  QL->>API: GET /incidents/:id/candidates
  API->>DB: KTV đang trong ca + số việc đang mở
  API-->>QL: bảng điểm (domain/dispatch.ts)
  QL->>API: POST /incidents/:id/assign {staffId}
  API->>DB: BEGIN · SELECT … FOR UPDATE · kiểm tra ASSIGNABLE
  API->>DB: UPDATE status=ASSIGNED, version+1 WHERE version=cũ
  API->>DB: status_events + messages + outbox(incident.assigned) + audit · COMMIT
  R-->>KTV: event incident.assigned (user:KTV)
  R-->>SV: event incident.assigned (user:người báo)
  KTV->>API: PATCH /status {to: ACCEPTED, version}
  alt version khớp và đúng quyền
    API-->>KTV: 200
    R-->>SV: event incident.status_changed
  else Người khác vừa sửa
    API-->>KTV: 409 → web tải lại sự cố
  end
```

### 4.3 SLA quá hạn (UC-04)

```mermaid
sequenceDiagram
  autonumber
  participant R as OutboxRelay
  participant S as SlaScheduler
  participant Q as BullMQ (Redis)
  participant W as Worker → SlaService.run
  participant DB as PostgreSQL
  participant SW as Vòng quét (SLA_SWEEP_MS)

  R->>S: onPublished(incident.*)
  S->>DB: đọc createdAt, slaDeadline, trạng thái
  S->>Q: addBulk 3 job trễ, jobId = id_bước_mốcGiờ
  Note over Q: Đặt lặp cùng jobId → BullMQ bỏ qua
  Q->>W: job "breach" đến hạn
  W->>DB: BEGIN · SELECT … FOR UPDATE
  W->>W: dueStep(state, now)
  alt Bước còn hiệu lực
    W->>DB: UPDATE OVERDUE + escalation_level=1 + version+1
    W->>DB: status_events + messages + outbox + audit · COMMIT
  else Đã xử lý / đã đổi hạn / tạm hoãn
    W->>DB: ROLLBACK (không làm gì)
  end
  SW->>DB: tìm sự cố có bước đến hạn (lưới an toàn)
  SW->>W: run(id) cho từng sự cố
```

### 4.4 Cảnh báo khẩn (UC-05)

```mermaid
sequenceDiagram
  autonumber
  actor QL as Quản lý
  participant API
  participant DB
  participant R as Relay + Gateway
  actor U as Mọi người dùng

  QL->>API: POST /alerts {kind: EMERGENCY, confirm: true} + Idempotency-Key
  API->>DB: alerts(confirmed_by, audience_ids) + outbox(alert.emergency, broadcast | audienceIds) + audit
  R-->>U: event alert.emergency (cả toà nhà: mọi vai trò; theo khu vực: người trong khu vực + mọi KTV + QL)
  U->>API: GET /alerts → banner đỏ, EmergencyTakeover khoá ở màn /emergency tới khi báo an toàn (D44)
  R-->>U: Web Push urgent (app đóng) → bấm thông báo mở /emergency
  U->>API: POST /alerts/:id/ack {SEEN}
  U->>API: POST /alerts/:id/ack {SAFE | HELP}
  API->>DB: upsert alert_acks + outbox(alert.ack → chỉ quản lý)
  loop mỗi 2 giây
    QL->>API: GET /alerts/:id/stats
  end
  QL->>API: POST /alerts/:id/resolve → event alert.resolved (broadcast)
```

**Người nhận theo đối tượng (FR-ALERT-06, D25, `domain/audience.ts`):** toàn trường hoặc khu vực "Toà nhà chính" → mọi người (`audience_ids = null`, broadcast). Theo khu vực → người có hoạt động ở phòng thuộc khu vực trong 12 giờ (báo / theo dõi / được giao sự cố) + KTV trong ca phụ trách tầng đó + QL; khẩn cấp theo khu vực thêm mọi KTV. Theo khoa / lớp → người có `users.unit` chứa tên khoa / mã lớp + QL. Cá nhân → đúng người đó + QL. `recipients` lưu số người nhận lúc phát.

## 5. Máy trạng thái sự cố

```mermaid
stateDiagram-v2
  [*] --> NEW: tạo (người báo)
  NEW --> ASSIGNED: phân công (QL)
  ASSIGNED --> ASSIGNED: phân công lại (QL)
  ASSIGNED --> ACCEPTED: nhận việc (KTV được giao)
  ACCEPTED --> ASSIGNED: phân công lại (QL)
  ACCEPTED --> IN_PROGRESS: quét QR có mặt (KTV)
  IN_PROGRESS --> ON_HOLD: tạm hoãn (KTV/QL) · SLA dừng
  ON_HOLD --> IN_PROGRESS: quét QR tiếp tục (KTV) / tiếp tục (QL) · hạn lùi
  ACCEPTED --> NEW: trả việc (KTV)
  IN_PROGRESS --> NEW: trả việc (KTV)
  ON_HOLD --> NEW: trả việc (KTV)
  OVERDUE --> NEW: trả việc (KTV)
  IN_PROGRESS --> AWAITING_CONFIRMATION: báo xong (KTV)
  AWAITING_CONFIRMATION --> RESOLVED: xác nhận (người báo/QL)
  AWAITING_CONFIRMATION --> IN_PROGRESS: trả lại (người báo/QL)
  NEW --> OVERDUE: quá hạn (SLA engine)
  ASSIGNED --> OVERDUE: quá hạn
  ACCEPTED --> OVERDUE: quá hạn
  IN_PROGRESS --> OVERDUE: quá hạn
  OVERDUE --> ASSIGNED: phân công lại (QL)
  OVERDUE --> ACCEPTED: nhận việc (KTV)
  OVERDUE --> IN_PROGRESS: quét QR xử lý (KTV)
  OVERDUE --> AWAITING_CONFIRMATION: báo xong (KTV)
  RESOLVED --> [*]
```

Nguồn chuẩn: `apps/api/src/domain/lifecycle.ts`.
- `TRANSITIONS` quy định ai được chuyển từ trạng thái nào sang trạng thái nào.
- `ASSIGNABLE = NEW, ASSIGNED, ACCEPTED, OVERDUE`.
- Chuyển sang `ASSIGNED` chỉ đi qua `POST /incidents/:id/assign`.
- Chuyển sang `OVERDUE` chỉ do SLA engine.
- **Có mặt (FR-LIFE-07, D22):** KTV được giao chuyển sang `IN_PROGRESS` từ `ACCEPTED` / `OVERDUE` / `ON_HOLD` phải gửi `presence.qr` – nội dung QR phòng (`/r/<slug>`) hoặc thiết bị (`/e/<mã>`) thuộc đúng phòng của sự cố (`domain/presence.ts`). Thiếu → 422 `PRESENCE_REQUIRED`; mã lạ → 422 `QR_INVALID`; phòng khác → 422 `WRONG_ROOM`. QL tiếp tục hộ không cần QR. Lịch sử lưu `meta.presence`.
- **Báo kết quả (FR-LIFE-08):** khi KTV được giao chuyển sang `AWAITING_CONFIRMATION` / `ON_HOLD` / `NEW`, `report` bắt buộc theo `checkReport`: đã khắc phục cần ghi chú ≥ 5 ký tự và ≥ 1 ảnh; tạm hoãn và trả việc cần lý do ≥ 5 ký tự. Thiếu → 422 `REPORT_INCOMPLETE`. Mỗi lần báo ghi một dòng `work_reports`.
- **Trả việc:** `→ NEW` xoá `assignee_id`, sự cố quay lại hàng chờ điều phối, hạn SLA giữ nguyên.
- Sai thứ tự trả 409, sai người trả 403.

## 6. Thuật toán điều phối

**Công thức** (FR-DIS-01, `apps/api/src/domain/dispatch.ts`, bản sao ở `apps/web/src/lib/dispatch.ts` cho chế độ demo):

```
Điểm = 0,35 · Chuyên môn + 0,25 · (1 − Tải) + 0,20 · Khoảng cách + 0,20 · Tốc độ
```

| Thành phần | Định nghĩa | Nguồn dữ liệu |
| --- | --- | --- |
| Chuyên môn ∈ [0,1] | `staff.skills[category]`, mặc định 0,1 nếu không có | bảng `staff` (JSONB) |
| Tải ∈ [0,1] | `min(số việc đang mở / capacity, 1)`; việc đang mở = trạng thái thuộc `OPEN_STATUSES` | đếm `incidents` |
| Khoảng cách ∈ [0,1] | `1 − min(|tầng KTV − tầng phòng|, 7) / 7` | `staff.floor`, `rooms.floor` |
| Tốc độ ∈ [0,1] | Chỉ số tốc độ xử lý lịch sử | `staff.speed` |

- Ứng viên là KTV có `on_shift = true` và tài khoản đang hoạt động; sắp xếp giảm dần theo điểm, làm tròn 3 chữ số.
- Tổng trọng số bằng 1 (có test).
- **Đổi trọng số phải hỏi chủ dự án và ghi DECISIONS**, vì ảnh hưởng thí nghiệm RQ3.

**Độ phức tạp:** O(n log n) với n là số KTV trong ca (vài chục người), tính lại mỗi lần mở bảng điểm.

**Thí nghiệm RQ3 (T20, `bench/rq3`, D21):** mô phỏng sự kiện rời rạc gọi đúng `scoreCandidates`, so với round-robin, "người rảnh nhất" và round-robin theo tổ.
- Thiết lập: 2 đội (5 và 10 KTV) × 3 mức tải (ρ = 0,5 / 0,7 / 0,85) × 30 seed. Bốn chiến lược chạy trên cùng luồng sự cố và cùng nhiễu (so sánh theo cặp).
- Thời gian hoàn thành trung bình: chấm điểm thấp nhất ở cả 6 cấu hình (CI 95 %). Giảm 65–91 % so với round-robin và người rảnh nhất, 12–58 % so với round-robin theo tổ. Đạt SLA 96–99 %.
- Kiểm tra độ nhạy (tay nghề ảnh hưởng ít): vẫn thắng round-robin và theo tổ ở cả 6 ô; thua "người rảnh nhất" 3 % ở đội 10 KTV tải thấp.
- Độ lệch tải (CV phút làm việc) cao hơn round-robin và người rảnh nhất, vì việc dồn về người đúng nghề. NFR-08 đạt về thời gian, chưa đạt về cân bằng tải.
- Số liệu đầy đủ: `bench/rq3/results/summary.md`; giả định và giới hạn: `bench/rq3/README.md`.

## 7. SLA engine

Nguồn: `apps/api/src/domain/sla.ts` (hàm thuần) và `apps/api/src/sla/sla.module.ts`.

| Mốc | Thời điểm | Điều kiện trạng thái | Tác dụng |
| --- | --- | --- | --- |
| warn | `createdAt + 0,75 · (deadline − createdAt)` | `SLA_RUNNING` và chưa nhắc | `sla_warned_at`, tin hệ thống, `incident.sla_warning` |
| breach | `deadline` | `SLA_RUNNING` | `OVERDUE`, `escalation_level = max(1, bậc hiện tại)`, `incident.status_changed` |
| escalate | `deadline + 2 giờ` | `OVERDUE` và bậc < 2 | `escalation_level = 2`, `incident.escalated` |

- `SLA_RUNNING = NEW, ASSIGNED, ACCEPTED, IN_PROGRESS`. `ON_HOLD` và `AWAITING_CONFIRMATION` không chạy đồng hồ.
- **Chuyển cấp thủ công (FR-SLA-08, D23):** quản lý gọi `POST /incidents/:id/escalate { reason, expectedLevel }` → bậc tiếp theo (`nextEscalationLevel`: 0 → 1 → 2), không đổi trạng thái. `expectedLevel` nhỏ hơn bậc hiện tại → 200 không ghi gì (bấm lặp); lớn hơn → 409 `ESCALATION_CHANGED`; đã bậc 2 → 409 `MAX_ESCALATION`. Phát `incident.escalated` kèm `manual: true`.
- **Tạm hoãn:** vào `ON_HOLD` ghi `sla_paused_at`. Ra khỏi `ON_HOLD` thì `deadline += now − sla_paused_at` (`resumeDeadline`).
- **Hai lớp bảo đảm:**
  1. BullMQ job trễ (chính xác tới giây, `attempts: 5`, backoff mũ).
  2. Vòng quét đối soát mỗi `SLA_SWEEP_MS` (mặc định 60 s, tối đa 500 sự cố mỗi lần).

  Không có `REDIS_URL` thì chỉ chạy lớp 2. `/health` báo chế độ (`bullmq` hoặc `sweep`).
- **Idempotent:** `SlaService.run(id)` khoá dòng rồi gọi `dueStep` để xác định lại bước đến hạn. Job lặp, job của hạn cũ hay job chạy trễ đều không gây tác dụng phụ.
- Thời hạn theo mức ưu tiên đọc từ `sla_policies` lúc tạo sự cố. Sửa qua `PUT /sla-policies` chỉ ảnh hưởng sự cố mới.
- Chế độ "chỉ tính giờ làm việc" (FR-SLA-07, D30): `app_settings["sla.business_hours"]`, sửa qua `PUT /sla-settings`. Bật thì hạn = cộng phút làm việc 07:00–21:00 (UTC+7), bỏ Chủ nhật, lễ cố định 1/1, 30/4, 1/5, 2/9 và ngày khai trong `SLA_HOLIDAYS` (`domain/sla.ts#addWorkingMinutes`). EMERGENCY luôn 24/7. Áp dụng khi tạo sự cố, AI đổi mức, quản lý đổi mức; tạm hoãn vẫn cộng đúng khoảng đã dừng theo giờ đồng hồ; mốc nhắc 75% tính trên khoảng đồng hồ từ lúc tạo tới hạn.
- **Đổi mức ưu tiên** (AI áp kết quả hoặc QL sửa tay – FR-AI-04, `reprioritize`): `deadline += phút(mức mới) − phút(mức cũ)`, giữ phần đã cộng khi tạm hoãn. Hạn lùi xa hơn và mốc 75% mới còn ở tương lai → xoá `sla_warned_at`. Hạn mới đã qua khi đồng hồ đang chạy → 409 `SLA_DEADLINE_PAST`, QL đồng ý thì lưu và SLA engine đặt `OVERDUE` ngay. Đang `OVERDUE` mà hạn mới còn ở tương lai → quay về trạng thái trước khi quá hạn (`overdueRevertTarget`), `escalation_level = 0`.

### 7.1 Chỉ số hiệu quả vận hành (FR-ADM-07, D36)

Nguồn: `apps/api/src/domain/kpi.ts` (hàm thuần) – `GET /stats/operations` chỉ nạp sự cố tạo trong kỳ và kỳ liền trước cùng `incident_status_events`, rồi gắn tên KTV, tên thiết bị.

| Chỉ số | Cách tính |
| --- | --- |
| Thời gian theo giai đoạn | Cộng thời gian sự cố nằm ở từng trạng thái: `NEW` = chờ điều phối, `ASSIGNED` = chờ KTV nhận, `ACCEPTED` = di chuyển (tới lúc quét QR có mặt), `IN_PROGRESS` = sửa, `ON_HOLD` = tạm hoãn, `AWAITING_CONFIRMATION` = chờ người báo xác nhận. `OVERDUE` là lớp phủ: thời gian tính cho trạng thái ngay trước đó. Đi nhiều vòng (trả việc, trả lại) vẫn cộng dồn đúng. Báo trung vị, p90 (nội suy tuyến tính như `PERCENTILE.INC`), trung bình và tỷ trọng trên tổng thời gian trung bình |
| Chỗ nghẽn | Giai đoạn có thời gian trung bình lớn nhất, không tính chờ người báo xác nhận |
| Thời gian xử lý / chờ phân công | Từ lúc báo tới `RESOLVED` (giờ) / tới lần `ASSIGNED` đầu tiên (phút) |
| Đạt SLA | Sự cố đã đóng chưa từng chuyển sang `OVERDUE` – tự đúng với `ON_HOLD` và chế độ giờ làm việc vì SLA engine đã xét khi đặt `OVERDUE` |
| Sửa đạt ngay lần đầu | Không có chuyển `AWAITING_CONFIRMATION → IN_PROGRESS` |
| Trả việc | Có chuyển `→ NEW` sau sự kiện tạo |
| Độ lệch tải (CV) | Độ lệch chuẩn tổng thể / trung bình số sự cố mỗi KTV được giao trong kỳ (cùng thước đo `loadCv` của RQ3) |
| Thời gian giữa hai lần hỏng | Khoảng cách trung bình giữa các lần báo cùng thiết bị (≥ 2 lần), ước lượng vì không có giờ chạy máy |
| Tái phát | Lần sửa thiết bị đã đóng bị báo hỏng lại trong 30 ngày (kỳ trước xét cả sự cố của kỳ hiện tại) |

Dữ liệu demo: `pnpm db:seed` nạp thêm 109 sự cố đã đóng trong 120 ngày (`db/seed-history.ts`, tất định, đủ vòng đời, không ghi outbox); test gọi `seed()` không có phần này.

## 8. Dữ liệu

Nguồn chuẩn: `apps/api/src/db/schema.ts`. Migration ở `apps/api/drizzle/`:

| Migration | Nội dung |
| --- | --- |
| 0000_init | Các bảng ban đầu |
| 0001_ai_hint_duplicates | Thêm `ai_hint`, `duplicates` |
| 0002_sla_engine | Thêm cột cho SLA engine |
| 0003_alerts | Thêm `alerts`, `alert_acks` |
| 0004_classification_review | `ai_source` thêm `MANUAL`; thêm `classification_reviewed_at`, `classification_reviewed_by` |
| 0005_work_reports | Bảng `work_reports`, enum `work_outcome`; `incident_status_events.meta` |
| 0006_incident_followers | `incidents.follower_ids` (người báo trùng đã gộp) |
| 0007_alert_audience | `alerts.audience_ids`, `alerts.target` (người nhận theo đối tượng) |
| 0008_app_settings | bảng `app_settings(key, value jsonb)` – chế độ giờ làm việc của SLA |
| 0009_bookings_maintenance | Bảng `bookings`, `maintenance_plans`, `maintenance_tasks` |
| 0010_events_attendance_lostfound | Bảng `events`, `event_registrations`, `attendance_sessions`, `attendance_records`, `lost_found_items` |
| 0011_uploads_and_push | Cột `photo_urls` (`incidents`, `work_reports`) và bảng `push_subscriptions` |
| 0012_device_loans | Bảng `device_loans` (mượn thiết bị giảng dạy) |
| 0013_attendance_gps | Cột tọa độ GPS neo (`anchor_lat`, `anchor_lng`, `radius_m`) cho phiên điểm danh |
| 0014_hidden_chats | Bảng `hidden_chats(user_id, incident_id, hidden_at)` – ẩn/xóa cuộc trò chuyện theo từng user |
| 0015_lost_found_photos | Cột `photo_urls` (`jsonb`) trên `lost_found_items` để lưu ảnh đồ thất lạc/nhặt được |

**Phòng cố định (D20):** bảng `rooms` nạp từ `apps/api/src/db/rooms.data.ts` (135 phòng/khu chức năng theo sơ đồ mặt bằng thật, kể cả `WC <tầng>.<thứ tự>`). Danh sách này phải khớp `ROOM_CELLS` trong `apps/web/src/lib/floorplan.ts` (mã, slug, tầng, khối, dãy) – test `rooms-data.test.ts` kiểm tra. Không có API thêm/sửa/xoá phòng. Thiết bị do Phòng Quản trị quản lý qua API.

### 8.1 ERD

```mermaid
erDiagram
  users ||--o| staff : "là KTV"
  users ||--o{ incidents : "báo (reporter_id)"
  users ||--o{ incidents : "được giao (assignee_id)"
  rooms ||--o{ equipment : "có"
  rooms ||--o{ incidents : "xảy ra tại"
  equipment |o--o{ incidents : "gắn với"
  categories ||--o{ incidents : "phân loại"
  sla_policies ||--o{ incidents : "thời hạn theo priority"
  incidents ||--o{ incident_status_events : "lịch sử"
  incidents ||--o{ work_reports : "kết quả xử lý"
  users ||--o{ work_reports : "KTV báo"
  incidents ||--o{ messages : "luồng chat"
  users |o--o{ messages : "gửi"
  users ||--o{ hidden_chats : "ẩn hội thoại"
  incidents ||--o{ hidden_chats : "bị ẩn bởi"
  incidents |o--o{ alerts : "nguồn"
  users ||--o{ alerts : "tạo / xác nhận"
  alerts ||--o{ alert_acks : "phản hồi"
  users ||--o{ alert_acks : "của"
  incidents ||--o{ outbox_events : "aggregate_id"
  alerts ||--o{ outbox_events : "aggregate_id"

  users {
    text id PK
    text email UK
    text password_hash
    text name
    role role
    text unit
    bool active
  }
  staff {
    text user_id PK,FK
    text team
    jsonb skills
    int capacity
    int floor
    float speed
    bool on_shift
  }
  rooms {
    text code PK
    text slug UK
    int floor
    text block
    text side
    text kind
    int capacity
  }
  equipment {
    text code PK
    text name
    text room_code FK
    equipment_status status
  }
  categories {
    category_code code PK
    text name
    text team
    priority default_priority
    text_arr keywords
  }
  sla_policies {
    priority priority PK
    int minutes
  }
  incidents {
    text id PK
    serial seq UK
    text title
    text description
    text room_code FK
    text equipment_code FK
    text reporter_id FK
    text assignee_id FK
    category_code category
    priority priority
    incident_status status
    ai_source ai_source
    float ai_confidence
    text ai_note
    text ai_hint
    timestamptz classification_reviewed_at
    text classification_reviewed_by
    int duplicates
    text_array follower_ids
    int photos
    timestamptz sla_deadline
    timestamptz sla_paused_at
    timestamptz sla_warned_at
    int escalation_level
    int rating
    timestamptz resolved_at
    int version
  }
  incident_status_events {
    bigserial id PK
    text incident_id FK
    incident_status from
    incident_status to
    text actor_id
    text actor_label
    text note
    jsonb meta
    timestamptz at
  }
  work_reports {
    bigserial id PK
    text incident_id FK
    text technician_id FK
    work_outcome outcome
    text note
    jsonb materials
    int photos
    int work_min
    timestamptz created_at
  }
  messages {
    bigserial id PK
    text incident_id FK
    message_kind kind
    text author_id FK
    text text
    timestamptz at
  }
  alerts {
    text id PK
    serial seq UK
    alert_kind kind
    alert_level level
    text area
    text title
    text body
    text incident_id FK
    bool require_ack
    int recipients
    text created_by FK
    text confirmed_by FK
    timestamptz resolved_at
  }
  alert_acks {
    text alert_id PK,FK
    text user_id PK,FK
    ack_status status
    timestamptz at
  }
  idempotency_keys {
    text key PK
    text user_id
    text scope
    text resource_id
    timestamptz created_at
  }
  outbox_events {
    bigserial id PK
    text type
    text aggregate_id
    jsonb payload
    timestamptz published_at
    int attempts
    text last_error
  }
  audit_logs {
    bigserial id PK
    text actor_id
    text actor_label
    text action
    text object_type
    text object_id
    jsonb diff
    timestamptz at
  }
  hidden_chats {
    text user_id PK,FK
    text incident_id PK,FK
    timestamptz hidden_at
  }
```

`outbox_events.aggregate_id` và `audit_logs.object_id` là liên kết logic, không có khoá ngoại, vì chúng trỏ tới nhiều loại đối tượng.

### 8.2 Kiểu liệt kê

| Enum | Giá trị |
| --- | --- |
| `role` | STUDENT, LECTURER, TECHNICIAN, MANAGER |
| `priority` | EMERGENCY, HIGH, MEDIUM, LOW |
| `incident_status` | NEW, ASSIGNED, ACCEPTED, IN_PROGRESS, ON_HOLD, AWAITING_CONFIRMATION, RESOLVED, OVERDUE |
| `category_code` | ELECTRIC, WATER, AV, HVAC, IT, SAFETY, FACILITY |
| `equipment_status` | OK, BROKEN, MAINTENANCE |
| `ai_source` | LLM, RULE_FALLBACK, MANUAL (quản lý sửa tay) |
| `work_outcome` | FIXED (đã khắc phục), ON_HOLD (tạm hoãn), RETURNED (trả việc) |
| `message_kind` | USER, SYSTEM, SUGGESTION |
| `alert_kind` | CAMPUS, FACULTY, CLASS, AREA, PERSONAL, EMERGENCY |
| `alert_level` | CRITICAL, WARNING, INFO |
| `ack_status` | SEEN, SAFE, HELP |

### 8.3 Từ điển dữ liệu (cột đáng chú ý)

| Bảng.cột | Ý nghĩa / ràng buộc |
| --- | --- |
| `incidents.id` / `seq` | `SC-` + `seq` 4 chữ số; `seq` cấp bằng `nextval` trong transaction tạo |
| `incidents.version` | Tăng mỗi lần đổi trạng thái hoặc phân công; khoá lạc quan |
| `incidents.sla_deadline` | Hạn xử lý; với sự cố đã xong thì bằng `resolved_at` (dữ liệu seed) |
| `incidents.duplicates` / `follower_ids` | Số báo cáo trùng đã gộp và người báo trùng (FR-REP-07, D24). Người theo dõi xem, nhận realtime, nhắn tin; không xác nhận/đánh giá |
| `incidents.escalation_level` | 0 chưa, 1 quá hạn → trưởng tổ, 2 quá 2 giờ → Phòng Quản trị; quản lý có thể chuyển sớm (FR-SLA-08) |
| `incidents.ai_*` | Kết quả phân loại; `ai_note` rỗng nghĩa là giao diện không hiện hộp AI. `ai_source = MANUAL` khi quản lý sửa tay (`ai_confidence = 1`) |
| `incidents.classification_reviewed_*` | Quản lý đã chấp nhận hoặc sửa phân loại (thời điểm, tên người duyệt); khác rỗng thì job AI không ghi đè |
| `incident_status_events.actor_label` | Tên hiển thị, kể cả tác nhân hệ thống ("SLA engine", "Hệ thống điều phối") |
| `incident_status_events.meta` | `{ presence: { via: "room" \| "equipment", code } }` khi KTV quét QR có mặt |
| `work_reports.materials` | `[{ name, qty }]`, tối đa 20 dòng; `photos` là số ảnh (D10: chưa lưu tệp ảnh); `work_min` 0–1440 |
| `idempotency_keys.scope` | `incident.create` / `alert.create` / `equipment.create`; khoá dùng lại cho scope hoặc người khác → 409 |
| `rooms.slug` | Nằm trong QR phòng đã in (`/r/<slug>`) – không đổi. Quy tắc: `roomSlug()` ở `lib/floorplan.ts` |
| `equipment.code` | `TB-<SLUG PHÒNG IN HOA>-<số thứ tự>` (ví dụ `TB-P302-05`, `TB-WC-3-1-01`), server sinh khi thêm, có khoá dòng phòng. Không đổi khi chuyển phòng – QR thiết bị (`/e/<mã>`) vẫn dùng được |
| `outbox_events.payload.broadcast` | `true` → phát cho mọi vai trò (thông báo, cảnh báo) |
| `alert_acks` | Khoá (alert_id, user_id); `SEEN` không ghi đè `SAFE` / `HELP` |
| `hidden_chats` | Khoá (`user_id`, `incident_id`), `hidden_at`; lưu trạng thái ẩn/xoá cuộc trò chuyện theo từng tài khoản (FR-CHAT-04), không ảnh hưởng sự cố hay nhật ký của người khác |
| `audit_logs.diff` | JSON; cặp `[cũ, mới]` cho trường thay đổi |

**Chỉ mục:** `incidents(assignee_id)`, `work_reports(incident_id, created_at)`, `incidents(sla_deadline)`, `messages(incident_id, at)`, `outbox(published_at, id)`, `audit(object_type, object_id)`, `audit(at)`, `alerts(created_at)`.

## 9. Thiết kế API và realtime

### 9.1 Quy ước

- REST JSON. Lỗi theo NestJS: `{ statusCode, message }`.
- 400: dữ liệu sai · 401: chưa đăng nhập · 403: sai quyền · 404: không có hoặc không được xem · 409: xung đột trạng thái/phiên bản/khoá · 422: tham chiếu không hợp lệ hoặc thiếu điều kiện nghiệp vụ (QR có mặt, báo cáo). Lỗi nghiệp vụ có thêm `code` để giao diện hiện đúng thông báo.
- Validate bằng zod qua `@Body({ schema })`, `@Query({ schema })`, `@Param(name, { schema })`.
- Tạo tài nguyên cần `Idempotency-Key` (8–64 ký tự `[A-Za-z0-9_-]`, nên dùng UUID). `201` tạo mới · `200 + duplicate: true` khi gửi lại.

### 9.2 Danh sách endpoint

| Phương thức | Đường dẫn | Quyền | Yêu cầu |
| --- | --- | --- | --- |
| POST | `/auth/login` | công khai | FR-AUTH-01 |
| POST | `/auth/register/otp` `{email}` | công khai | FR-AUTH-08 – gửi OTP 6 số tới `ten_mssv@dau.edu.vn` (TTL 5 phút, chờ gửi lại 60 giây, 409 `EMAIL_TAKEN` khi trùng) |
| POST | `/auth/register` `{name, email, unit, password, otp}` | công khai + Idempotency-Key | FR-AUTH-08 – xác minh OTP `ten_mssv@dau.edu.vn`, cố định vai trò `STUDENT`, 409 `EMAIL_TAKEN` khi trùng |
| GET | `/auth/me` | đăng nhập | FR-AUTH-04 |
| GET | `/rooms`, `/rooms/:slug` | công khai | FR-ROOM-02 |
| GET | `/rooms/status` – mỗi phòng có sự cố mở: `{roomCode, open, priority}` (mức cao nhất), không có người báo/tiêu đề | công khai | FR-ROOM-03 |
| GET | `/equipment?roomCode=` | QL | FR-ROOM-04 – kèm `failures90d`, `openIncidents`, `lastIncidentAt`, `replaceSuggested` tính từ `incidents` |
| GET | `/equipment/:code` | công khai | FR-ROOM-01 – trang báo sự cố mở từ QR thiết bị; màn KTV và chi tiết sự cố lấy tên thiết bị, số lần hỏng 90 ngày (D47) |
| GET | `/categories/public` – `{code, name, team, defaultPriority, keywords}[]`, không có số liệu sự cố | công khai | FR-ADM-05 – kho danh mục dùng chung của web (`lib/categories.ts`), quản lý sửa thì mọi màn đổi theo (D47) |
| POST | `/equipment` `{roomCode, name, status?}` | QL + Idempotency-Key | FR-ROOM-04 |
| PATCH | `/equipment/:code` `{name?, roomCode?, status?, expected{name,status,roomCode}, acknowledgeOpenIncidents?}` | QL | FR-ROOM-04 – 409 `EQUIPMENT_CHANGED` / `OPEN_INCIDENTS` / `MOVE_BLOCKED` |
| POST | `/incidents` | đăng nhập + Idempotency-Key | FR-REP-01..07 – `201` tạo mới · `200 + merged: true` gộp vào sự cố trùng đang mở · `200 + duplicate: true` gửi lại cùng khoá |
| GET | `/incidents?status=A,B` | theo vai trò | FR-ADM-02 – kèm `reporterName`, `assigneeName` |
| GET | `/incidents?detail=true` | theo vai trò | Như trên, mỗi sự cố kèm `history`, `messages`, `reports` đúng dạng `GET /incidents/:id`; 4 truy vấn cho cả danh sách. Web tải danh sách lúc đăng nhập bằng một yêu cầu này (trước đây 1 + N lần `GET /incidents/:id`); API cũ không trả `history` thì web quay về cách cũ |
| GET | `/incidents/:id` | người liên quan, QL | FR-CHAT-01 – kèm `history[].meta`, `reports[]`, `reporterName`, `assigneeName` |
| PATCH | `/incidents/:id/status` `{to, note?, version?, presence?: {qr}, report?: {materials, photos, workMin}}` | theo máy trạng thái | FR-LIFE-01..05, 07, 08 – 422 `PRESENCE_REQUIRED` / `QR_INVALID` / `WRONG_ROOM` / `REPORT_INCOMPLETE` |
| GET | `/incidents/:id/candidates` | QL | FR-DIS-01 |
| POST | `/incidents/:id/assign` `{staffId}` | QL | FR-DIS-02 |
| POST | `/incidents/:id/messages` `{text}` | người liên quan, QL | FR-CHAT-01 |
| GET | `/incidents/hidden-chats` | đăng nhập | FR-CHAT-04 – danh sách `incidentId` người dùng hiện tại đã ẩn khỏi màn Tin nhắn |
| PUT | `/incidents/:id/hide-chat` | người liên quan, QL | FR-CHAT-04 – ẩn/xoá cuộc trò chuyện theo tài khoản hiện tại (bảng `hidden_chats`; người không liên quan → `404`) |
| DELETE | `/incidents/:id/hide-chat` | đăng nhập | FR-CHAT-04 – bỏ ẩn cuộc trò chuyện cho tài khoản hiện tại |
| POST | `/incidents/:id/rating` `{stars}` | người báo | FR-LIFE-06 |
| POST | `/incidents/:id/escalate` `{reason, expectedLevel}` | QL | FR-SLA-08 – 409 `ESCALATION_CHANGED` / `MAX_ESCALATION` |
| POST | `/incidents/:id/classification/confirm` `{expected}` | QL | FR-AI-04 |
| PATCH | `/incidents/:id/classification` `{category, priority, expected, acknowledgePastDeadline?}` | QL | FR-AI-04 |
| POST | `/alerts` `{kind, target: {zone? \| unit? \| userId?}, …}` | QL + Idempotency-Key | FR-ALERT-01, 02, 06 |
| GET | `/alerts/audience?kind=&zone=&unit=&userId=` | QL | FR-ALERT-06 – xem trước số người nhận |
| GET | `/alerts` | đăng nhập | FR-ALERT-03 – chỉ thông báo gửi tới mình (QL thấy tất cả) |
| POST | `/alerts/:id/ack` `{status}` | đăng nhập | FR-ALERT-04 |
| GET | `/alerts/:id/stats` | QL | FR-ALERT-05 |
| POST | `/alerts/:id/resolve` | QL | FR-ALERT-05 |
| GET | `/stats?range=7d\|30d\|semester` | QL | FR-ADM-01 |
| GET | `/stats/operations?range=7d\|30d\|semester` | QL | FR-ADM-07 – chỉ số hiệu quả vận hành, xem §7.1 |
| GET | `/audit-logs?q=&limit=` | QL | FR-ADM-03 |
| GET | `/audit-logs/events?aggregateId=` | QL | FR-ADM-04 |
| GET/PUT | `/sla-policies` | QL | FR-SLA-06 |
| GET/PUT | `/sla-settings` `{businessHours}` | QL | FR-SLA-07 |
| GET | `/categories` | QL | FR-ADM-05 |
| PATCH | `/categories/:code` `{team?, defaultPriority?, keywords?}` – mã cố định, từ khoá chuẩn hoá chữ thường, bỏ trùng | QL | FR-ADM-05 |
| GET | `/users` | QL | FR-AUTH-05 |
| POST | `/users` `{name, email, role, unit, technician?: {skill, floor}}` + `Idempotency-Key` → `{user, tempPassword}` (mật khẩu tạm chỉ trả một lần) · 409 `EMAIL_TAKEN` | QL | FR-AUTH-06 |
| PATCH | `/users/:id` `{active}` – khoá có hiệu lực ngay · 409 `SELF_LOCK`, `OPEN_TASKS` | QL | FR-AUTH-06 |
| GET | `/ai/insights` | QL | FR-AI-05 |
| POST | `/uploads` `{dataUrl}` | đăng nhập | FR-REP-08 – tải ảnh PNG/JPEG/WebP ≤ 5 MB lên Supabase Storage (`incident-photos`) hoặc ổ đĩa cục bộ khi dev/test |
| GET | `/uploads/:name` | công khai | FR-REP-08 – trả tệp ảnh cục bộ (`nosniff`) hoặc `302` redirect sang URL công khai Supabase Storage |
| GET | `/health` | công khai | NFR-05 |

### 9.3 Socket.IO

- **Kết nối:** `io(API_URL, { auth: { token } })`. Token hợp lệ → vào phòng `user:<id>` và `role:<role>`, server phát `ready`; sai → `auth_error` rồi ngắt.
- **Sự kiện:** server phát `event` với `{ id, type, incidentId, payload, createdAt }`, trong đó `id` là id outbox, tăng dần.
- **Bù sự kiện:** client gửi `emitWithAck("sync", { afterId })`, nhận các sự kiện đã phát có `id > afterId` mà người đó được xem (tối đa 500). Web lưu `lastEventId` theo tài khoản trong localStorage.
- **Người nhận** (`audienceOf`): `role:MANAGER` luôn nhận; cộng thêm `role:` trong `audienceRoles` (vd. `TECHNICIAN` cho bảo trì định kỳ, `LECTURER` cho mượn thiết bị), `user:` của `reporterId`, `assigneeId`, `previousAssigneeId` trong payload, `audienceIds` (thông báo theo đối tượng; người đặt phòng; GV & SV điểm danh; người được thăng hạng sự kiện) và `follower_ids` của sự cố (relay đọc theo lô lúc phát; `sync` cũng xét). `broadcast: true` → mọi vai trò.

| Sự kiện | Phát khi | Payload chính |
| --- | --- | --- |
| `incident.created` | tạo sự cố | reporterId, roomCode, floor, category, priority, slaDeadline |
| `incident.assigned` | phân công | reporterId, assigneeId, previousAssigneeId, score, version |
| `incident.status_changed` | đổi trạng thái (kể cả OVERDUE, trả việc) | from, to, reporterId, assigneeId (khi trả việc: người vừa trả), version, escalationLevel?, outcome? (FIXED / ON_HOLD / RETURNED) |
| `incident.sla_warning` | mốc 75% | assigneeId, slaDeadline |
| `incident.escalated` | SLA bậc 2, hoặc QL chuyển cấp thủ công | reporterId, assigneeId, escalationLevel, version; thủ công thêm manual, by, reason |
| `incident.classified` | job AI áp kết quả LLM | category, priority, previous, aiSource, confidence, slaDeadline, version |
| `incident.classification_confirmed` | QL chấp nhận phân loại | category, priority, aiSource, reviewedBy |
| `incident.reclassified` | QL sửa phân loại | category, priority, previous, slaDeadline, version, reassignSuggested |
| `incident.duplicate_merged` | báo cáo trùng được gộp (FR-REP-07) | reporterId, assigneeId, followerId, duplicates, photos |
| `incident.rated` | chấm sao | rating, reporterId, assigneeId |
| `chat.message_sent` | tin nhắn | messageId, authorId, authorName, text, reporterId, assigneeId |
| `alert.sent` / `alert.emergency` | phát thông báo (`alert.emergency` khi loại `EMERGENCY` hoặc mức `CRITICAL`, D43) | broadcast (mọi người) hoặc audienceIds (theo đối tượng), kind, level, area, title, body, requireAck – `PushService` đẩy Web Push cho cùng người nhận (khẩn mở `/emergency`) |
| `alert.ack` | người nhận phản hồi | status, userId (chỉ QL) |
| `alert.resolved` | kết thúc cảnh báo | broadcast hoặc audienceIds như lúc phát, kind |
| `sla.policy_updated` | sửa SLA | diff (chỉ QL) |
| `user.created`, `user.updated` | thêm / khoá tài khoản | userId, active (chỉ QL; khoá → relay ngắt socket của người đó) |
| `category.updated` | sửa danh mục | code, diff (chỉ QL) |
| `equipment.created` | thêm thiết bị | equipmentCode, roomCode, name, status (chỉ QL) |
| `equipment.updated` | sửa / chuyển phòng / đổi trạng thái | equipmentCode, roomCode, status, changes (chỉ QL) |
| `booking.created` / `booking.approved` / `booking.rejected` / `booking.cancelled` | tạo / duyệt / từ chối / huỷ đặt phòng | bookingId, userId (người đặt), audienceIds = [userId], status, reason? (QL + người đặt) |
| `event.created` / `event.registered` / `event.unregistered` | tạo / đăng ký / huỷ đăng ký sự kiện | eventId, slug, broadcast = true (mọi vai trò) |
| `event.waitlist_promoted` / `event.checked_in` | thăng hạng từ danh sách chờ / check-in vé | eventId, slug, userId, audienceIds = [userId] (QL + người liên quan) |
| `attendance.session_updated` | tạo phiên / đổi GPS / kết thúc phiên điểm danh | sessionId, action, broadcast = true (mọi vai trò) |
| `attendance.checked_in` | SV điểm danh QR hoặc GV điểm danh tay | sessionId, studentId, audienceIds = [lecturerId, studentId] (QL + GV + SV) |
| `lost_found.created` / `lost_found.resolved` | đăng tin / xác nhận đã trả đồ thất lạc | itemId, broadcast = true (mọi vai trò) |
| `maintenance.scheduled` / `maintenance.updated` | tạo kế hoạch / lịch / cập nhật tiến độ bảo trì | taskId hoặc planId, status?, audienceRoles = ["TECHNICIAN"] (QL + KTV) |
| `campus.loan_created` | tạo phiếu mượn thiết bị giảng dạy | loanId, audienceRoles = ["LECTURER"] (QL + GV) |

## 10. Thiết kế phía web

### 10.1 Cấu trúc

```
apps/web/src/
  app/                 route App Router; page.tsx là server component mỏng, logic ở *-view.tsx ("use client")
  components/          ui/ · mobile/shell.tsx (MobileShell, TabBar, TechNav) · admin/ (AdminShell, AdminTopBar, Table)
  lib/
    store.ts           Zustand – bộ nhớ đệm duy nhất; mỗi action ứng với một API/domain event
    api.ts             fetch + phiên JWT + chuyển bản ghi API → kiểu giao diện (giờ VN, SLA còn lại)
    remote.ts          thao tác REST ở chế độ API + tải lại sự cố bị ảnh hưởng + thông báo từ sự kiện
    realtime.ts        Socket.IO: kết nối, lastEventId, sync
    query-bridge.ts    Cầu nối Socket.IO → QueryClient.invalidateQueries cho 6 phân hệ mở rộng & màn quản trị
    offline-queue.ts   IndexedDB (queue · sent · meta) + Background Sync
    mock-data.ts       dữ liệu chế độ demo  ·  future-data.ts: màn ngoài phạm vi
    types.ts · labels.ts · dispatch.ts · ai.ts · floorplan.ts
public/sw.js           Service Worker viết tay (VERSION v7)
```

### 10.2 Hai chế độ (D14)

```mermaid
flowchart TB
  A["Action trong store<br/>(submitReport, transition, assign…)"] --> B{"apiMode?<br/>NEXT_PUBLIC_API_URL"}
  B -- không --> C["Cập nhật dữ liệu giả lập<br/>trong store"]
  B -- có --> D["remote.ts gọi REST"]
  D --> E["refresh(id): GET /incidents/:id"]
  E --> F["toIncident() → store"]
  G["Socket.IO event"] --> H["applyEvents: thông báo<br/>+ refresh các sự cố liên quan"]
  H --> F
  F --> I["Màn hình đọc store<br/>(không đổi giữa hai chế độ)"]
  C --> I
```

### 10.3 Bảng route

| Nhóm | Route | Vai trò | Dữ liệu (chế độ API) |
| --- | --- | --- | --- |
| Chung | `/` (đăng nhập), `/register` (đăng ký bằng `ten_mssv@dau.edu.vn`), `/offline`, `/install` (hướng dẫn cài PWA theo iOS/Android + bật thông báo, mở được khi chưa đăng nhập) | mọi người | `POST /auth/login` · `POST /auth/register` · IndexedDB · `POST /push/subscribe` |
| SV/GV | `/home`, `/scan`, `/rooms/[slug]`, `/report/[target]` | SV, GV | `/rooms/:slug`, `/equipment/:code`, `POST /incidents` |
| QR | `/r/[slug]` → `/rooms/[slug]`, `/e/[code]` → `/report/[code]` | công khai | chuyển hướng; nội dung QR `NEXT_PUBLIC_QR_BASE_URL` + đường dẫn (`lib/qr.ts`) |
| SV/GV | `/incidents`, `/incidents/[id]`, `/messages` (luồng chat theo sự cố liên quan, tin chưa đọc lưu theo thiết bị – D26), `/notifications`, `/emergency`, `/profile`, `/map` (tô màu theo `/rooms/status`, tải lại khi có sự kiện và mỗi 30 giây; ô WC mang mã `WC <tầng>.<thứ tự>`) | SV, GV (KTV dùng chung một số màn) | `/incidents`, `/alerts`, Socket.IO |
| KTV | `/tech`, `/tech/[id]` (quét QR có mặt: `check-in.tsx` + `components/qr-scanner.tsx`), `/tech/[id]/complete` (báo kết quả / tạm hoãn / trả việc, luật ở `lib/work.ts`) | KTV | `/incidents`, `PATCH /status` kèm `presence` / `report` |
| Admin | `/admin` (dashboard), `/admin/operations` (hiệu quả vận hành), `/admin/incidents`, `/admin/dispatch`, `/admin/alerts`, `/admin/sla`, `/admin/users`, `/admin/audit` | QL | `/stats`, `/stats/operations`, `/incidents`, `/candidates`, `/alerts`, `/sla-policies`, `/users`, `/audit-logs` |
| Admin | `/admin/facilities`, `/admin/facilities/print` | QL | `/equipment` (phòng lấy từ sơ đồ cố định) |
| Ngoài phạm vi | `/attendance`, `/attendance/session`, `/events`, `/events/[slug]`, `/booking`, `/assistant`, `/lost-found`, `/admin/maintenance`, `/admin/bookings`, `/admin/events` | — | trình diễn (D07) |

### 10.4 Offline và Service Worker

- Precache khi cài: các trang `/`, `/home`, `/scan`, `/offline`, `/incidents`, `/notifications`, `/map`, `/emergency` và mọi `_next/static` chúng tham chiếu.
- `_next/static` dùng cache-first ở bản build (tên file có hash). Bản dev đăng ký `/sw.js?dev=1` và dùng network-first cho `/_next/` vì `next dev` giữ nguyên tên file khi sửa mã (D45). Điều hướng dùng network-first; lỗi mạng thì lấy cache, không có cache thì trả `/offline`.
- Background Sync tag `report-queue`: đọc `queue`, gửi `POST /incidents` (API thật nếu `meta.config` có `apiUrl` + `token`, ngược lại dùng endpoint giả lập `/api/incidents`), chuyển sang `sent`, báo trang bằng `postMessage` `QUEUE_SYNCED` `{ results, failed }`.
- Chính sách mã lỗi khi gửi lại (D33, dùng chung cho Service Worker và vòng gửi của trang):

  | Mã | Xử lý |
  | --- | --- |
  | 2xx | Đã gửi, chuyển sang `sent` |
  | Lỗi mạng, 401, 408, 429, 5xx | Giữ, dừng vòng gửi, thử lại lần sau (cùng `Idempotency-Key` nên không trùng) |
  | 4xx còn lại | Ghi `failed` = thông báo của server, bỏ qua, gửi tiếp bản sau; màn Hàng đợi hiện lý do và nút "Xoá khỏi hàng đợi" |
- `pwa.tsx` chỉ đăng ký Service Worker ở bản production; Web Push (`lib/push.ts`) đăng ký ở mọi bản – bản dev dùng `/sw.js?dev=1`.

### 10.5 Responsive (D17)

- Khung mobile rộng `--app-w`: 430 px trên điện thoại, 640 px từ 768 px.
- Admin từ 1024 px trở lên dùng menu trái 260 px; nhỏ hơn dùng `AdminTopBar` với menu ngăn kéo.
- Màn SV/GV từ 1024 px trở lên là bản web (D31): `components/web/web-nav.tsx` (`WebSideNav`, `WebTopBar`) bật qua `MobileShell web={…}`; cùng route, cùng store, chỉ khác bố cục.
- Kiểm tra bằng `scripts/check-responsive.mjs`.

## 11. Độ tin cậy

| Rủi ro | Cơ chế | Ở đâu | Kiểm chứng |
| --- | --- | --- | --- |
| Gửi lặp khi mạng chập chờn | Idempotency-Key + unique + cùng transaction | `incidents.service.ts#create`, `alerts.module.ts` | e2e 20 song song |
| Mất báo cáo khi offline | IndexedDB queue + Background Sync + gửi lại khi trang mở | `offline-queue.ts`, `sw.js` | `scripts/e2e-realtime.mjs`, `bench/rq1` (100 báo cáo, cắt phản hồi) |
| Ghi DB xong nhưng không phát sự kiện (hoặc ngược lại) | Transactional outbox | `emit(tx, …)` + `OutboxRelay` | e2e "lỗi giữa chừng không để lại gì", `bench/rq1` (kết thúc API sau commit) |
| Hai relay phát trùng | `FOR UPDATE SKIP LOCKED`, đánh dấu `published_at` trong cùng transaction | `realtime.module.ts` | rà soát thiết kế |
| Client mất kết nối realtime | `sync` theo `lastEventId` | gateway + `lib/realtime.ts` | e2e |
| Hai người sửa cùng lúc | `version` + `SELECT … FOR UPDATE` | `transition`, `assign` | e2e 409 |
| Job SLA mất / API tắt đúng giờ | Vòng quét đối soát + bước idempotent | `sla.module.ts` | e2e sweep |
| Relay lỗi khi phát | `attempts`, `last_error`, thử lại vòng sau | `outbox_events` | — |

## 12. Bảo mật

- **Xác thực:** bcrypt, so với `DUMMY_HASH` khi không có email để thời gian phản hồi như nhau. JWT HS256 ký bằng `JWT_SECRET`, hết hạn `JWT_EXPIRES_IN` (mặc định 8h). `NODE_ENV=production` mà `JWT_SECRET` thiếu, còn giá trị mẫu hoặc < 32 ký tự thì API dừng khi khởi động (`jwtSecret()`). Server ngắt socket của tài khoản bị khoá → web đăng xuất ngay.
- **Phân quyền:** guard toàn cục, `@Public`, `@Roles`, kiểm tra quan hệ người báo / người được giao. Không lộ sự tồn tại sự cố của người khác (trả 404). Guard và Socket.IO đọc lại `users.active`/`role` theo khoá chính mỗi yêu cầu: khoá tài khoản có hiệu lực ngay, không chờ JWT hết hạn (FR-AUTH-06, D29).
- **Đầu vào:** zod cho body, query, params; giới hạn độ dài chuỗi; mã định dạng bằng regex (`SC-\d{4,}`, `ALERT-\d{4,}`).
- **CORS và Socket.IO:** chỉ nhận `WEB_ORIGIN`.
- **Dữ liệu:** không trả `password_hash`; repo public nên không có dữ liệu cá nhân thật trong seed.
- **Giới hạn tần suất (NFR-11, `auth/rate-limit.ts`, D28):** cửa sổ cố định, đếm trong Redis (có `REDIS_URL`) hoặc bộ nhớ.
  - `POST /auth/login`: sai liên tiếp theo (IP, email) – mặc định 5 lần / 15 phút; đăng nhập đúng xoá bộ đếm. Sau Nginx đặt `TRUST_PROXY` để lấy IP thật.
  - `POST /auth/register/otp`: gửi mã OTP theo IP – mặc định 5 lần / 15 phút (`RATE_REGISTER_OTP_MAX`) kèm thời gian chờ gửi lại 60 giây/email.
  - `POST /auth/register`: tạo tài khoản mới theo IP – mặc định 5 lần / 15 phút (`RATE_REGISTER_MAX`); gửi lại cùng `Idempotency-Key` không tính.
  - `POST /incidents`: báo cáo mới theo tài khoản – mặc định 10 / 10 phút; gửi lại cùng `Idempotency-Key` không tính.
  - Vượt → 429 `{code: "RATE_LIMITED", retryAfter}` + header `Retry-After`. Hàng đợi offline gặp 429 thì giữ báo cáo, gửi lại sau. Kho đếm lỗi không chặn người dùng. `RATE_LIMIT=off` khi chạy benchmark.
- **Chưa có:** refresh token, khoá tài khoản vĩnh viễn (quản trị khoá tay ở FR-AUTH-06).

## 13. Triển khai

Hiện tại (dev): `docker compose up -d` (chỉ chạy Redis 7; CSDL và ảnh dùng Supabase), `pnpm dev:api`, `pnpm dev:web`. CI ở `.github/workflows/ci.yml`:
- Job API: Postgres + Redis service, typecheck, test, build.
- Job web: typegen, tsc, eslint, build.

Production (chi tiết ở `docs/deploy.md`):

```mermaid
flowchart LR
  U["Người dùng<br/>HTTPS"] --> V["Vercel<br/>web Next.js"]
  U --> N["Nginx trên VPS<br/>TLS · /socket.io upgrade"]
  N -- "/api, /socket.io" --> A["api (Docker)<br/>127.0.0.1:4100 → :4000"]
  A --> R[("Redis 7<br/>Docker trên VPS")]
  A -- "TLS :5432 · session pooler" --> P[("Supabase<br/>PostgreSQL 17 · Singapore")]
```

- CSDL production: Supabase PostgreSQL 17, kết nối qua Supavisor **chế độ session** (cổng 5432, IPv4, `sslmode=require`), `DB_POOL_MAX=5`. Không dùng kết nối trực tiếp vì host direct chỉ có IPv6 mà mạng Docker trên VPS chỉ có IPv4. Chế độ session giữ giao dịch, `FOR UPDATE SKIP LOCKED`, `LISTEN/NOTIFY`; **không** dùng cổng 6543 (transaction mode).
- Độ trễ API → Supabase đo từ container: khoảng 10 ms mỗi truy vấn – tính vào khi đo RQ1/RQ2 trên production.
- Địa chỉ công khai: API `https://dau-api.<IP VPS>.sslip.io` (Nginx, chứng chỉ Let's Encrypt; sslip.io ánh xạ tên miền về IP, chưa có tên miền riêng), web `https://dau-smart-campus.vercel.app` build với `NEXT_PUBLIC_API_URL` trỏ tới API, API đặt `WEB_ORIGIN` là địa chỉ web này.
- Không chạy PostgreSQL trên VPS: `docker-compose.prod.yml` chỉ có `api` và `redis`. PostgreSQL Docker (`postgres:16-alpine`) chỉ dùng độc lập khi kiểm thử CI hoặc chạy benchmark.
- Lưu trữ ảnh production: Supabase Storage (`incident-photos`), upload qua REST API bằng `fetch` với `SUPABASE_SECRET_KEY` (không dùng volume `dau_uploads` trên VPS; fallback ổ đĩa cục bộ `uploads/` khi chưa cấu hình ở dev/test).
- Migration: `.github/workflows/migrate-db.yml` chạy thử 2 lần trên PostgreSQL 16 sạch + seed, rồi chạy `migrate.js` qua container `api` trên VPS và kiểm tra `/health`.

Biến môi trường production:
- API: `DATABASE_URL`, `DB_POOL_MAX`, `JWT_SECRET` mới, `JWT_EXPIRES_IN`, `WEB_ORIGIN` = domain thật, `REDIS_URL`, `SLA_SWEEP_MS`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_STORAGE_BUCKET`.
- Web: `NEXT_PUBLIC_API_URL`; `NEXT_PUBLIC_QR_BASE_URL` = địa chỉ web khi triển khai (nội dung QR in trên nhãn, không đặt thì lấy origin của web đang chạy – `useQrBase()`).

## 14. Hướng dẫn mở rộng cho agent

### Thêm một endpoint ghi dữ liệu

1. Định nghĩa schema zod (cùng file module hoặc `*.schemas.ts`).
2. Trong service, gói mọi thứ trong `this.db.transaction(async (tx) => …)`:
   - ghi dữ liệu;
   - `emit(tx, "<miền>.<hành_động>", aggregateId, payload)`, payload có `reporterId`/`assigneeId` hoặc `broadcast: true` để xác định người nhận;
   - `tx.insert(auditLogs)`.
3. Tạo tài nguyên mới thì bắt buộc `Idempotency-Key` (theo mẫu `incidents.service.ts#create`).
4. Đổi trạng thái sự cố thì **phải** qua `checkTransition`.
5. Controller dùng `@Roles(...)` nếu cần, import tương đối có đuôi `.js`.
6. Viết test e2e trong `apps/api/test/api.e2e.test.ts`. Cập nhật bảng §9.2, bảng sự kiện §9.3 và `srs.md`.

### Thêm cột hoặc bảng

Sửa `src/db/schema.ts` → `pnpm --filter api db:generate --name <tên>` → commit file SQL. Cập nhật ERD §8 và seed nếu cần.

### Nối một màn với API

1. Thêm kiểu và hàm chuyển đổi vào `lib/api.ts`.
2. Dữ liệu dùng chung nhiều màn đi qua store + `remote.ts`. Dữ liệu riêng một màn Admin dùng `useQuery({ enabled: apiMode })`.
3. Giữ nguyên chế độ demo: `apiMode ? dữLiệuThật : dữLiệuGiảLập`.
4. Không `setState` đồng bộ trong `useEffect` (lint React Compiler); suy ra giá trị từ dữ liệu query.
5. Kiểm tra cả hai chế độ build; chạy `scripts/check-responsive.mjs` và `scripts/e2e-*.mjs` liên quan.

### Khi tài liệu và code khác nhau

Code là nguồn chuẩn. Sửa tài liệu cho khớp. Nếu thấy code sai so với yêu cầu thì ghi vào `.agents/HANDOFF.md` và hỏi chủ dự án trước khi đổi hành vi.
