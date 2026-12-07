<div align="center">

<img src="apps/web/public/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width="88" />

# DAU Smart Campus

**Xây dựng Hệ thống quản lí và tối ưu vận hành trường Đại học**
Áp dụng tại Trường Đại học Kiến trúc Đà Nẵng (DAU)

Đồ án tốt nghiệp ngành Kỹ thuật phần mềm

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs) ![React](https://img.shields.io/badge/React-19-149eca?logo=react) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss) ![pnpm](https://img.shields.io/badge/pnpm-workspace-f69220?logo=pnpm)

</div>

---

## Tài liệu

| Tài liệu | Nội dung |
| --- | --- |
| [`docs/srs.md`](docs/srs.md) | Đặc tả yêu cầu: FR/NFR có mã, use case, trạng thái hiện thực, truy vết RQ1–RQ3 |
| [`docs/system-design.md`](docs/system-design.md) | Phân tích thiết kế: kiến trúc, sơ đồ tuần tự, máy trạng thái, ERD, API, sự kiện realtime, điều phối, SLA |
| [`docs/design-system.md`](docs/design-system.md) | Hệ thống thiết kế giao diện, responsive |
| [`apps/api/README.md`](apps/api/README.md) | Chạy API, endpoint, độ tin cậy |

## Giới thiệu

Ở trường đại học, hư hỏng cơ sở vật chất (máy chiếu, điện, nước, điều hoà…) thường được báo qua lời nói hoặc tin nhắn cá nhân: dễ thất lạc, không theo dõi được tiến độ, phân công theo cảm tính và thông báo không đến đúng người.

**DAU Smart Campus** số hoá toàn bộ vòng đời sự cố:

1. Sinh viên, giảng viên **quét mã QR** dán tại phòng hoặc thiết bị để báo sự cố – vị trí tự điền.
2. **AI phân loại** và đánh giá mức ưu tiên; khi API lỗi, hệ thống dùng **luật dự phòng** theo từ khoá.
3. **Thuật toán chấm điểm có trọng số** gợi ý kỹ thuật viên phù hợp; **SLA** tự chuyển cấp khi quá hạn.
4. Kỹ thuật viên nhận việc, **quét QR xác nhận có mặt**, báo kết quả kèm ảnh; người báo xác nhận và đánh giá.
5. Mọi bên trao đổi **realtime** trong luồng chat của từng sự cố; ban quản lý phát **cảnh báo khẩn theo khu vực** có xác nhận an toàn.

### Câu hỏi nghiên cứu

| # | Câu hỏi | Cách đánh giá |
| --- | --- | --- |
| RQ1 | Kiến trúc hướng sự kiện + outbox pattern có đảm bảo không mất sự kiện khi một thành phần lỗi? | `bench/rq1`: 100 báo cáo offline qua form thật, cắt phản hồi sau commit, 20 request cùng khoá, kết thúc API sau commit |
| RQ2 | Cảnh báo khẩn đến N người dùng với độ trễ bao nhiêu? | `bench/rq2`: 50/200/500 client Socket.IO × 30 cảnh báo khẩn, p50/p95/p99 đầu-cuối |
| RQ3 | Thuật toán chấm điểm cải thiện điều phối bao nhiêu so với phân công tuần tự? | Mô phỏng 30 ngày sự cố, so thời gian xử lý TB và tỷ lệ vi phạm SLA |

## Ảnh màn hình

| Trang chủ | Báo cáo sự cố | Sơ đồ 8 tầng | Kỹ thuật viên |
| --- | --- | --- | --- |
| <img src="docs/screenshots/mobile-home.png" width="200" alt="Trang chủ mobile" /> | <img src="docs/screenshots/mobile-report.png" width="200" alt="Màn báo cáo sự cố" /> | <img src="docs/screenshots/mobile-map.png" width="200" alt="Sơ đồ mặt bằng" /> | <img src="docs/screenshots/mobile-tech-task.png" width="200" alt="Chi tiết công việc kỹ thuật viên" /> |

| Tổng quan vận hành | Điều phối nhân viên |
| --- | --- |
| <img src="docs/screenshots/admin-dashboard.png" alt="Dashboard Web Admin" /> | <img src="docs/screenshots/admin-dispatch.png" alt="Điều phối bằng thuật toán chấm điểm" /> |
| <img src="docs/screenshots/admin-facilities.png" alt="Cơ sở vật chất và mã QR" /> | <img src="docs/screenshots/admin-alerts.png" alt="Phát cảnh báo khẩn" /> |

## Tính năng

| Nhóm | Tính năng | Trạng thái |
| --- | --- | --- |
| Báo sự cố | Quét QR phòng/thiết bị, ảnh, phân loại, cảnh báo báo cáo trùng | ✅ Giao diện |
| Ngoại tuyến (PWA) | Cài lên màn hình chính, mở được khi mất mạng, hàng đợi IndexedDB, Background Sync, chống gửi trùng bằng Idempotency-Key | ✅ Chạy thật |
| Theo dõi | Tiến trình 4 bước, chat theo sự cố, xác nhận và chấm sao | ✅ Giao diện |
| Kỹ thuật viên | Việc của tôi, nhận việc, xác nhận có mặt bằng QR, báo kết quả | ✅ Giao diện |
| Điều phối | Weighted Scoring, khối lượng công việc, phân công | ✅ Giao diện + thuật toán |
| Sơ đồ toà nhà | 8 tầng số hoá từ sơ đồ mặt bằng của trường, tô màu theo sự cố | ✅ Giao diện |
| Cảnh báo khẩn | Banner, hướng dẫn sơ tán, báo an toàn / cần hỗ trợ | ✅ Giao diện |
| Tin nhắn | Danh sách hội thoại theo sự cố, lớp, sự kiện | ✅ Giao diện |
| Admin | Dashboard, quản lý sự cố, cơ sở vật chất & QR, thông báo khẩn, SLA, phân quyền, nhật ký | ✅ Giao diện |
| Hiệu quả vận hành | Thời gian xử lý theo giai đoạn (trung vị, p90) và chỗ nghẽn, đạt SLA theo mức ưu tiên, sửa đạt ngay lần đầu, độ lệch tải KTV, thiết bị hỏng lặp lại – so với kỳ trước | ✅ Chạy thật (FR-ADM-07) |
| Hướng phát triển | Điểm danh QR, sự kiện, đặt phòng, trợ lý AI, đồ thất lạc; Admin: bảo trì, duyệt đặt phòng, sự kiện | ✅ Giao diện trình diễn (ngoài phạm vi đồ án) |
| Backend lõi | NestJS 12: đăng nhập JWT + RBAC, sự cố (idempotency, outbox cùng transaction, vòng đời, khoá lạc quan), điều phối, chat, Socket.IO + bù sự kiện lỡ | ✅ Chạy thật |
| Web ↔ API | Đăng nhập thật, REST, realtime Socket.IO, hàng đợi offline gửi lên API | ✅ Chạy thật |
| SLA engine | BullMQ: nhắc ở 75% thời hạn, quá hạn → OVERDUE + chuyển cấp bậc 1, quá 2 giờ → bậc 2; vòng quét đối soát; tạm hoãn dừng đồng hồ | ✅ Chạy thật, 35 bài test API |
| Quản trị ↔ API | Thông báo khu vực/toàn trường, cảnh báo khẩn có xác nhận + theo dõi an toàn/cần hỗ trợ realtime, Dashboard, Nhật ký (xuất CSV), cấu hình SLA, tài khoản | ✅ Chạy thật, 42 bài test API |
| Backend tiếp theo | AI LLM phân loại, thí nghiệm RQ1–RQ3, triển khai | 🚧 Đang làm |

## Kiến trúc

```
                ┌──────────────────────────────┐
  Mobile PWA ──▶│  apps/web  (Next.js 16)      │  một ứng dụng, giao diện theo vai trò
  Web Admin  ──▶│  SV · GV · KTV · Quản lý     │
                └──────────────┬───────────────┘
                     REST + Socket.IO
                ┌──────────────▼───────────────┐
                │  apps/api (NestJS 12)        │  Modular Monolith, domain events
                │  incidents · assignments ·   │  outbox · SLA engine · RBAC · audit
                │  facilities · notifications  │
                └───┬──────────┬──────────┬────┘
                    │          │          │
              PostgreSQL     Redis     OpenAI API
           (Supabase,      (BullMQ,  (phân loại,
            Drizzle ORM)
                             Socket.IO  luật dự phòng
                              adapter)  khi lỗi)
```

## Cấu trúc thư mục

```
dau-smart-campus/
├── apps/
│   ├── api/                      # NestJS 12 + Drizzle ORM + PostgreSQL – xem apps/api/README.md
│   │   ├── src/                  # auth · incidents · rooms · realtime (outbox relay, Socket.IO) · domain
│   │   ├── drizzle/              # migration SQL sinh từ src/db/schema.ts
│   │   └── test/                 # vitest: domain + e2e trên PostgreSQL thật
│   └── web/                      # Next.js 16 – Mobile PWA + Web Admin
│       ├── public/               # logo trường
│       └── src/
│           ├── app/              # App Router: /, /home, /scan, /report, /tech, /admin …
│           ├── components/
│           │   ├── ui/           # Button, Card, Badge, Input, Switch, Tabs…
│           │   ├── mobile/       # MobileShell, PageHeader, TabBar, TechNav, ConnectionBanner
│           │   ├── admin/        # AdminShell, Panel, Kpi
│           │   ├── floor-plan.tsx
│           │   └── incident-bits.tsx
│           └── lib/              # types, mock-data, store, ai, dispatch, floorplan, labels
├── packages/                     # shared-types, validation (sẽ tách từ apps/web/src/lib)
├── docs/
│   ├── design-system.md          # Hệ thống thiết kế
│   ├── design-tokens.json        # Token máy đọc được (W3C Design Tokens)
│   └── screenshots/
├── pnpm-workspace.yaml
└── package.json
```

## Bắt đầu

Yêu cầu: **Node.js 20+** và **pnpm 10** (`corepack enable`).

```bash
git clone https://github.com/hominhduc-dev/dau-smart-campus.git
cd dau-smart-campus
pnpm install
pnpm dev:web            # http://localhost:3000

# Backend (cần PostgreSQL – Supabase hoặc docker compose up -d)
cp apps/api/.env.example apps/api/.env   # điền DATABASE_URL
pnpm db:migrate && pnpm db:seed
pnpm dev:api            # http://localhost:4000

# Web dùng API thật (đăng nhập JWT, realtime Socket.IO)
echo "NEXT_PUBLIC_API_URL=http://localhost:4000" > apps/web/.env.local
pnpm dev:web
```

Giao diện có **hai chế độ**: không đặt `NEXT_PUBLIC_API_URL` thì chạy bằng dữ liệu giả lập (không cần backend, tiện trình diễn giao diện); đặt địa chỉ API thì đăng nhập thật, mọi thao tác gọi REST và thay đổi của người khác đẩy về qua Socket.IO.

| Lệnh | Mô tả |
| --- | --- |
| `pnpm dev:web` | Chạy giao diện ở chế độ phát triển |
| `pnpm build:web` | Build production |
| `pnpm lint` | ESLint toàn bộ workspace |
| `pnpm dev:api` | Chạy API NestJS (tự build lại khi sửa) |
| `pnpm test:api` | Kiểm thử API (cần DB `dau_campus_test`) |
| `pnpm db:migrate` / `pnpm db:seed` | Tạo bảng / nạp dữ liệu demo (mật khẩu chung `demo1234`), kèm 109 sự cố đã đóng trong 120 ngày cho màn Hiệu quả vận hành (`SEED_HISTORY=0` để bỏ phần lịch sử). Seed xoá dữ liệu cũ rồi nạp lại |

Xem giao diện mobile: mở DevTools → chế độ thiết bị 390 × 844. Web Admin xem ở màn hình rộng tại `/admin`.

### Tài khoản mẫu (database)

Các tài khoản được tạo sẵn khi chạy `pnpm db:seed` ([`apps/api/src/db/seed.ts`](apps/api/src/db/seed.ts)), **mật khẩu chung mặc định là `demo1234`** (hoặc giá trị `DEMO_PASSWORD` trong `apps/api/.env`):

| Vai trò | Họ tên | Email | Đơn vị |
| --- | --- | --- | --- |
| Sinh viên | Nguyễn Minh Anh | `minhanh_230001@dau.edu.vn` | Lớp 23KT2 · Khoa Kiến trúc |
| Giảng viên | TS. Đỗ Thanh Tùng | `tung_gv01@dau.edu.vn` | Khoa Kiến trúc |
| Kỹ thuật viên | Trần Văn B | `b_ktv01@dau.edu.vn` | KTV âm thanh – hình ảnh |
| Kỹ thuật viên | Hoàng Văn F | `f_ktv02@dau.edu.vn` | Tổ điện nước |
| Kỹ thuật viên | Lê Văn D | `d_ktv03@dau.edu.vn` | Tổ điện |
| Kỹ thuật viên | Ngô Văn C | `c_ktv04@dau.edu.vn` | Tổ điện lạnh |
| Kỹ thuật viên | Võ Văn G | `g_ktv05@dau.edu.vn` | Tổ CNTT |
| Kỹ thuật viên | Phạm Văn E | `e_ktv06@dau.edu.vn` | KTV xưởng |
| Quản trị viên | Phòng Quản trị | `quantri_ql01@dau.edu.vn` | Phòng Quản trị |

## Kịch bản demo

Ở màn đăng nhập, mục **Đăng nhập nhanh khi demo** cho phép chọn vai trò. Chế độ giả lập: mở thẳng URL `/tech…` hoặc `/admin…` tự chuyển vai trò. Chế độ API: nút này đăng nhập bằng tài khoản demo do seed tạo (mật khẩu `demo1234`); mở trang sai vai trò sẽ về màn đăng nhập.

**Realtime với API thật:** mở 3 cửa sổ ẩn danh – Sinh viên, Quản lý (`/admin/dispatch`), Kỹ thuật viên (`/tech`). Sinh viên gửi báo cáo → sự cố hiện ngay ở màn Điều phối (≈ 0,3 s, không tải lại trang) → Phân công → hiện ở danh sách việc của KTV và thành thông báo của sinh viên. Kịch bản tự động: `scripts/e2e-realtime.mjs`.

1. **Sinh viên báo sự cố:** Trang chủ → Quét QR → chọn “Máy chiếu TB-P302-01” → Gửi báo cáo → Mở trao đổi.
2. **Mất mạng (RQ1)** – có thể kiểm chứng chống gửi trùng bằng `pnpm test:api` (20 request cùng khoá → 1 sự cố): chạy bản production (`pnpm build:web && pnpm --filter web start`), mở `/home` một lần để Service Worker cài đặt. Tắt mạng thật (DevTools → Network → Offline, hoặc chế độ máy bay) → báo sự cố → tải lại trang vẫn còn trong `/offline` → bật mạng → tự gửi, nhận mã `SC-05xx`  Nút “Mô phỏng mất mạng” vẫn dùng được khi không tiện tắt mạng thật.
3. **Điều phối:** `/admin/dispatch` → chọn sự cố → xem bảng điểm → Phân công.
4. **Kỹ thuật viên:** `/tech` → #SC-0128 → Nhận việc → Quét QR xác nhận có mặt → Báo kết quả.
5. **Xác nhận:** `/incidents` → Xác nhận đã sửa xong → chấm sao.
6. **Cảnh báo khẩn:** banner đỏ ở trang chủ → `/emergency` → Tôi đã an toàn.
7. **Sơ đồ toà nhà:** `/map` – chọn tầng, phòng có sự cố tô đỏ.
8. **Hiệu quả vận hành:** `/admin/operations` → đổi 7 ngày / 30 ngày / Học kỳ → xem giai đoạn nào là chỗ nghẽn, tỷ lệ đạt SLA theo mức ưu tiên, tải từng KTV và thiết bị hỏng lặp lại. Chế độ API cần chạy `pnpm db:seed` (có lịch sử 120 ngày) để đủ số liệu.

> Chế độ giả lập: dữ liệu nằm trong bộ nhớ trình duyệt (Zustand), tải lại trang sẽ về dữ liệu gốc. Chế độ API: dữ liệu ở PostgreSQL, chạy lại `pnpm db:seed` để về kịch bản ban đầu.

## Bản đồ route

| Route | Màn hình | Vai trò |
| --- | --- | --- |
| `/` | Đăng nhập | Tất cả |
| `/home` | Trang chủ | SV / GV |
| `/scan` | Quét QR | Tất cả |
| `/rooms/[slug]` | Phòng sau khi quét QR | SV / GV |
| `/report/[target]` | Báo cáo sự cố (phòng hoặc mã thiết bị) | SV / GV |
| `/incidents`, `/incidents/[id]` | Báo cáo & yêu cầu của tôi, chat theo sự cố | SV / GV / KTV |
| `/notifications` | Thông báo theo phạm vi | SV / GV |
| `/emergency` | Cảnh báo khẩn cấp | Tất cả |
| `/offline` | Hàng đợi ngoại tuyến | Tất cả |
| `/map` | Sơ đồ mặt bằng 8 tầng | Tất cả |
| `/profile` | Cá nhân | SV / GV |
| `/messages` | Tin nhắn (tab Chat) | SV / GV |
| `/tech`, `/tech/[id]`, `/tech/[id]/complete` | Việc của tôi, chi tiết, báo kết quả | KTV |
| `/admin` | Tổng quan vận hành | Quản lý |
| `/admin/operations` | Hiệu quả vận hành (chỉ số tối ưu vận hành) | Quản lý |
| `/admin/incidents` | Quản lý sự cố | Quản lý |
| `/admin/dispatch` | Điều phối nhân viên | Quản lý |
| `/admin/facilities` | Cơ sở vật chất & QR (mã QR thật, quét được) | Quản lý |
| `/admin/alerts` | Thông báo & cảnh báo khẩn | Quản lý |
| `/admin/sla` | Cấu hình SLA & danh mục | Quản lý |
| `/admin/users` | Tài khoản & ma trận phân quyền | Quản lý |
| `/admin/audit` | Nhật ký hệ thống & domain events | Quản lý |

**Hướng phát triển** (giao diện trình diễn, không thuộc phạm vi đồ án):

| Route | Màn hình |
| --- | --- |
| `/attendance`, `/attendance/session` | Điểm danh (SV), phiên điểm danh QR xoay vòng 30 giây (GV) |
| `/events`, `/events/[slug]` | Sự kiện, chi tiết + vé check-in |
| `/booking` | Đặt phòng & tài nguyên |
| `/assistant` | Trợ lý AI |
| `/lost-found` | Đồ thất lạc |
| `/admin/maintenance`, `/admin/bookings`, `/admin/events` | Bảo trì định kỳ, duyệt đặt phòng, quản lý sự kiện |

## Công nghệ

| Lớp | Công nghệ |
| --- | --- |
| Framework | Next.js 16 (App Router, Cache Components), React 19, TypeScript |
| Giao diện | Tailwind CSS 4, lucide-react, Be Vietnam Pro (@fontsource) |
| State & dữ liệu | Zustand, TanStack Query |
| Form | React Hook Form + Zod |
| Biểu đồ | Recharts |
| QR | html5-qrcode |
| Realtime / offline | socket.io-client, idb (IndexedDB) |
| Backend | NestJS 12 (ESM), Drizzle ORM + PostgreSQL (Supabase), Socket.IO, vitest; sắp thêm Redis + BullMQ, OpenAI API |

### Lưu ý khi làm việc với Next.js 16 + Cache Components

- Route động phải có `generateStaticParams` trả về ít nhất 1 tham số; `params` là `Promise`.
- Không gọi `usePathname` / `useSearchParams` trong thành phần dùng chung – trang tự truyền `active` cho thanh điều hướng.
- Không gọi `Date.now()` / `Math.random()` khi render; đồng hồ SLA chỉ chạy trong `useEffect`.
- Tài liệu đi kèm phiên bản: `apps/web/node_modules/next/dist/docs/`.

## Hệ thống thiết kế

Màu, chữ, khoảng cách, component và quy tắc khả năng truy cập: **[docs/design-system.md](docs/design-system.md)**.
Token cho công cụ: **[docs/design-tokens.json](docs/design-tokens.json)** – đồng bộ với khối `@theme` trong `apps/web/src/app/globals.css`.

| Màu | Hex | Nghĩa |
| --- | --- | --- |
| Brand | `#1E40AF` | Hành động chính |
| Accent | `#C2410C` | Báo sự cố, ưu tiên Cao |
| Success | `#047857` | Hoàn thành, kỹ thuật viên |
| Danger | `#B91C1C` | Khẩn cấp, quá hạn |
| Violet | `#5B21B6` | AI, phân công |
| Ink | `#0E1726` | Chữ chính |

## Web nối với API

| File | Vai trò |
| --- | --- |
| `src/lib/api.ts` | `fetch` tới `NEXT_PUBLIC_API_URL`, phiên JWT, chuyển bản ghi API sang kiểu `Incident` (giờ Việt Nam, SLA còn lại) |
| `src/lib/store.ts` | Bộ nhớ đệm duy nhất các màn đọc; mỗi action gọi REST ở chế độ API, tự cập nhật ở chế độ giả lập |
| `src/lib/remote.ts` | Các thao tác REST + tải lại sự cố bị ảnh hưởng; sự kiện realtime → thông báo |
| `src/lib/realtime.ts` | Socket.IO: bắt tay JWT, lưu id sự kiện cuối, `sync` bù sự kiện lỡ khi kết nối lại |
| `src/lib/offline-queue.ts`, `public/sw.js` | Hàng đợi IndexedDB gửi lại lên API thật (token lưu cho Service Worker) |
| `src/lib/types.ts` | Domain types – sau chuyển sang `packages/shared-types` |
| `src/lib/ai.ts` | Luật dự phòng phân loại | Chạy ở backend khi LLM lỗi |
| `src/lib/dispatch.ts` | Thuật toán điều phối | Module `assignments` của NestJS |
| `src/lib/floorplan.ts` | Sơ đồ 8 tầng | Dữ liệu seed cho bảng `Floor` / `Room` |

## Lộ trình

- [x] Thiết kế giao diện (canvas Claude Design) và design system
- [x] Giao diện đợt 1: luồng sinh viên, kỹ thuật viên, Admin cốt lõi
- [x] Giao diện đợt 2: 5 màn Admin còn lại, Tin nhắn, toàn bộ màn hướng phát triển
- [x] PWA: manifest, Service Worker, IndexedDB, Background Sync, endpoint idempotent
- [x] Backend lõi: auth + RBAC, incidents (idempotency, outbox, vòng đời), điều phối, chat, Socket.IO, 27 bài test
- [x] SLA engine (BullMQ) + chuyển cấp + vòng quét đối soát
- [x] Nối giao diện với API thật: đăng nhập JWT, REST, Socket.IO + bù sự kiện, hàng đợi offline gửi lên API
- [ ] Tích hợp AI phân loại + luật dự phòng
- [ ] Kiểm thử: Jest, Playwright, k6; thí nghiệm RQ1–RQ3
- [x] CI GitHub Actions (test API trên PostgreSQL, build web)
- [ ] Triển khai Docker + Nginx

## Tác giả

**Hồ Minh Đức** – Sinh viên Kỹ thuật phần mềm, Trường Đại học Kiến trúc Đà Nẵng

Logo và tên trường thuộc về Trường Đại học Kiến trúc Đà Nẵng, được dùng trong phạm vi đồ án tốt nghiệp.
