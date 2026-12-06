# DAU Smart Campus – Design System

Phiên bản 1.0 · cập nhật 05/12/2026

Tài liệu này là nguồn chuẩn về màu, chữ, khoảng cách và component cho cả **Mobile PWA** (sinh viên, giảng viên, kỹ thuật viên) và **Web Admin** (ban quản lý).
Token máy đọc được nằm ở [`design-tokens.json`](./design-tokens.json); token đang dùng trong code nằm ở `apps/web/src/app/globals.css` (khối `@theme` của Tailwind 4).
Bản thiết kế trực quan: canvas “DAU Smart Campus – UI Design”.

## 1. Nguyên tắc

1. **Báo sự cố trong 3 chạm.** Quét QR → kiểm tra vị trí tự điền → Gửi. Mọi màn khác phục vụ việc theo dõi.
2. **Màu mang nghĩa, không trang trí.** Xanh navy = hành động thường; cam = báo sự cố; đỏ = khẩn cấp/quá hạn; xanh lá = hoàn thành. Không dùng một màu cho hai nghĩa.
3. **Trạng thái luôn nhìn thấy.** Mất mạng, đang kết nối lại, chờ xác nhận, quá hạn SLA đều có banner hoặc nhãn riêng – đây là cách giao diện thể hiện độ tin cậy của hệ thống.
4. **Một tay, ngoài trời.** Vùng chạm ≥ 44 px, nút chính ở đáy màn hình, chữ thân ≥ 13 px.
5. **Tiếng Việt đủ dấu.** Font Be Vietnam Pro, không viết hoa toàn bộ câu dài (chỉ nhãn ngắn như “CẢNH BÁO KHẨN”).

## 2. Màu sắc

### 2.1 Nền tảng

| Token | Hex | Dùng cho |
| --- | --- | --- |
| `ink` | `#0E1726` | Chữ chính, nền header tối, menu Admin |
| `muted` | `#556070` | Chữ phụ, nhãn, thời gian |
| `subtle` | `#8A94A6` | **Chỉ** icon phụ, placeholder – không dùng cho chữ cần đọc (tương phản 3,1:1) |
| `line` | `#E2E6EC` | Viền card, đường kẻ |
| `line-strong` | `#D5DBE3` | Viền ô nhập, chip chưa chọn |
| `canvas` | `#F3F5F7` | Nền trang |
| `white` | `#FFFFFF` | Nền card, thanh điều hướng |

### 2.2 Ngữ nghĩa

| Vai trò | Màu đậm | Nền nhạt | Chữ trên nền nhạt | Dùng cho |
| --- | --- | --- | --- | --- |
| Brand | `brand #1E40AF` | `brand-soft #E6ECFA` | `brand-ink #1E3A8A` | Nút chính, link, tab đang chọn, trạng thái “Mới” |
| Báo sự cố | `accent #C2410C` | `accent-soft #FDECE4` | `accent-ink #9A3412` | Nút “Báo sự cố”, ưu tiên Cao, badge số chưa đọc |
| Cảnh báo | — | `warn-soft #FEF3E2` | `warn-ink #92400E` | Đang xử lý, ưu tiên Trung bình, thông báo khu vực |
| Hoàn thành | `success #047857` | `success-soft #DCFCE7` | `success-ink #14532D` | Hoàn thành, chờ xác nhận, nút của kỹ thuật viên |
| Khẩn cấp | `danger #B91C1C` / `danger-strong #991B1B` | `danger-soft #FDE2E2` | `danger-strong` | Cảnh báo khẩn, quá hạn SLA, ưu tiên Khẩn cấp, đăng xuất |
| AI / phân công | `violet #5B21B6` | `violet-soft #EDE9FB` | `violet` | Kết quả AI, trạng thái “Đã phân công”, báo cáo trùng |

Logo trường (đỏ) chỉ xuất hiện ở logo, **không** dùng làm màu giao diện để không lẫn với màu khẩn cấp.

### 2.3 Tương phản đã kiểm tra (WCAG 2.1)

