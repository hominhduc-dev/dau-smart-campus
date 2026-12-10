# DAU Smart Campus – Mô tả thiết kế giao diện

Lấy từ canvas "DAU Smart Campus – UI Design" ngày 2026-12-07. File từng màn ở `canvas/<Tên>.dc.html`.

## Tổng quan

Canvas có 6 trang, 69 artboard: 64 màn và 5 component dùng chung. Có 4 vai trò: sinh viên (SV), giảng viên (GV), kỹ thuật viên (KTV), ban quản lý.

| Trang canvas (`page` trong canvas.json) | Số màn | Dành cho | Khổ thiết kế |
| --- | --- | --- | --- |
| Mobile – Sinh viên & Giảng viên (`mobile`) | 12 | SV, GV | 390 × 844 |
| Web – Sinh viên & Giảng viên (`web`) | 11 | SV, GV | 1440 × 1000, co giãn |
| Mobile – Kỹ thuật viên (`tech`) | 3 | KTV | 390 × 844 |
| Web Admin (`admin`) | 8 | Ban quản lý, điều phối | 1440 × 1060, co giãn |
| Hướng phát triển (`future`) | 30 | Cả 4 vai trò – **ngoài phạm vi (D07)** | mobile 390, web 1440 |
| Components (`components`) | 5 | Dùng chung | theo component |

## Ngôn ngữ thiết kế

Mỗi màu có một nghĩa cố định. Trong code dùng token ở `docs/design-system.md`, không chép mã hex dưới đây.

| Vai trò màu | Mã trên canvas | Dùng cho |
| --- | --- | --- |
| Brand (xanh dương) | #1E40AF | Hành động chính, mục đang chọn, liên kết |
| Accent (cam) | #C2410C | Báo sự cố, số chưa đọc |
| Danger (đỏ) | #B91C1C | Cảnh báo khẩn, quá hạn |
| Success (xanh lá) | #047857 | Hoàn thành, KTV, "Tôi đã an toàn" |
| Violet (tím) | #5B21B6 | AI đề xuất, phân công, sự kiện |
| Ink | #0E1726 | Chữ chính, khối nền tối |
| Muted | #556070 | Chữ phụ |
| Line | #E2E6EC | Viền, đường kẻ |
| Canvas | #F3F5F7 | Nền trang |

- Font Be Vietnam Pro; tiếng Việt có dấu; không emoji.
- Thẻ bo góc 16 px, viền mảnh, nền trắng trên nền xám nhạt.
- Vùng chạm ≥ 44 px; nút chỉ có icon có `aria-label`.
- Trạng thái sự cố = nhãn màu + thanh tiến độ 4 bước.
- Mã phòng theo sơ đồ thật (P.302, P.308); mã thiết bị dạng TB-P302-01.

## Mobile – Sinh viên & Giảng viên

| Màn | File | Nội dung chính |
| --- | --- | --- |
| Đăng nhập | `Login` | Tài khoản trường, chọn vai trò demo |
| Trang chủ | `Main` | Banner cảnh báo, lối tắt, hoạt động sắp tới, phòng gần đây |
| Quét QR | `Scan` | Camera toàn màn, quét gần đây |
| Phòng P.302 sau khi quét | `Room` | Lớp đang diễn ra, điểm danh, báo cáo, thiết bị |
| Báo cáo sự cố | `Report` | Mô tả, ảnh, AI gợi ý loại và mức ưu tiên |
| Báo cáo khi mất mạng | `OfflineQueue` | Hàng đợi trên máy, tự gửi lại |
| Chat theo sự cố | `ChatThread` | Tin hệ thống, điều phối, KTV; đề xuất đổi sang P.308 |
| Báo cáo & yêu cầu của tôi | `Requests` | Tab đang theo dõi / đã đóng, tiến độ, chấm sao |
| Tin nhắn | `ChatList` | Chat theo sự cố, lớp, khoa, sự kiện |
| Thông báo | `Notifications` | Lọc cá nhân, lớp, khoa, khu vực, toàn trường |
| Cảnh báo khẩn cấp | `Emergency` | Màn đỏ, 3 bước, "Tôi đã an toàn" / "Tôi cần hỗ trợ" |
| Cá nhân | `Profile` | Thống kê, hoạt động, cài đặt, đăng xuất |

Luồng demo chính: đăng nhập → quét QR máy chiếu P.302 → báo cáo, AI phân loại → mất mạng thì vào hàng đợi, tự gửi lại → theo dõi trong chat sự cố → nhận cảnh báo khẩn, báo an toàn.

## Web – Sinh viên & Giảng viên

Khung chung: `WebSideNav` bên trái, `WebTopBar` trên cùng, nội dung tối đa 1240 px. Danh sách chat và chat sự cố gộp thành màn Tin nhắn hai khung.

| Màn web | File | Bố cục |
| --- | --- | --- |
| Đăng nhập | `WebLogin` | Chia đôi: giới thiệu trái, form phải |
| Trang chủ | `WebHome` | Banner, lối tắt, sự kiện, IncidentCard đang theo dõi, phòng gần đây |
| Quét QR | `WebScan` | Camera, ô nhập mã, quét gần đây |
| Phòng P.302 | `WebRoom` | Lớp + điểm danh, báo sự cố, thiết bị, sự cố đang mở |
| Báo cáo sự cố | `WebReport` | Form + hộp AI; gửi xong hiện kết quả |
| Hàng đợi offline | `WebOffline` | Công tắc mạng, hàng đợi, giải thích chống gửi trùng |
| Báo cáo & yêu cầu | `WebRequests` | Tab, lưới IncidentCard, chấm sao, bảng lịch sử |
| Tin nhắn & chat sự cố | `WebMessages` | Danh sách trái, cuộc trò chuyện phải; GV xác nhận đổi P.308 |
| Thông báo | `WebNotifications` | Banner khẩn, bộ lọc, danh sách; cột phạm vi nhận tin |
| Cảnh báo khẩn cấp | `WebEmergency` | 3 bước, báo tình trạng, bản đồ lối thoát, diễn biến |
| Cá nhân | `WebProfile` | Hồ sơ + 3 chỉ số, hoạt động, cài đặt |

