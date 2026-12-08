---
description: Phân công và điều phối một task lớn qua đội ngũ 7 sub-agent (tech-lead, dev, web-ui, code-reviewer, qa-tester, documentation-lead, security)
---

1. Đọc `.agents/HANDOFF.md` và `.agents/TASKS.md` để nắm ngữ cảnh và tránh trùng phạm vi file.
2. Gọi `tech-lead` phân tích yêu cầu, đối chiếu `docs/srs.md` / `docs/system-design.md`, chốt kế hoạch và chia phạm vi file không chồng chéo cho từng sub-agent.
3. Thực thi theo phạm vi đã chốt:
   - Backend / `apps/web/src/lib/**` → giao `dev`.
   - Giao diện `apps/web/src/{app,components}/**` → giao `web-ui`.
   - Tài liệu / báo cáo `docs/**` → giao `documentation-lead`.
   - Nếu chạy song song mà có nguy cơ đụng chung file, dùng workspace tách (`branch`) hoặc chạy tuần tự.
4. Sau khi hoàn thành phần code hoặc docs:
   - Gọi `code-reviewer` rà soát diff theo `AGENTS.md` (hoặc đối chiếu chéo `docs/` với code thật nếu là việc tài liệu).
   - Gọi `security` rà soát bảo mật/rò rỉ API key khi thay đổi chạm đến auth, `.env*`, uploads, tích hợp bên thứ ba hoặc trước khi push/deploy.
   - Gọi `qa-tester` chạy test và bộ lệnh kiểm tra (`typegen → tsc → eslint → build` cho web; `typecheck → test → build` cho API).
5. Nếu có lỗi `[Blocker]` hoặc test fail, chuyển lại đúng sub-agent phụ trách sửa rồi kiểm tra lại.
6. Cuối cùng gọi `documentation-lead` cập nhật đồng bộ `docs/` (nếu đổi hành vi), `.agents/TASKS.md`, `.agents/DECISIONS.md` (nếu có) và thêm mục mới lên đầu `.agents/HANDOFF.md`.
