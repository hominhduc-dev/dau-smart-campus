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
| T08 | Tách packages/shared-types và packages/validation | chờ | | | packages/**, apps/web/src/lib/types.ts | Làm trước backend |
| T09 | Dựng apps/backend NestJS + Prisma (Supabase) | đang làm | claude | claude/feat/api-core | apps/backend/** | Hỏi chủ dự án trước khi bắt đầu |
| T10 | Kiểm thử E2E Playwright cho 7 kịch bản demo | chờ | | | apps/web/e2e/** | Kịch bản ở README |

Thêm task mới: tăng ID, trạng thái `chờ`, ghi rõ phạm vi file để agent khác tránh.
