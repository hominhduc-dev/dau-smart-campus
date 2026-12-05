---
trigger: model_decision
description: Áp dụng khi làm phần realtime, offline, hàng đợi, SLA, domain event hoặc backend – các phần chứng minh luận điểm độ tin cậy của đồ án
---

# Quy tắc độ tin cậy

Đây là trọng tâm khi bảo vệ (RQ1, RQ2). Mọi thay đổi ở các phần này phải giữ được tính chất sau:

- **Không mất báo cáo:** báo cáo tạo khi mất mạng lưu trên máy, gửi lại tự động; mỗi báo cáo mang `Idempotency-Key`, server bỏ qua bản trùng.
- **Không mất sự kiện:** domain event ghi cùng transaction với dữ liệu nghiệp vụ (outbox), worker đọc outbox và phát lên BullMQ/Socket.IO; retry có giới hạn, quá giới hạn vào dead-letter queue.
- **Đồng bộ khi kết nối lại:** client gửi mã sự kiện cuối cùng đã nhận, server trả các sự kiện bị lỡ.
- **SLA:** mỗi mốc chuyển cấp là một delayed job, tạo khi phân công và huỷ khi sự cố đổi trạng thái; chỉ tính giờ làm việc.
- **An toàn con người:** cảnh báo khẩn không bao giờ phát tự động từ AI.

Khi thêm hoặc sửa phần này: viết kèm test cho trường hợp lỗi (mất mạng, gửi trùng, worker chết giữa chừng) và ghi vào DECISIONS nếu đổi cơ chế.
