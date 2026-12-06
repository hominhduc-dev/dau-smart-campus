# T15 · RQ2 độ trễ realtime

Mở 50/200/500 client Socket.IO có JWT (tài khoản quản lý), phát lần lượt cảnh báo khẩn đã xác nhận qua `POST /alerts`, đo từng client nhận `alert.emergency` qua transactional outbox.

**Độ trễ đầu-cuối** = lúc client nhận − lúc bắt đầu gửi POST, đo bằng `performance.now()` trong cùng tiến trình nên không bị lệch giờ giữa máy và container PostgreSQL. Con số gồm HTTP, transaction, thời gian chờ vòng quét outbox (`OUTBOX_POLL_MS`, mặc định 200 ms) và phát Socket.IO.

## Chạy

Chuẩn bị database benchmark như `bench/rq1/README.md` (cần seed tài khoản `quantri@dau.edu.vn`).

```powershell
$env:BENCH_DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/dau_bench_rq'
node bench/rq2/run.mjs
```

Script tự mở API riêng ở cổng 4327 (không Redis, không LLM) và tắt khi xong. Biến tuỳ chọn: `RQ2_CLIENTS` (mặc định `50,200,500`), `RQ2_SAMPLES` (30, tối thiểu 10), `RQ2_OUTBOX_POLL_MS` (200), `RQ2_GAP_MS` (300), `RQ2_EVENT_TIMEOUT_MS` (8000), `RQ2_MANAGER_EMAIL`, `DEMO_PASSWORD`.

## Kết quả và giới hạn

Mỗi lần chạy ghi `results/<thời điểm>.md` (bảng p50/p95/p99), `.csv` (từng cảnh báo) và `-deliveries.csv` (từng lượt nhận).

- API, PostgreSQL và client chạy cùng một máy dev, qua loopback: không có độ trễ mạng thật, client cạnh tranh CPU với API. Đây chưa phải phép đo trên máy chủ 2 vCPU như NFR-06; chạy lại sau khi triển khai (T21).
- Một tiến trình API, không Redis adapter; chưa so 1 với 2 instance.