| Chữ / nền | Tỷ lệ | Đạt |
| --- | --- | --- |
| `ink` / trắng | 17,96 : 1 | AAA |
| `muted` / trắng | 6,38 : 1 | AA |
| `muted` / `canvas` | 5,83 : 1 | AA |
| trắng / `brand` | 8,72 : 1 | AAA |
| trắng / `accent` | 5,18 : 1 | AA |
| trắng / `success` | 5,48 : 1 | AA |
| trắng / `danger` | 6,47 : 1 | AA |
| `brand-ink` / `brand-soft` | 8,75 : 1 | AAA |
| `accent-ink` / `accent-soft` | 6,37 : 1 | AA |
| `warn-ink` / `warn-soft` | 6,46 : 1 | AA |
| `success-ink` / `success-soft` | 8,30 : 1 | AAA |
| `danger-strong` / `danger-soft` | 6,79 : 1 | AA |
| `violet` / `violet-soft` | 7,55 : 1 | AAA |
| `subtle` / trắng | 3,06 : 1 | Chỉ đạt cho icon và chữ ≥ 24 px |

## 3. Chữ

Font: **Be Vietnam Pro** (400, 500, 600, 700, 800 cho màn khẩn cấp), nạp qua `@fontsource/be-vietnam-pro` để không phụ thuộc mạng khi build.
Số liệu và đồng hồ SLA dùng `tabular-nums` để chữ số không nhảy.

| Cấp | Cỡ / độ đậm | Dùng cho |
| --- | --- | --- |
| Display | 28–32 px / 700–800 | Mã phòng (P.302), tiêu đề cảnh báo khẩn |
| H1 mobile | 24 px / 700, letter-spacing −0,02em | Tiêu đề trang chủ, Thông báo |
| H1 Admin | 26 px / 700 | Tiêu đề trang Admin |
| H2 | 15 px / 700 | Tiêu đề khối, panel |
| Header trang | 17 px / 700 | Thanh header mobile |
| Body | 13,5–14,5 px / 400–600 | Nội dung card, tin nhắn |
| Caption | 12–12,5 px / 400–600 | Thời gian, mã sự cố, chú thích |
| Label nhỏ | 11–11,5 px / 600 | Badge, tab bar |

## 4. Khoảng cách, bo góc, đổ bóng

- **Lưới 4 px.** Khoảng cách thường dùng: 4, 8, 10, 12, 16, 20, 24 px. Lề màn hình mobile 16–20 px; nội dung Admin 32 px.
- **Bo góc:** control 12 px (`rounded-control`), card 16 px (`rounded-card`), sheet đáy 20–24 px, badge tròn (pill) hoặc 6 px cho mức ưu tiên.
- **Đổ bóng** chỉ cho phần nổi: nút Quét QR `0 8px 20px rgba(30,64,175,.3)`, bottom sheet `0 -6px 20px rgba(14,23,38,.08)`, card nổi trên header tối `0 10px 24px rgba(14,23,38,.08)`. Card thường dùng viền, không bóng.

## 5. Icon

Bộ **lucide-react**, nét 1,8 px, cỡ 18–22 px (26 px cho nút Quét QR). Icon đi kèm chữ thì `aria-hidden`; nút chỉ có icon phải có `aria-label`. Không dùng emoji trong giao diện.

## 6. Component

Mã nguồn: `apps/web/src/components/`.

### 6.1 Button – `components/ui/button.tsx`

| Variant | Khi nào |
| --- | --- |
| `primary` | Hành động chính thông thường (Đăng nhập, Phân công) |
| `accent` | Báo sự cố – duy nhất một nút cam trên mỗi màn |
| `success` | Hành động của kỹ thuật viên, xác nhận hoàn thành |
| `danger` | Hành động khẩn cấp, xem sự cố đang nguy hiểm |
| `dark` | Điều hướng kết thúc luồng (Về trang chủ) |
| `outline` / `ghost` / `soft` | Hành động phụ |

Kích thước: `sm` 36 px (vùng chạm vẫn 44 px nhờ `hit-44`) · `md` 44 px · `lg` 52 px · `icon` 44×44. Nút ở đáy màn hình mobile luôn `lg`, full width.
Dùng `buttonVariants()` cho `<Link>` để giữ đúng thẻ ngữ nghĩa.

