# docs/design – Thiết kế giao diện cho agent

Bản sao canvas "DAU Smart Campus – UI Design" để agent (Claude Code, Codex…) đọc khi dựng giao diện. **Chỉ là tài liệu tham khảo, không phải code chạy:** không import, không build, không sửa ở đây.

| File | Nội dung |
| --- | --- |
| `ui-spec.md` | Mô tả tổng quan: trang nào, màn nào cho vai trò nào, component dùng chung, cách co giãn, permission |
| `canvas/canvas.json` | Danh sách artboard: tên tiếng Việt, trang (`mobile`, `web`, `tech`, `admin`, `future`, `components`), kích thước, ghi chú |
| `canvas/*.dc.html` | Từng màn / component (64 màn + 5 component). Đọc như HTML tĩnh: bố cục, chữ, màu, khoảng cách; phần `<script type="text/x-dc">` cuối file là dữ liệu mẫu và tương tác |

## Cách dùng

1. Đọc `AGENTS.md`, `ui-spec.md`, `docs/design-system.md` trước.
2. Mỗi việc chỉ đọc file của màn cần làm + component nó dùng (`<dc-import name="WebSideNav">` → `canvas/WebSideNav.dc.html`).
3. Dựng lại bằng component và token có sẵn trong `apps/web` (`MobileShell` với prop `web`, `WebSideNav`, `IncidentCard`…). **Không** chép mã hex hay inline style từ file canvas – dùng token Tailwind (`bg-brand`, `text-muted`…).
4. Màn ở trang `future` (Hướng phát triển) là các phân hệ mở rộng; theo D34 chúng đã có backend thật trong `apps/api`. Dựng màn mới thì gọi API qua `lib/api.ts` khi đặt `NEXT_PUBLIC_API_URL`, chỉ dùng dữ liệu mẫu ở chế độ giả lập (D14). Riêng màn dẫn đường KTV (`/tech/[id]/navigate`) vẫn đọc dữ liệu mẫu.
5. Code đã chọn khác canvas ở vài chỗ (D20): dưới 1024 px dùng TabBar mobile thay cho menu ngang 860 px; lưới cố định 2 cột từ 1024 px. Giữ như code, không đổi theo canvas.

## Nguồn và cập nhật

- Canvas gốc: https://claude.ai/artifact/P5bHPetQSZhJaoaJ2SAWVA (phiên bản `1796497513-7d3c`, lấy ngày 2026-12-07).
- Mã số sinh viên mẫu trong `WebAttendanceSession.dc.html` đã đổi thành `SV-DEMO-xxx`; tên, email trong canvas đều là dữ liệu giả.
- Canvas đổi thì chép lại thư mục `canvas/` và cập nhật dòng phiên bản ở trên.
