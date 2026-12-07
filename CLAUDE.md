@AGENTS.md

## Riêng cho Claude Code

- Đầu phiên làm theo `.agents/workflows/start-session.md`, cuối phiên theo `.agents/workflows/end-session.md`.
- Dùng plan mode trước khi sửa `apps/web/src/lib/store.ts`, `lib/dispatch.ts` hoặc `next.config.ts`.
- Đọc tài liệu Next.js đi kèm ở `apps/web/node_modules/next/dist/docs/` thay vì dựa vào trí nhớ.
- Không thêm dòng ghi công Claude vào commit/PR (xem AGENTS.md mục 8).
- Sub-agent: 6 vai trong `.claude/agents/` (`tech-lead`, `dev`, `web-ui`, `qa-tester`, `code-reviewer`, `documentation-lead`) là lớp mỏng trỏ về `.agents/agents/<vai>.md` – sửa vai thì sửa ở `.agents/agents/`. Việc nhiều phần (tính năng, sửa lỗi đụng cả backend lẫn giao diện, báo cáo trong `docs/`) giao theo `.agents/rules/subagent-routing.md`; việc nhỏ, một file, câu hỏi nhanh thì tự làm. Agent chính giữ việc commit, gộp nhánh và báo cáo cho chủ dự án.