### 6.2 Badge trạng thái & ưu tiên – `components/incident-bits.tsx`

| Trạng thái sự cố | Nhãn | Tone |
| --- | --- | --- |
| `NEW` | Mới | brand |
| `ASSIGNED` / `ACCEPTED` | Đã phân công / KTV đã nhận | violet |
| `IN_PROGRESS` | Đang xử lý | warn |
| `ON_HOLD` | Tạm hoãn | neutral |
| `AWAITING_CONFIRMATION` | Chờ xác nhận | success |
| `RESOLVED` | Hoàn thành | success |
| `OVERDUE` | Quá hạn | đỏ đặc |

| Ưu tiên | Nhãn | Tone | SLA mặc định |
| --- | --- | --- | --- |
| `EMERGENCY` | Khẩn cấp | đỏ đặc | 30 phút |
| `HIGH` | Cao | accent | 4 giờ |
| `MEDIUM` | Trung bình | warn | 24 giờ |
| `LOW` | Thấp | neutral | 72 giờ |

Trạng thái dùng badge **tròn**, ưu tiên dùng badge **góc vuông 6 px** để phân biệt khi đứng cạnh nhau.

### 6.3 Thanh tiến trình sự cố – `ProgressBar`

4 đoạn: Tiếp nhận · Phân công · Xử lý · Xác nhận. Đoạn đã qua xanh lá, đoạn hiện tại cam (đỏ nếu quá hạn), đoạn chưa tới xám.

### 6.4 Đồng hồ SLA – `SlaCountdown`

“Còn h:mm” khi chưa tới hạn; dưới 45 phút chữ đậm cam; quá hạn chữ đỏ “Quá hạn …”. Đồng hồ chỉ chạy trong `useEffect` (không gọi `Date.now()` khi render).

### 6.5 Card, ô nhập, chip, tab – `components/ui/primitives.tsx`

- **Card:** nền trắng, viền `line`, bo 16 px, đệm 14–16 px.
- **Input:** cao 48 px (44 px trong form dày), viền `line-strong`, focus viền `brand` 2 px. Lỗi hiển thị dưới ô, chữ `danger` 12 px, kèm `aria-invalid`.
- **ChipGroup:** bộ lọc một lựa chọn, chip chọn nền `ink` chữ trắng; cuộn ngang trên mobile.
- **UnderlineTabs:** tab có gạch chân 2 px; màu `brand` (người dùng) hoặc `success` (kỹ thuật viên).
- **Switch:** 48×28 px, có `role="switch"` và `aria-checked`.
- **EmptyState:** tiêu đề + 1 câu gợi ý việc nên làm, không để trống trắng.

### 6.6 Điều hướng

- **TabBar (SV/GV):** Trang chủ · Sự cố · [Quét QR nổi giữa] · Thông báo · Cá nhân. Cao 80 px, nút QR 60×60 nền `brand`.
- **TechNav (KTV):** Việc của tôi · [Quét QR nền `success`] · Trao đổi.
- **AdminShell:** menu trái nền `ink` rộng 220–260 px; trên màn hẹp menu xếp lên trên nội dung.
- Trang tự truyền `active` cho thanh điều hướng (không dùng `usePathname` – yêu cầu của Cache Components).

### 6.7 Banner trạng thái hệ thống – `ConnectionBanner`

| Trạng thái | Nền | Nội dung |
| --- | --- | --- |
| Ngoại tuyến | `#334155` | “Đang ngoại tuyến · n báo cáo chờ gửi” + link Xem |
| Đang kết nối lại | `brand` + icon quay | “Đồng bộ các cập nhật bị lỡ…” |
| Cảnh báo khẩn | `danger` | Banner đỏ đầu trang chủ, chạm để mở màn khẩn cấp |

## 7. Mẫu màn hình

