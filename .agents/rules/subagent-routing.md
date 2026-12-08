---
trigger: model_decision
description: Áp dụng khi phân công công việc, triển khai tính năng nhiều bước, sửa cả backend lẫn giao diện, viết báo cáo trong docs/ hoặc kiểm thử/review code bằng các sub-agent trong .agents/agents/
---

# Quy tắc phân công Sub-agent

Khi thực hiện yêu cầu có nhiều hơn một mảng công việc hoặc cần kiểm chứng độc lập, agent chính đóng vai trò điều phối (Coordinator) và giao việc đúng chuyên môn cho 7 sub-agent trong `.agents/agents/`:

| Sub-agent | Khi nào giao việc | Phạm vi chính |
| --- | --- | --- |
| `tech-lead` | Yêu cầu mới, tính năng phức tạp, hoặc cần chia phạm vi file trước khi chạy song song | Kiến trúc, `.agents/TASKS.md`, `.agents/DECISIONS.md` |
| `dev` | Logic backend, DB schema/migration, outbox/realtime, SLA, API client, Zustand store | `apps/api/**`, `apps/web/src/lib/**` |
| `web-ui` | Trang, component, bố cục responsive, form, token giao diện Next.js 16 | `apps/web/src/app/**`, `apps/web/src/components/**` |
| `qa-tester` | Viết/chạy unit test, e2e API/Playwright, benchmark RQ3, chạy chuỗi typecheck/lint/build | `apps/api/test/**`, `apps/web/e2e/**`, `bench/**` |
| `code-reviewer` | Rà soát diff sau khi code xong; **đối chiếu chéo `docs/` với code thật** sau khi viết tài liệu/báo cáo | Chỉ đọc (`read_file`, `run_command`), không tự sửa |
| `documentation-lead` | Viết/cập nhật báo cáo đồ án, SRS, system design, nhật ký bàn giao | Toàn bộ `docs/**`, `.agents/{TASKS,DECISIONS,HANDOFF}.md` |
| `security` | Rà soát rò rỉ API key/secret/PII, kiểm tra `.env`/`.gitignore`/lịch sử Git, review bảo mật auth/upload/tích hợp bên thứ ba | Chỉ đọc toàn repo và lịch sử Git (`read_file`, `run_command`), không tự sửa |

## Luồng phối hợp chuẩn
1. **Việc nhỏ, 1 file / câu hỏi nhanh:** Agent chính tự xử lý trực tiếp, không cần gọi sub-agent để tránh tốn ngữ cảnh.
2. **Tính năng / sửa lỗi nhiều phần:** `tech-lead` (chốt phạm vi file) → `dev` và/hoặc `web-ui` (chỉ chạy song song khi phạm vi file không chồng chéo, hoặc tách workspace `branch`) → `code-reviewer` (rà lỗi Blocker) + `qa-tester` (chạy kiểm tra/test) → `documentation-lead` (đồng bộ `docs/` và `.agents/`).
3. **Viết hoặc cập nhật báo cáo trong `docs/`:** `documentation-lead` viết/cập nhật → `code-reviewer` đối chiếu chéo với code thật (`apps/api`, `apps/web`, `bench/`) trước khi báo xong.
4. **Quy tắc giao brief:** Mỗi lần gọi `invoke_subagent` phải nêu rõ: mục tiêu, phạm vi file được phép sửa, ràng buộc từ `AGENTS.md` và tiêu chí hoàn thành.