Co giãn trên canvas: dưới 860 px menu thành thanh ngang, ẩn tìm kiếm; lưới `auto-fit` tối thiểu 420 px. **Code đã chọn khác (D20):** dưới 1024 px dùng TabBar mobile, lưới 2 cột từ 1024 px.

## Mobile – Kỹ thuật viên

| Màn | File | Nội dung chính |
| --- | --- | --- |
| Việc của tôi | `TechTasks` | Sự cố được giao, hạn SLA |
| Chi tiết công việc | `TechTaskDetail` | Nhận việc, quét QR tại phòng để xác nhận có mặt |
| Báo kết quả xử lý | `TechComplete` | Ghi chú khắc phục, ảnh, gửi người báo xác nhận |

Vòng đời phía KTV: ĐÃ PHÂN CÔNG → (Nhận việc) ĐÃ NHẬN → (Quét QR tại chỗ) ĐANG XỬ LÝ → (Báo kết quả) CHỜ XÁC NHẬN → (Người báo xác nhận) HOÀN THÀNH. SLA đếm từ lúc phân công; mỗi bước phát một domain event.

**Bổ sung bản web responsive (D41):** Dưới 1024 px giữ nguyên PWA mobile (`TechNav`); từ 1024 px trở lên dùng chung route qua `MobileShell` (`variant: "tech"`), hiển thị `TechSideNav` + `TechTopBar` (màu nhận diện `success`) và bố cục 2 cột.

## Web Admin

Mọi màn dùng `AdminNav`.

| Màn | File | Dùng để |
| --- | --- | --- |
| Tổng quan vận hành | `Dashboard` | Số liệu tổng hợp, sự cố cần chú ý |
| Quản lý sự cố | `AdminIncidents` | Lọc, chi tiết, xác nhận phân loại AI, chuyển cấp |
| Điều phối nhân viên | `AdminDispatch` | Chọn KTV theo điểm đề xuất |
| Cơ sở vật chất & QR | `AdminFacilities` | Phòng, thiết bị, in QR |
| Thông báo & cảnh báo khẩn | `AdminAlerts` | Soạn thông báo theo phạm vi, phát cảnh báo |
| Cấu hình SLA & danh mục | `AdminSLA` | Thời hạn theo mức ưu tiên, danh mục |
| Tài khoản & phân quyền | `AdminUsers` | Người dùng, vai trò |
| Nhật ký hệ thống | `AdminAudit` | Audit log |

## Hướng phát triển (ngoài phạm vi – D07)

Chỉ làm giao diện trình diễn bằng dữ liệu mẫu, không nối API. Không tách app: mỗi vai trò thấy mục theo permission.

| Vai trò | Màn mobile | Màn web | Permission thêm |
| --- | --- | --- | --- |
| Sinh viên | `Utilities`, `Attendance`, `Events`, `EventDetail`, `Booking`, `LostFound`, `Map`, `Assistant` | `WebUtilities`, `WebAttendance`, `WebEvents`, `WebBooking`, `WebLostFound`, `WebMap`, `WebAssistant` | attendance:check-in, booking:create, event:register, lostfound:post |
| Giảng viên | `LecturerHub`, `AttendanceSession`, `EquipmentLoan`, `LecturerEventCreate` | `WebLecturerHub`, `WebAttendanceSession`, `WebEquipmentLoan`, `WebEventCreate` | attendance:open, equipment:borrow, event:create (lớp/khoa) |
| Kỹ thuật viên | `TechMaintenance`, `TechRoute` | không (KTV chỉ mobile) | maintenance:execute |
| Admin | không | `AdminMaintenance`, `AdminBookings`, `AdminEvents`, `AdminLostFound`, `AdminAttendance` | maintenance:plan, booking:approve, event:approve, lostfound:manage, attendance:report |

- Sự kiện toàn trường phải gửi admin duyệt; sự kiện lớp/khoa thì không.
- Lịch bảo trì nằm chung trong "Việc của tôi" của KTV; tick đủ checklist mới quét QR được.
- Phòng sắp có lớp/sự kiện mà thiết bị hỏng → cả KTV và GV nhận cảnh báo.
- `WebSideNav` thêm `showUtil` (hiện mục Tiện ích, mặc định tắt) và `role` (sv/gv).
- `AdminNav` thêm 2 mục: Đồ thất lạc, Thống kê điểm danh.

## Components

| Component | File | Kích thước | Dùng ở | Thuộc tính | Trong code |
| --- | --- | --- | --- | --- | --- |
| TabBar | `TabBar` | 390 × 96 | Đáy màn mobile SV/GV | mục đang chọn | `components/mobile/shell.tsx` |
| AdminNav | `AdminNav` | 240 × 1060 | Menu trái admin | mục đang chọn | `components/admin/` |
| WebSideNav | `WebSideNav` | 260 × 1000 | Menu trái web SV/GV | `active` (+ `showUtil`, `role` ở future) | `components/web/web-nav.tsx` |
| WebTopBar | `WebTopBar` | 1180 × 88 | Thanh trên web | `heading`, `sub`, `crumb`, `crumbHref` | `components/web/web-nav.tsx` |
| IncidentCard | `IncidentCard` | 560 × 170 | Trang chủ, Phòng, Yêu cầu | `item` | `components/incident-card.tsx` |
