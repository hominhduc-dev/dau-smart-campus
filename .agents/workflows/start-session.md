---
description: Bắt đầu một phiên làm việc trên DAU Smart Campus – nạp bối cảnh và nhận việc
---

1. Đọc `AGENTS.md` nếu chưa có trong ngữ cảnh.
2. Đọc mục mới nhất trong `.agents/HANDOFF.md` và toàn bộ `.agents/TASKS.md`.
3. Chạy `git status` và `git log --oneline -5`. Nếu có thay đổi chưa commit không phải của bạn, dừng lại và hỏi chủ dự án.
4. Chọn task:
   - Chủ dự án đã chỉ định task → dùng task đó.
   - Chưa chỉ định → đề xuất task `chờ` có ID nhỏ nhất và hỏi xác nhận.
5. Nhận task: trong `TASKS.md` điền `Agent`, `Nhánh`, đổi trạng thái thành `đang làm`.
6. Tạo nhánh: `git switch -c <agent>/<loại>/<mô-tả-ngắn>`.
7. Đọc các file trong “Phạm vi file” của task và tài liệu liên quan (`docs/design-system.md` cho giao diện, `apps/web/node_modules/next/dist/docs/` cho API Next.js).
8. Nêu kế hoạch 3–6 bước cho chủ dự án trước khi sửa code.
