---
trigger: model_decision
description: Áp dụng khi tạo hoặc sửa giao diện trong apps/web (component, trang, màu, chữ, khoảng cách)
---

# Quy tắc giao diện

Nguồn chuẩn: `docs/design-system.md` và `docs/design-tokens.json`. Quy tắc tóm tắt ở `AGENTS.md` mục 6.

Bổ sung khi code:
- Tái sử dụng trước khi tạo mới: `components/ui/button.tsx` (`Button`, `buttonVariants`), `components/ui/primitives.tsx` (`Card`, `Badge`, `Input`, `Textarea`, `Switch`, `ChipGroup`, `UnderlineTabs`, `EmptyState`), `components/incident-bits.tsx` (`PriorityBadge`, `StatusBadge`, `ProgressBar`, `SlaCountdown`).
- Màn mobile: bọc trong `MobileShell`; header dùng `PageHeader`; nút chính đặt trong thanh dính đáy `sticky bottom-0`, `size="lg"`, full width.
- Màn Admin: bọc trong `AdminShell` với `active` đúng mục; khối nội dung dùng `Panel`, chỉ số dùng `Kpi`.
- Mỗi màn dữ liệu phải có trạng thái rỗng (`EmptyState`) và xử lý khi không tìm thấy bản ghi.
- Bảng dữ liệu: bọc `overflow-x-auto`, ô số dùng `tabular-nums`.
- Mọi màn mới phải khớp thiết kế tương ứng trên canvas “DAU Smart Campus – UI Design”; lệch thiết kế thì ghi lý do vào HANDOFF.
