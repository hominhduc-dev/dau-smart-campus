# Nhật ký bàn giao

Mỗi phiên làm việc **thêm một mục mới lên đầu** (mới nhất ở trên). Giữ tối đa 10 mục; mục cũ hơn chuyển sang `.agents/archive/HANDOFF-<năm>.md`.

## Mẫu

```
## YYYY-MM-DD HH:mm · <agent> · <task ID>
**Đã làm:** 1–3 gạch đầu dòng, kèm commit/nhánh.
**Kiểm tra:** lệnh đã chạy và kết quả (tsc / eslint / build / test).
**Dở dang:** việc chưa xong, file đang sửa dở.
**Tiếp theo:** bước cụ thể + lệnh để bắt đầu.
**Câu hỏi cho chủ dự án:** (nếu có)
```

---

## 2026-12-05 16:40 · claude · T01

**Đã làm:**
- Dựng monorepo pnpm + `apps/web` (Next.js 16.5, Tailwind 4, Cache Components).
- 15 màn mobile (SV/GV + KTV), Admin: tổng quan, quản lý sự cố, điều phối; 5 màn Admin còn lại là khung chờ.
- README, `docs/design-system.md`, `docs/design-tokens.json`, bộ file phối hợp agent (`AGENTS.md`, `CLAUDE.md`, `.agents/`).

**Kiểm tra:** `next typegen`, `tsc --noEmit`, `eslint src`, `next build` đều qua; Playwright click thử luồng báo cáo, KTV, offline, điều phối – không lỗi console.

**Dở dang:** không.

**Tiếp theo:** nhận T02 (Cấu hình SLA) hoặc T07 (PWA). Thiết kế các màn Admin còn lại có trên canvas “DAU Smart Campus – UI Design”.

**Câu hỏi cho chủ dự án:** chọn T08/T09 (backend) bắt đầu khi nào?
