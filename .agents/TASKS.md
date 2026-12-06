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
| T15 | Thí nghiệm RQ2: đo độ trễ phát cảnh báo khẩn qua Socket.IO (Node + socket.io-client, thay k6) | review | claude | codex/bench/rq1-rq2 | bench/rq2/** | 50/200/500 client × 30 mẫu: 0 mất, p95 122/121/140 ms (laptop, loopback) – `bench/rq2/results/` |
| T18 | Cơ sở vật chất & QR nối API: CRUD phòng/thiết bị, in nhãn QR hàng loạt | review (PR #1, xung đột) | claude | minhduc-dev/clever-babbage-sed274 | apps/api/src/rooms/**, apps/web/src/app/admin/facilities/** | Màn đang đọc EQUIPMENT giả lập |
| T19 | Thí nghiệm RQ1: offline không mất/không trùng, idempotency song song, outbox khi API chết | review | claude | codex/bench/rq1-rq2 | bench/rq1/** | Codex dựng khung, claude viết lại kịch bản offline. 100 báo cáo: 0 mất, 0 trùng dù cắt 24 phản hồi; 20 song song → 1; outbox phát lại sau kill – `bench/rq1/results/` |
| T20 | Thí nghiệm RQ3: so điều phối chấm điểm với round-robin / người rảnh nhất | chờ | | | bench/rq3/** | Không đổi trọng số khi chưa hỏi |
| T21 | Triển khai: Dockerfile api/web, compose prod + Nginx (WebSocket) + HTTPS, docs/deploy.md | chờ | | | Dockerfile*, docker-compose.prod.yml, deploy/**, docs/deploy.md | **Hỏi anh Đức chọn VPS/dịch vụ trước** |
| T22 | Báo cáo đồ án + slide: ERD, kiến trúc, sơ đồ tuần tự, kết quả RQ1–RQ3 | chờ | duc | | docs/report/** | Agent hỗ trợ vẽ sơ đồ, tổng hợp số liệu |
| T24 | Bản web SV/GV ≥ 1024 px theo canvas "Web – Sinh viên & Giảng viên": WebSideNav, WebTopBar, lưới nhiều cột | xong | claude | claude/feat/web-desktop | apps/web/src/components/{web,mobile}/**, apps/web/src/app/{home,scan,rooms,report,offline,incidents,messages,notifications,emergency,profile}/**, apps/web/src/app/{page,login-form}.tsx | D20; đã merge PR #2 (08df7ce) |
| T25 | Bản web khớp canvas: `IncidentCard` dùng chung, ô tìm kiếm + đường dẫn ở `WebTopBar`, công tắc thông báo đẩy xin quyền thật | xong | claude | claude/feat/web-parity | apps/web/src/components/{incident-card.tsx,web/**}, app/{home,incidents,rooms,profile}/** | Đã merge PR #3 |

Thêm task mới: tăng ID, trạng thái `chờ`, ghi rõ phạm vi file để agent khác tránh.
