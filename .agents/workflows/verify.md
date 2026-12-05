---
description: Kiểm tra toàn bộ giao diện trước khi báo xong hoặc trước buổi demo
---

1. Chạy chuỗi kiểm tra: `next typegen` → `tsc --noEmit` → `eslint src` → `pnpm build:web`.
2. Chạy `pnpm --filter web start` rồi mở lần lượt ở khung 390×844: `/`, `/home`, `/scan`, `/rooms/p302`, `/report/TB-P302-01`, `/incidents/SC-0128`, `/map`, `/tech/SC-0128`, `/emergency`, `/offline`.
3. Mở ở khung 1440×1000: `/admin`, `/admin/incidents`, `/admin/dispatch`.
4. Đi hết 7 kịch bản demo trong README, mỗi bước kiểm tra trạng thái cập nhật ở màn liên quan.
5. Console trình duyệt không có lỗi hay cảnh báo hydration.
6. Ghi kết quả vào mục “Kiểm tra” của HANDOFF.