| Mẫu | Cấu trúc |
| --- | --- |
| Mobile chuẩn | `MobileShell` (rộng tối đa `--app-w`: 430 px trên điện thoại, 640 px từ 768 px trở lên) → `PageHeader` (nút quay lại 44 px) → nội dung → thanh hành động dính đáy |
| Màn sau khi quét QR | Header tối `ink` với mã phòng cỡ Display → card nổi chứa nút “Báo sự cố” |
| Form báo cáo | Vị trí tự điền (nền `brand-soft`) → cảnh báo trùng (nền tím) → ảnh → loại → tiêu đề/mô tả → đánh giá sơ bộ → nút gửi đáy |
| Kết quả hành động | Icon tròn 64 px (xanh lá thành công, cam khi vào hàng đợi) → tiêu đề → 1 câu giải thích → 2 nút |
| Khẩn cấp | Toàn màn nền `danger-strong`, chữ trắng, bước hướng dẫn đánh số, nút trắng “Tôi đã an toàn” cao 56 px |
| Admin | Tiêu đề + mô tả + hành động phải → KPI (lưới auto-fit 200 px) → panel 3:2 |

## 8. Trạng thái phải thiết kế cho mỗi màn dữ liệu

Đang tải (skeleton cùng kích thước card) · Rỗng (`EmptyState`) · Lỗi API (thẻ đỏ nhạt + nút Thử lại) · Ngoại tuyến (`ConnectionBanner`) · Không có quyền (chuyển về trang đúng vai trò).

## 9. Khả năng truy cập

- Mọi phần tử bấm được là `<button>` hoặc `<a>`, không gắn `onClick` lên `div`.
- Vùng chạm ≥ 44×44 px; khoảng cách giữa hai vùng chạm ≥ 8 px.
- Phần tử bấm được nhỏ hơn 44 px vì bố cục (chip, nút trong bảng, nút +/−) thêm class `hit-44` (`globals.css`, cần `relative`/`absolute`): mở rộng vùng chạm bằng `::before` mà không đổi kích thước hiển thị.
- Không truyền đạt thông tin chỉ bằng màu: badge luôn có chữ, phòng có sự cố trên sơ đồ có cả viền đậm.
- Ô nhập có `<label>`; nhãn ẩn dùng `sr-only`.
- `lang="vi"` ở thẻ `<html>`.

## 10. Không nên

- Dùng màu cam hoặc đỏ cho nút thường.
- Đặt hai nút chính cùng cấp ở đáy màn hình.
- Viết số liệu không có đơn vị (“3,2” → “3,2 giờ”).
- Dùng dấu chấm thập phân kiểu Anh trong giao diện tiếng Việt (dùng “0,86”, không dùng “0.86”).

## Responsive

| Khổ | Màn SV/GV/KTV | Web Admin |
| --- | --- | --- |
| < 768 px | Đúng thiết kế điện thoại, khung 430 px | Thanh trên cùng + menu ngăn kéo (Esc hoặc chạm nền để đóng), bảng cuộn ngang |
| 768–1023 px | Khung giãn tới 640 px, căn giữa | Như trên, nội dung chia cột theo `flex-wrap` |
| ≥ 1024 px | Bản web (D31): `WebSideNav` 248 px + `WebTopBar` + nội dung tối đa 1240 px chia cột. KTV, màn trình diễn và Cảnh báo khẩn vẫn là khung 640 px / toàn màn | Menu trái cố định 260 px (đúng thiết kế desktop) |

- Không dùng bề rộng cố định cho khung mobile – dùng `max-w-(--app-w)`; phần tử `fixed` (tab bar, FAB) căn theo `--app-w`.
- Bảng Admin luôn bọc trong `Table` (có `overflow-x-auto`). Hàng nhiều thành phần dùng `flex-wrap` để xuống dòng trên điện thoại.
- Bản web SV/GV bật bằng prop `web` của `MobileShell` (canvas trang "Web – Sinh viên & Giảng viên"). Dưới 1024 px trang giữ nguyên bản mobile; `PageHeader` tự ẩn từ 1024 px vì `WebTopBar` đã có tiêu đề và đường quay lại.
- Kiểm tra: `scripts/check-responsive.mjs` đo tràn ngang mọi route ở 360/768/1024/1440 px.
