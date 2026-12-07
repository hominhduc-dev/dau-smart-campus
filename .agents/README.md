# .agents – phối hợp giữa các AI agent

| File | Ai đọc | Dùng để |
| --- | --- | --- |
| `../AGENTS.md` | Codex, Antigravity, Claude Code, Cursor… | Quy tắc chung – nguồn chuẩn duy nhất |
| `../CLAUDE.md` | Claude Code | Import `@AGENTS.md` + vài dòng riêng |
| `TASKS.md` | Mọi agent | Bảng việc: ai đang giữ việc gì, phạm vi file |
| `HANDOFF.md` | Mọi agent | Nhật ký bàn giao giữa các phiên |
| `DECISIONS.md` | Mọi agent | Nhật ký quyết định kỹ thuật |
| `rules/*.md` | Antigravity (tự nạp theo `trigger`); agent khác đọc khi liên quan | Quy tắc chuyên sâu theo ngữ cảnh |
| `agents/*.md` | Antigravity (tự nạp thành sub-agent); Claude Code qua lớp mỏng `../.claude/agents/*.md` trỏ về đây | Định nghĩa 6 sub-agent chuyên vai (`tech-lead`, `dev`, `web-ui`, `qa-tester`, `code-reviewer`, `documentation-lead`) – nguồn chuẩn, sửa vai thì sửa ở đây |
| `workflows/*.md` | Antigravity (lệnh `/start-session`, `/end-session`, `/verify`, `/delegate`); agent khác đọc theo chỉ dẫn | Quy trình đầu phiên, cuối phiên, kiểm tra, điều phối sub-agent |

Antigravity mới dùng thư mục `.agents/` (số nhiều) và vẫn đọc `.agent/` cũ. Không tạo song song cả hai.

**Agent mới nhận phần việc còn lại:** đọc `NEXT-PHASES.md` ngay sau `AGENTS.md`.
