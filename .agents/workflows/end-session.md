---
description: Kết thúc phiên làm việc – kiểm tra, commit, cập nhật bảng việc và bàn giao
---

1. Chạy kiểm tra (dừng và sửa nếu có lỗi):
   - `pnpm --filter web exec next typegen`
   - `pnpm --filter web exec tsc --noEmit`
   - `pnpm --filter web exec eslint src`
   - `pnpm build:web`
2. Rà lại diff: chỉ chứa thay đổi thuộc task; không có `.env`, khoá, dữ liệu cá nhân thật, `console.log` thừa.
3. Commit theo Conventional Commits tiếng Việt, **không** thêm `Co-Authored-By` hay dòng ghi công AI.
4. Cập nhật `.agents/TASKS.md`: trạng thái `review` (chờ chủ dự án xem) hoặc `tạm dừng` (còn dở); thêm task mới nếu phát sinh việc.
5. Nếu có quyết định kỹ thuật, thêm mục vào `.agents/DECISIONS.md`.
6. Thêm mục mới lên đầu `.agents/HANDOFF.md` theo mẫu: đã làm, kiểm tra, dở dang, tiếp theo, câu hỏi.
7. Commit riêng các file `.agents/` với message `chore(agents): bàn giao <task ID>`.
8. Báo chủ dự án: nhánh, commit, kết quả kiểm tra, việc tiếp theo. Chỉ push khi chủ dự án yêu cầu.
