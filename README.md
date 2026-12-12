<div align="center">

<img src="apps/web/public/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width="88" />

# DAU Smart Campus

**Xây dựng Hệ thống quản lí và tối ưu vận hành trường Đại học**
Áp dụng tại Trường Đại học Kiến trúc Đà Nẵng (DAU)

Đồ án tốt nghiệp ngành Công nghệ thông tin

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs) ![React](https://img.shields.io/badge/React-19-149eca?logo=react) ![NestJS](https://img.shields.io/badge/NestJS-12-e0234e?logo=nestjs) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%2F17-336791?logo=postgresql) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript) ![pnpm](https://img.shields.io/badge/pnpm-workspace-f69220?logo=pnpm)

</div>

---

## Tài liệu

| Tài liệu | Nội dung |
| --- | --- |
| [`docs/bao-cao-do-an-tot-nghiep.pdf`](docs/bao-cao-do-an-tot-nghiep.pdf) | Báo cáo đồ án bản in (220 trang); bản Word [`.docx`](docs/bao-cao-do-an-tot-nghiep.docx) là nguồn chuẩn, [`report.md`](docs/report.md) là bản chữ |
| [`docs/srs.md`](docs/srs.md) | Đặc tả yêu cầu: FR/NFR có mã, use case, trạng thái hiện thực, truy vết RQ1–RQ3 |
| [`docs/system-design.md`](docs/system-design.md) | Kiến trúc, sơ đồ tuần tự, máy trạng thái, ERD, API, sự kiện realtime, điều phối, SLA |
| [`docs/deploy.md`](docs/deploy.md) | Triển khai production: Vercel, VPS (Docker + Nginx), Supabase, CI/CD |
| [`docs/design-system.md`](docs/design-system.md) | Hệ thống thiết kế giao diện, responsive |
| [`docs/diagrams/`](docs/diagrams) | Sơ đồ draw.io (`.drawio`) và bản xuất SVG dùng trong báo cáo |
| [`apps/api/README.md`](apps/api/README.md) | Chạy API, danh sách endpoint, cơ chế độ tin cậy |
| [`bench/rq1`](bench/rq1/README.md) · [`rq2`](bench/rq2/README.md) · [`rq3`](bench/rq3/README.md) | Cách chạy lại ba thực nghiệm và kết quả đã đo |

## Giới thiệu

Ở trường đại học, hư hỏng cơ sở vật chất (máy chiếu, điện, nước, điều hoà…) thường được báo qua lời nói hoặc tin nhắn cá nhân: dễ thất lạc, không theo dõi được tiến độ, phân công theo cảm tính và thông báo không đến đúng người.

**DAU Smart Campus** số hoá toàn bộ vòng đời sự cố:

1. Sinh viên, giảng viên **quét mã QR** dán tại phòng hoặc thiết bị để báo sự cố – vị trí tự điền. Mất mạng vẫn gửi được: báo cáo nằm trong hàng đợi và tự gửi lại, không tạo bản trùng.
2. **Luật từ khoá** phân loại ngay; **AI (Gemini)** chạy nền để đề xuất lại, quản lý là người duyệt. AI lỗi hoặc quá 3 giây thì giữ kết quả của luật.
3. **Thuật toán chấm điểm có trọng số** gợi ý kỹ thuật viên phù hợp; **SLA** tự cảnh báo và chuyển cấp khi quá hạn.
4. Kỹ thuật viên nhận việc, **quét QR xác nhận có mặt**, báo kết quả kèm ảnh; người báo xác nhận và đánh giá.
5. Mọi bên trao đổi **realtime** trong luồng chat của từng sự cố; ban quản lý phát **cảnh báo khẩn theo khu vực** có xác nhận an toàn.

### Câu hỏi nghiên cứu

| # | Câu hỏi | Cách đánh giá | Kết quả |
| --- | --- | --- | --- |
| RQ1 | Outbox + Idempotency-Key + hàng đợi ngoại tuyến có bảo đảm không mất, không trùng báo cáo khi mạng chập chờn hoặc API sập? | `bench/rq1`: 100 báo cáo qua form thật, cắt 24 phản hồi sau commit, 20 request song song cùng khoá, tắt API sau commit | 0 mất, 0 trùng; 20 request → 1 bản ghi |
| RQ2 | Cảnh báo khẩn qua outbox và Socket.IO đến người nhận với độ trễ bao nhiêu khi tăng số kết nối? | `bench/rq2`: 50 / 200 / 500 client Socket.IO, p50/p95/p99 đầu–cuối | p95 ≈ 115 ms, không mất, không trùng (đo trên loopback) |
| RQ3 | Chấm điểm có trọng số có rút ngắn thời gian xử lý, tăng tỷ lệ đúng hạn so với cách phân công tuần tự? | `bench/rq3`: mô phỏng sự kiện rời rạc, 6 cấu hình × 4 chiến lược, 30 lần chạy (seed) mỗi cấu hình, mỗi lần 70 giờ làm việc | Thời gian TB 74–170 phút so với 281–1 822 phút của Round-robin; đúng hạn trên 96 % |

## Ảnh màn hình

| Trang chủ | Báo cáo sự cố | Sơ đồ 8 tầng | Kỹ thuật viên |
| --- | --- | --- | --- |
| <img src="docs/screenshots/mobile-home.png" width="200" alt="Trang chủ mobile" /> | <img src="docs/screenshots/mobile-report.png" width="200" alt="Màn báo cáo sự cố" /> | <img src="docs/screenshots/mobile-map.png" width="200" alt="Sơ đồ mặt bằng" /> | <img src="docs/screenshots/mobile-tech-task.png" width="200" alt="Chi tiết công việc kỹ thuật viên" /> |

| Tổng quan vận hành | Điều phối nhân viên |
| --- | --- |
| <img src="docs/screenshots/admin-dashboard.png" alt="Dashboard Web Admin" /> | <img src="docs/screenshots/admin-dispatch.png" alt="Điều phối bằng thuật toán chấm điểm" /> |
| <img src="docs/screenshots/admin-facilities.png" alt="Cơ sở vật chất và mã QR" /> | <img src="docs/screenshots/admin-alerts.png" alt="Phát cảnh báo khẩn" /> |

## Tính năng

Tất cả tính năng dưới đây chạy thật khi web nối API (đặt `NEXT_PUBLIC_API_URL`). Không đặt biến này thì web chạy bằng dữ liệu giả lập để trình diễn giao diện.

| Nhóm | Tính năng |
| --- | --- |
| Tài khoản | Đăng nhập JWT, phân quyền RBAC theo vai trò; tự đăng ký bằng email `@dau.edu.vn` kèm mã OTP 6 số; giới hạn đăng nhập sai |
| Báo sự cố | Quét QR phòng/thiết bị, ảnh thật (Supabase Storage), phân loại bằng luật + AI Gemini, gộp báo cáo trùng cùng phòng trong 120 phút |
| Ngoại tuyến (PWA) | Cài lên màn hình chính, mở được khi mất mạng, hàng đợi IndexedDB, Background Sync, chống gửi trùng bằng Idempotency-Key |
| Theo dõi | Tiến trình sự cố, chat theo sự cố, xác nhận đã sửa và chấm sao, thông báo đẩy Web Push |
| Kỹ thuật viên | Việc của tôi, nhận việc, quét QR xác nhận có mặt, tạm hoãn, trả việc, báo kết quả kèm ảnh |
| Điều phối | Bảng điểm 4 thành phần (chuyên môn, tải, khoảng cách, tốc độ), phân công, phân công lại |
| SLA | Hạn theo mức ưu tiên và giờ hành chính, cảnh báo ở 75 %, quá hạn → chuyển cấp 1 → cấp 2 sau 2 giờ; BullMQ + vòng quét đối soát |
| Cảnh báo khẩn | Phát theo khu vực/toàn trường, người nhận báo an toàn / cần hỗ trợ, theo dõi realtime |
| Quản trị | Dashboard, quản lý sự cố, cơ sở vật chất & in nhãn QR, cấu hình SLA, tài khoản, nhật ký (xuất CSV) |
| Hiệu quả vận hành | Thời gian xử lý theo giai đoạn (trung vị, p90), đạt SLA theo mức ưu tiên, sửa đạt ngay lần đầu, độ lệch tải KTV, thiết bị hỏng lặp lại |
| Sơ đồ toà nhà | 8 tầng số hoá từ sơ đồ mặt bằng của trường, tô màu theo sự cố |
| Phân hệ mở rộng | Đặt phòng, bảo trì định kỳ, sự kiện, điểm danh QR, đồ thất lạc, trợ lý AI – có API và kiểm thử, ngoài trọng tâm đánh giá của đồ án |

## Kiến trúc

```
                ┌──────────────────────────────┐
  Mobile PWA ──▶│  apps/web  (Next.js 16)      │  một ứng dụng, giao diện theo vai trò
  Web Admin  ──▶│  SV · GV · KTV · Quản lý     │  triển khai: Vercel
                └──────────────┬───────────────┘
                 REST (JWT, Idempotency-Key) + Socket.IO
                ┌──────────────▼───────────────┐
                │  apps/api (NestJS 12)        │  Modular Monolith, Transactional Outbox,
                │  auth · incidents · sla ·    │  OutboxRelay → Socket.IO, audit log
                │  alerts · admin · ai · push  │  triển khai: Docker + Nginx trên VPS
                └───┬──────────┬──────────┬────┘
                    │          │          │
              PostgreSQL     Redis 7    Dịch vụ ngoài
              (Supabase,    (BullMQ,    Gemini API · Supabase Storage
               Drizzle ORM)  rate limit) Web Push · SMTP/Resend (OTP)
```

Chi tiết: [`docs/system-design.md`](docs/system-design.md). Triển khai: [`docs/deploy.md`](docs/deploy.md).

## Cấu trúc thư mục

```
dau-smart-campus/
├── apps/
│   ├── api/                  # NestJS 12 + Drizzle ORM – xem apps/api/README.md
│   │   ├── src/              # auth · incidents · sla · alerts · admin · ai · push · realtime · domain · 6 phân hệ mở rộng
│   │   ├── drizzle/          # migration SQL sinh từ src/db/schema.ts (không sửa tay)
│   │   └── test/             # vitest: domain + e2e trên PostgreSQL thật (7 tệp)
│   └── web/                  # Next.js 16 – Mobile PWA + Web Admin
│       ├── public/           # logo, manifest, Service Worker (sw.js)
│       └── src/
│           ├── app/          # App Router: /, /home, /scan, /report, /tech, /admin …
│           ├── components/   # ui/ · mobile/ · admin/ · floor-plan · incident-bits
│           └── lib/          # types · store · api · remote · realtime · offline-queue · dispatch · floorplan
├── bench/                    # thực nghiệm RQ1, RQ2, RQ3 và kết quả trong results/
├── deploy/                   # cấu hình Nginx cho API
├── docs/                     # báo cáo, SRS, thiết kế, triển khai, bàn giao, sơ đồ, ảnh màn hình
├── scripts/
│   ├── e2e-*.mjs             # kiểm thử E2E bằng Playwright (realtime, KTV, admin, offline, QR)
│   ├── check-responsive.mjs  # kiểm tra tràn ngang ở nhiều khổ màn hình
│   └── report/               # công cụ xuất báo cáo Word/PDF
├── .github/workflows/        # ci.yml · deploy-api.yml · migrate-db.yml
├── Dockerfile.api            # image production của API
├── docker-compose.yml        # Redis cho máy dev
├── docker-compose.prod.yml   # API + Redis trên VPS
└── package.json              # lệnh pnpm của cả workspace
```

`AGENTS.md`, `CLAUDE.md`, `.agents/` và `.claude/` là quy ước và nhật ký làm việc cho công cụ AI coding (danh sách việc, quyết định kỹ thuật `.agents/DECISIONS.md`, bàn giao giữa các phiên). Không ảnh hưởng tới việc build hay chạy; người không dùng các công cụ này có thể bỏ qua, nhưng `.agents/DECISIONS.md` hữu ích để hiểu vì sao code được viết như hiện tại.

## Bắt đầu

Yêu cầu: **Node.js 22** (tối thiểu 20), **pnpm 10** (`corepack enable`), **Docker** (cho PostgreSQL và Redis trên máy).

```bash
git clone <địa chỉ repo>
cd dau-smart-campus
pnpm install

# 1. Chỉ xem giao diện (dữ liệu giả lập, không cần backend)
pnpm dev:web                                  # http://localhost:3000

# 2. Chạy đủ hệ thống trên máy
docker run -d --name dau-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16-alpine
docker exec dau-pg createdb -U postgres dau_campus
docker exec dau-pg createdb -U postgres dau_campus_test
cp apps/api/.env.example apps/api/.env        # giá trị mặc định đã trỏ tới PostgreSQL ở trên
pnpm db:migrate && pnpm db:seed
echo "NEXT_PUBLIC_API_URL=http://localhost:4000" > apps/web/.env.local
pnpm dev                                      # Redis (tự bật bằng Docker) + API (4000) + web (3000) trong một lệnh
```

Trên Windows (PowerShell) mọi lệnh trên chạy như nhau, trừ hai lệnh tạo file:

```powershell
Copy-Item apps/api/.env.example apps/api/.env
Set-Content apps/web/.env.local "NEXT_PUBLIC_API_URL=http://localhost:4000"
```

Nếu gõ `pnpm` không nhận sau `corepack enable` thì dùng `corepack pnpm …`. Muốn có Web Push ổn định thì sinh khoá VAPID một lần (`pnpm --filter api exec web-push generate-vapid-keys`) và điền vào `apps/api/.env` – xem bảng biến môi trường dưới đây.

### Biến môi trường

API đọc `apps/api/.env` (mẫu có chú thích ở [`apps/api/.env.example`](apps/api/.env.example)). Chỉ hai biến đầu là bắt buộc; các biến khác bỏ trống thì tính năng tương ứng tự tắt hoặc dùng phương án thay thế.

| Biến | Bắt buộc | Bỏ trống thì |
| --- | --- | --- |
| `DATABASE_URL` | Có | API không chạy |
| `JWT_SECRET` | Có ở production (≥ 32 ký tự) | Máy dev dùng khoá mặc định; production từ chối khởi động |
| `WEB_ORIGIN` | Nên đặt ở production | Cho phép mọi nguồn gọi API |
| `REDIS_URL` | Không | SLA chỉ dùng vòng quét định kỳ, giới hạn tần suất đếm trong bộ nhớ |
| `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL` | Không | Chỉ phân loại bằng luật từ khoá |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Có nếu cần Web Push | API sinh khoá tạm mỗi lần khởi động: đăng ký push của trình duyệt hỏng sau mỗi lần chạy lại. Sinh khoá cố định một lần: `npx web-push generate-vapid-keys` |
| `SMTP_*` hoặc `RESEND_API_KEY` | Không | Không gửi được mã OTP, tự đăng ký không hoạt động (tài khoản seed vẫn đăng nhập được) |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_STORAGE_BUCKET` | Không | Ảnh lưu trên ổ đĩa `apps/api/uploads/` |
| `SLA_HOLIDAYS`, `RATE_*`, `OTP_*`, `TRUST_PROXY` | Không | Dùng giá trị mặc định trong code |

Web đọc `apps/web/.env.local`: `NEXT_PUBLIC_API_URL` (địa chỉ API; bỏ trống = chế độ giả lập), `NEXT_PUBLIC_QR_BASE_URL` (địa chỉ in trong mã QR; bỏ trống = địa chỉ web đang chạy).

### Lệnh

| Lệnh | Mô tả |
| --- | --- |
| `pnpm dev` / `pnpm demo` | Bật cả hệ thống bằng một lệnh, chờ sẵn sàng rồi in địa chỉ. `dev`: Redis (Docker) + tsc watch + API tự khởi động lại khi sửa code + web. `demo`: build API một lần, API chạy không theo dõi file nên không tự khởi động lại giữa buổi trình diễn, mở thêm trình duyệt. Ctrl+C tắt API, tsc, web (Redis vẫn chạy nền). Cần `apps/api/.env` và `apps/web/.env.local` đã cấu hình |
| `pnpm dev:web` / `pnpm build:web` | Chạy giao diện chế độ phát triển / build production |
| `pnpm dev:api` / `pnpm build:api` | Chạy API (tự build lại khi sửa) / build ra `dist/` |
| `pnpm db:migrate` | Tạo/cập nhật bảng theo migration trong `apps/api/drizzle/` |
| `pnpm db:seed` | **Xoá toàn bộ dữ liệu** rồi nạp dữ liệu demo (mật khẩu chung `demo1234`) và 109 sự cố đã đóng trong 120 ngày (`SEED_HISTORY=0` để bỏ phần lịch sử). Không chạy trên production |
| `pnpm test:api` | 161 ca kiểm thử API trong 7 tệp, trên DB `dau_campus_test` ở `localhost:5432` (đổi bằng `TEST_DATABASE_URL`; cần PostgreSQL và Redis đang chạy) |
| `pnpm bench:rq3` / `pnpm test:rq3` | Chạy mô phỏng RQ3 (ghi `bench/rq3/results/`) / kiểm thử bộ mô phỏng |
| `pnpm lint` | ESLint toàn bộ workspace |

Kiểm thử giao diện E2E (6 kịch bản Playwright, chạy trên bản build production nối API thật): xem chú thích đầu mỗi file `scripts/e2e-*.mjs`.

### Tài khoản mẫu

Tạo bởi `pnpm db:seed` ([`apps/api/src/db/seed.ts`](apps/api/src/db/seed.ts)), **mật khẩu chung `demo1234`** (đổi bằng `DEMO_PASSWORD` trong `apps/api/.env`):

| Vai trò | Họ tên | Email (nhập nhanh) | Đơn vị |
| --- | --- | --- | --- |
| Sinh viên | Nguyễn Bảo Minh | `sv1@dau.edu.vn` (`sv1`) | Lớp 23CNTT1 · Khoa Công nghệ thông tin |
| Sinh viên | Nguyễn Minh Anh | `minhanh_230001@dau.edu.vn` | Lớp 23KT2 · Khoa Kiến trúc |
| Giảng viên | TS. Đỗ Thanh Tùng | `gv@dau.edu.vn` (`gv`) | Khoa Kiến trúc |
| Kỹ thuật viên | Trần Văn B | `ktv1@dau.edu.vn` (`ktv1`) | KTV âm thanh – hình ảnh |
| Kỹ thuật viên | Hoàng Văn F | `ktv2@dau.edu.vn` (`ktv2`) | Tổ điện nước |
| Kỹ thuật viên | Lê Văn D | `ktv3@dau.edu.vn` (`ktv3`) | Tổ điện |
| Kỹ thuật viên | Ngô Văn C | `ktv4@dau.edu.vn` (`ktv4`) | Tổ điện lạnh |
| Kỹ thuật viên | Võ Văn G | `ktv5@dau.edu.vn` (`ktv5`) | Tổ CNTT |
| Kỹ thuật viên | Phạm Văn E | `ktv6@dau.edu.vn` (`ktv6`) | KTV xưởng |
| Quản trị viên | Phòng Quản trị | `ql1@dau.edu.vn` (`ql1`) | Phòng Quản trị |

Dữ liệu seed là dữ liệu giả, không phải người thật.

## Kịch bản demo

Đăng nhập ở `/` bằng một tài khoản mẫu ở trên. Chế độ giả lập (không đặt `NEXT_PUBLIC_API_URL`): mở thẳng URL `/tech…` hoặc `/admin…` là tự chuyển vai trò.

**Realtime:** mở 3 cửa sổ ẩn danh – Sinh viên (`/home`), Quản lý (`/admin/dispatch`), Kỹ thuật viên (`/tech`). Sinh viên gửi báo cáo → sự cố hiện ngay ở màn Điều phối (≈ 0,3 s, không tải lại trang) → Phân công → hiện ở danh sách việc của KTV và thành thông báo của sinh viên.

1. **Báo sự cố:** Trang chủ → Quét QR → chọn “Máy chiếu TB-P302-01” → Gửi báo cáo → Mở trao đổi.
2. **Mất mạng (RQ1):** chạy bản production (`pnpm build:web && pnpm --filter web start`), mở `/home` một lần để Service Worker cài đặt. Tắt mạng (DevTools → Network → Offline) → báo sự cố → tải lại trang vẫn còn trong `/offline` → bật mạng → tự gửi, nhận mã `SC-xxxx`.
3. **Điều phối:** `/admin/dispatch` → chọn sự cố → xem bảng điểm → Phân công.
4. **Kỹ thuật viên:** `/tech` → chọn việc → Nhận việc → Quét QR xác nhận có mặt → Báo kết quả.
5. **Xác nhận:** `/incidents` → Xác nhận đã sửa xong → chấm sao.
6. **Cảnh báo khẩn:** `/admin/alerts` phát cảnh báo → banner đỏ ở trang chủ người nhận → `/emergency` → Tôi đã an toàn.
7. **Sơ đồ toà nhà:** `/map` – chọn tầng, phòng có sự cố tô đỏ.
8. **Hiệu quả vận hành:** `/admin/operations` → đổi 7 ngày / 30 ngày / Học kỳ → chỗ nghẽn, tỷ lệ đạt SLA, tải từng KTV, thiết bị hỏng lặp lại.

Chạy lại `pnpm db:seed` để đưa dữ liệu về kịch bản ban đầu.

## Bản đồ route

| Route | Màn hình | Vai trò |
| --- | --- | --- |
| `/` · `/register` | Đăng nhập · Đăng ký bằng email `@dau.edu.vn` + OTP | Tất cả |
| `/install` | Hướng dẫn cài ứng dụng (PWA) | Tất cả |
| `/home` | Trang chủ | SV / GV |
| `/scan` | Quét QR | Tất cả |
| `/r/[slug]` · `/e/[code]` | Đường dẫn in trong mã QR phòng · thiết bị | Tất cả |
| `/rooms/[slug]` | Phòng sau khi quét QR | SV / GV |
| `/report/[target]` | Báo cáo sự cố (phòng hoặc mã thiết bị) | SV / GV |
| `/incidents`, `/incidents/[id]` | Báo cáo của tôi, chat theo sự cố | SV / GV / KTV |
| `/notifications` | Thông báo theo phạm vi | SV / GV |
| `/emergency` | Cảnh báo khẩn cấp | Tất cả |
| `/offline` | Hàng đợi ngoại tuyến | Tất cả |
| `/map` | Sơ đồ mặt bằng 8 tầng | Tất cả |
| `/profile` · `/messages` | Cá nhân · Tin nhắn | SV / GV |
| `/tech`, `/tech/[id]`, `/tech/[id]/complete` | Việc của tôi, chi tiết, báo kết quả | KTV |
| `/admin` | Tổng quan vận hành | Quản lý |
| `/admin/operations` | Hiệu quả vận hành | Quản lý |
| `/admin/incidents` · `/admin/dispatch` | Quản lý sự cố · Điều phối nhân viên | Quản lý |
| `/admin/facilities` | Cơ sở vật chất & in nhãn QR | Quản lý |
| `/admin/alerts` | Thông báo & cảnh báo khẩn | Quản lý |
| `/admin/sla` · `/admin/users` · `/admin/audit` | Cấu hình SLA · Tài khoản & phân quyền · Nhật ký | Quản lý |

**Phân hệ mở rộng:**

| Route | Màn hình |
| --- | --- |
| `/utilities` · `/teaching` | Tiện ích (SV) · Tiện ích giảng dạy (GV: mượn thiết bị, tạo sự kiện) |
| `/attendance`, `/attendance/session` | Điểm danh (SV), phiên điểm danh QR xoay vòng (GV) |
| `/events`, `/events/[slug]` | Sự kiện, chi tiết + vé check-in |
| `/booking` · `/assistant` · `/lost-found` | Đặt phòng · Trợ lý AI · Đồ thất lạc |
| `/admin/maintenance`, `/admin/bookings`, `/admin/events`, `/admin/attendance`, `/admin/lost-found` | Bảo trì định kỳ, duyệt đặt phòng, sự kiện, điểm danh, đồ thất lạc |

## Công nghệ

| Lớp | Công nghệ |
| --- | --- |
| Web | Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, lucide-react |
| State & form | Zustand, TanStack Query, React Hook Form + Zod |
| Realtime / offline | socket.io-client, IndexedDB (idb), Service Worker, Background Sync, Web Push |
| API | NestJS 12 (ESM), Drizzle ORM, PostgreSQL, Socket.IO, BullMQ + Redis 7, zod |
| AI | Google Gemini (phân loại sự cố), luật từ khoá dự phòng |
| Kiểm thử | Vitest + Supertest (API), Playwright (E2E), bộ đo riêng trong `bench/` |
| Triển khai | Vercel (web), Docker + Nginx trên VPS (API, Redis), Supabase (PostgreSQL 17, Storage), GitHub Actions |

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

| File (`apps/web/`) | Vai trò |
| --- | --- |
| `src/lib/api.ts` | `fetch` tới `NEXT_PUBLIC_API_URL`, phiên JWT, chuyển bản ghi API sang kiểu `Incident` (giờ Việt Nam, SLA còn lại) |
| `src/lib/store.ts` | Bộ nhớ đệm duy nhất cho các màn đọc; mỗi action gọi REST ở chế độ API, tự cập nhật ở chế độ giả lập |
| `src/lib/remote.ts` | Các thao tác REST + tải lại sự cố bị ảnh hưởng; sự kiện realtime → thông báo |
| `src/lib/realtime.ts` | Socket.IO: bắt tay JWT, lưu id sự kiện cuối, `sync` bù sự kiện lỡ khi kết nối lại |
| `src/lib/offline-queue.ts`, `public/sw.js` | Hàng đợi IndexedDB gửi lại lên API (token lưu cho Service Worker) |
| `src/lib/dispatch.ts` | Bản giao diện của thuật toán điều phối (bản chuẩn: `apps/api/src/domain/dispatch.ts`) |
| `src/lib/floorplan.ts` | Sơ đồ 8 tầng, mã phòng theo sơ đồ thật (`P.302`) |

## Trạng thái và hạn chế đã biết

- Đã hoàn thành: giao diện, PWA ngoại tuyến, backend lõi, SLA engine, AI phân loại, phân hệ mở rộng, kiểm thử (161/161 ca Vitest, 6/6 kịch bản Playwright), ba thực nghiệm RQ1–RQ3, triển khai production và CI/CD.
- RQ2 đo trên loopback (máy dev), chưa đo trên máy chủ thật nhiều người dùng.
- RQ3 là mô phỏng, chưa phải số liệu vận hành thật tại trường.
- Danh sách sự cố giới hạn 200 bản ghi mới nhất, chưa phân trang theo con trỏ.
- Chưa đo độ phủ mã (code coverage).

## Thông tin đồ án

- **Sinh viên thực hiện:** Nguyễn Văn Ẩn – lớp 22CT3, ngành Công nghệ thông tin, Trường Đại học Kiến trúc Đà Nẵng
- **Người hướng dẫn:** TS. Nguyễn Văn Hưng

Logo và tên trường thuộc về Trường Đại học Kiến trúc Đà Nẵng, được dùng trong phạm vi đồ án tốt nghiệp.
