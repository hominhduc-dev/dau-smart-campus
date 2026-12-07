# Bảng việc

Nguồn sự thật về **ai đang làm gì**. Mỗi agent chỉ sửa dòng của task mình nhận và dòng mình thêm.

Trạng thái: `chờ` · `đang làm` · `review` · `xong` · `tạm dừng`
Agent: `codex` · `claude` · `antigravity` · `duc` (chủ dự án)

| ID | Việc | Trạng thái | Agent | Nhánh | Phạm vi file | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- |
| T01 | Giao diện đợt 1: luồng SV/GV, KTV, Admin cốt lõi | xong | claude | main | apps/web/** | Commit 343448c |
| T02 | Màn Admin: Cấu hình SLA & danh mục | xong | claude | claude/feat/admin-screens | apps/web/src/app/admin/sla/** | Thiết kế: canvas, màn AdminSLA |
| T03 | Màn Admin: Thông báo & cảnh báo khẩn | xong | claude | claude/feat/admin-screens | apps/web/src/app/admin/alerts/** | AI chỉ đề xuất, người xác nhận mới phát |
| T04 | Màn Admin: Cơ sở vật chất & QR | xong | claude | claude/feat/admin-screens | apps/web/src/app/admin/facilities/** | Dùng lib/floorplan.ts |
| T05 | Màn Admin: Tài khoản & phân quyền | xong | claude | claude/feat/admin-screens | apps/web/src/app/admin/users/** | Ma trận RBAC 4 vai trò |
| T06 | Màn Admin: Nhật ký hệ thống | xong | claude | claude/feat/admin-screens | apps/web/src/app/admin/audit/** | Bảng audit + luồng domain event |
| T11 | Màn Tin nhắn + các màn Hướng phát triển (mobile + Admin) | xong | claude | claude/feat/admin-screens | apps/web/src/app/{messages,attendance,events,booking,assistant,lost-found,admin/maintenance,admin/bookings,admin/events}/** | Gắn nhãn FutureTag; dữ liệu ở lib/future-data.ts |
| T07 | PWA: manifest, Service Worker, Background Sync | xong | claude | claude/feat/pwa-offline | apps/web/src/app/manifest.ts, apps/web/public/** | Serwist; hàng đợi offline thật bằng idb |
| T08 | Tách packages/shared-types và packages/validation | chờ | | | packages/**, apps/web/src/lib/types.ts | Không bắt buộc – chỉ dọn code |
| T09 | Backend lõi apps/api: NestJS 12 + Drizzle + PostgreSQL, auth/RBAC, incidents, điều phối, outbox, Socket.IO | xong | claude | claude/feat/api-core | apps/api/** | 25 bài test; xem apps/api/README.md |
| T10 | Kiểm thử E2E Playwright trong CI (chuyển scripts/e2e-*.mjs sang @playwright/test) | chờ | | | apps/web/e2e/**, .github/workflows/** | Xem NEXT-PHASES.md giai đoạn C |

| T12 | SLA engine: BullMQ delayed job 75% / quá hạn / +2h, đặt OVERDUE, chuyển cấp | xong | claude | claude/feat/sla-engine | apps/api/src/sla/** | Redis đã có trong docker-compose |
| T13 | Nối web với API: đăng nhập thật, TanStack Query, Socket.IO + sync, bỏ /api/incidents giả lập | xong | claude | claude/feat/web-api | apps/web/src/lib/**, apps/web/src/app/** | Giữ hợp đồng D10 |
| T14 | AI phân loại bằng LLM có timeout, rơi về luật dự phòng | xong | claude | minhduc-dev/clever-babbage-sed274 | apps/api/src/ai/**, apps/web/src/app/admin/{dashboard-view.tsx,alerts/**} | Gemini (D18); đã merge vào main – anh Đức thử với khoá thật |
| T23 | Duyệt phân loại AI ở /admin/incidents: chấp nhận / sửa tay, tính lại SLA (FR-AI-04) | xong | claude | minhduc-dev/clever-babbage-sed274 | apps/api/src/incidents/**, apps/api/src/domain/**, apps/web/src/app/admin/incidents/**, apps/web/src/lib/{store,remote,api,types}.ts | D19; migration 0004 |
| T16 | Nối Quản trị + thông báo với API: alerts/cảnh báo khẩn, stats, audit, SLA, users | xong | claude | claude/feat/admin-api | apps/api/src/{alerts,admin}/**, apps/web/src/app/admin/**, apps/web/src/app/{notifications,emergency}/** | Bảo trì/đặt phòng/sự kiện vẫn là trình diễn (D07) |
| T17 | Responsive mọi màn (mobile giãn theo --app-w, Admin menu ngăn kéo < 1024 px) | xong | claude | claude/feat/responsive | apps/web/src/components/{mobile,admin}/**, globals.css | scripts/check-responsive.mjs |
| T15 | Thí nghiệm RQ2: đo độ trễ phát cảnh báo khẩn qua Socket.IO (Node + socket.io-client, thay k6) | xong | claude | codex/bench/rq1-rq2 (PR #5) | bench/rq2/** | 50/200/500 client × 30 mẫu: 0 mất, p95 116/114/117 ms (laptop, loopback) – `bench/rq2/results/` |
| T18 | Cơ sở vật chất & QR nối API: phòng cố định, quản lý thiết bị, in nhãn QR hàng loạt | xong | claude | minhduc-dev/clever-babbage-sed274 | apps/api/src/{rooms,db}/**, apps/web/src/app/{admin/facilities,admin/audit,rooms,report,r,e}/**, apps/web/src/lib/{floorplan,mock-data,qr,api,types}.ts, components/qr-code.tsx | D20; 135 phòng theo sơ đồ; scripts/e2e-facilities.mjs |
| T19 | Thí nghiệm RQ1: offline không mất/không trùng, idempotency song song, outbox khi API chết | xong | claude | codex/bench/rq1-rq2 (PR #5) | bench/rq1/** | Codex dựng khung, claude viết lại kịch bản offline. 100 báo cáo: 0 mất, 0 trùng dù cắt 24 phản hồi; 20 song song → 1; outbox phát lại sau kill – `bench/rq1/results/` |
| T20 | Thí nghiệm RQ3: so điều phối chấm điểm với round-robin / người rảnh nhất | xong | claude | minhduc-dev/clever-babbage-sed274 | bench/rq3/** | Không đổi trọng số khi chưa hỏi; chỉ đọc domain/dispatch.ts |
| T24 | Luồng KTV: quét QR xác nhận có mặt (API kiểm tra mã), báo kết quả kèm vật tư/ảnh/thời gian, trả việc về điều phối (FR-LIFE-07, 08) | xong | claude | minhduc-dev/clever-babbage-sed274 | apps/api/src/{incidents,domain,db}/**, apps/web/src/app/{tech,incidents,scan}/**, apps/web/src/app/admin/incidents/**, apps/web/src/lib/{store,remote,api,types}.ts, components/qr-scanner.tsx | Hỏi chủ dự án trước khi thêm chuyển trạng thái trả việc |
| T25 | Rà toàn dự án, nối các nút chưa chạy trong phạm vi; chuyển cấp thủ công (FR-SLA-08) | xong | claude | minhduc-dev/clever-babbage-sed274 | apps/api/src/{incidents,sla,domain}/**, apps/web/src/app/{admin,incidents,profile}/**, apps/web/src/lib/** | D23 |
| T26 | Gộp báo cáo trùng (FR-REP-07): dedupe khi tạo, người theo dõi, realtime | xong | claude | minhduc-dev/clever-babbage-sed274 | apps/api/src/{incidents,domain,realtime,db}/**, apps/web/src/{lib,app/report,app/incidents}/** | D24 |
| T27 | Thông báo theo khu vực / khoa / lớp / cá nhân, xem trước số người nhận (FR-ALERT-06) | xong | claude | minhduc-dev/clever-babbage-sed274 | apps/api/src/{alerts,domain,realtime,db}/**, apps/web/src/app/admin/alerts/** | D25 |
| T28 | Màn Tin nhắn liệt kê luồng theo sự cố, đếm tin chưa đọc (FR-CHAT-04) | xong | claude | minhduc-dev/clever-babbage-sed274 | apps/web/src/app/{messages,incidents}/**, apps/web/src/lib/{chat-read,api}.ts | D26 |
| T29 | Sửa danh mục sự cố: tổ, ưu tiên mặc định, từ khoá luật dự phòng (FR-ADM-05) | xong | claude | minhduc-dev/clever-babbage-sed274 | apps/api/src/admin/**, apps/web/src/app/admin/{sla,audit}/** | D27 |
| T30 | Sơ đồ tô màu theo trạng thái phòng thật, mã WC đúng (FR-ROOM-03) | xong | claude | minhduc-dev/clever-babbage-sed274 | apps/api/src/rooms/rooms.module.ts, apps/web/src/components/floor-plan.tsx | `GET /rooms/status` công khai |
| T31 | Giới hạn tần suất đăng nhập và tạo sự cố (NFR-11) | xong | claude | minhduc-dev/clever-babbage-sed274 | apps/api/src/auth/**, apps/api/src/main.ts, apps/api/src/incidents/incidents.module.ts | D28 · benchmark đặt RATE_LIMIT=off |
| T32 | Thêm tài khoản, khoá / mở khoá có hiệu lực ngay (FR-AUTH-06) | xong | claude | minhduc-dev/clever-babbage-sed274 | apps/api/src/{admin,auth,realtime}/**, apps/web/src/app/admin/{users,audit}/** | D29; ma trận quyền chỉ đọc |
| T33 | SLA chỉ tính giờ làm việc, trừ Chủ nhật / ngày lễ (FR-SLA-07) | xong | claude | minhduc-dev/clever-babbage-sed274 | apps/api/src/{domain/sla,db,admin,incidents,ai}/**, apps/web/src/app/admin/sla/** | D30, migration 0008 |
| T21 | Triển khai: Dockerfile api, compose prod + Nginx (WebSocket) + HTTPS + CI/CD VPS (`docs/deploy.md`) | xong | antigravity | main | Dockerfile.api, docker-compose.prod.yml, deploy/**, .github/workflows/deploy-api.yml, docs/deploy.md | Đã deploy lên VPS 187.77.133.167 (`127.0.0.1:4100`) và CI/CD GHCR |
| T22 | Báo cáo đồ án + slide: ERD, kiến trúc, sơ đồ tuần tự, kết quả RQ1–RQ3 | đang làm | duc, antigravity, claude | antigravity/docs/report | docs/report.md, docs/bao-cao-do-an-tot-nghiep.docx, docs/diagrams/, docs/screenshots/, scripts/report/ | Báo cáo + bản Word/PDF đã xuất; đã gộp `main` và cập nhật theo hệ thống hiện tại (26 bảng, 76 endpoint, 6 phân hệ mở rộng, triển khai VPS) ngày 07/12; còn ảnh chụp phân hệ mở rộng, 2 thẻ thông tin khảo sát, slide |
| T34 | Bản web SV/GV ≥ 1024 px theo canvas "Web – Sinh viên & Giảng viên": WebSideNav, WebTopBar, lưới nhiều cột | xong | claude | claude/feat/web-desktop | apps/web/src/components/{web,mobile}/**, apps/web/src/app/{home,scan,rooms,report,offline,incidents,messages,notifications,emergency,profile}/**, apps/web/src/app/{page,login-form}.tsx | D31; đã merge PR #2 (08df7ce) |
| T35 | Bản web khớp canvas: `IncidentCard` dùng chung, ô tìm kiếm + đường dẫn ở `WebTopBar`, công tắc thông báo đẩy xin quyền thật | xong | claude | claude/feat/web-parity | apps/web/src/components/{incident-card.tsx,web/**}, app/{home,incidents,rooms,profile}/** | D31 (bổ sung); đã merge PR #3 – trước đây ghi T25 |
| T36 | Sửa lỗi: Web Push không bắn cho thông báo/cảnh báo khẩn (`alert.created` → `alert.sent`/`alert.emergency`); sự kiện đặt phòng không tới người đặt | xong | claude | claude/fix/push-alert-booking-audience | apps/api/src/{push,alerts,bookings}/**, apps/api/test/out-of-scope.e2e.test.ts | Đã merge vào main cục bộ (fast-forward), chưa push |
| T37 | Màn Hiệu quả vận hành (FR-ADM-07): chỉ số theo giai đoạn, SLA, sửa đạt lần đầu, độ lệch tải, thiết bị hỏng lặp lại; seed lịch sử 120 ngày | xong | claude | claude/feat/ops-kpi | apps/api/src/{domain/kpi,db/seed,db/seed-history,admin}/**, apps/web/src/app/admin/operations/**, apps/web/src/components/admin/shell.tsx | D36; đã gộp `main` (878085b), chưa push |

Thêm task mới: tăng ID, trạng thái `chờ`, ghi rõ phạm vi file để agent khác tránh.
