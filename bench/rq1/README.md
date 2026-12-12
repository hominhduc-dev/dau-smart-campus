# T19 · RQ1 độ tin cậy

Ba kịch bản trên API và web thật, đối chiếu trực tiếp trong PostgreSQL:

1. **offline-replay**: tạo N báo cáo qua form `/report/p302`. Báo cáo lẻ gửi khi trình duyệt ở trạng thái offline (Playwright), báo cáo chẵn gửi khi API không truy cập được. Sau mỗi báo cáo, trang được tải lại để kiểm chứng hàng đợi IndexedDB tồn tại qua lần mở lại. Khi có mạng trở lại, cứ `RQ1_DROP_EVERY` phản hồi `POST /incidents` thì cắt một phản hồi **sau khi server đã ghi**: client tưởng gửi lỗi và gửi lại cùng `Idempotency-Key`. Kỳ vọng: 0 mất, 0 trùng, hàng đợi rỗng, mã sự cố trên máy khớp server.
2. **idempotency**: M ≥ 20 request đồng thời cùng một khoá → đúng 1 bản ghi.
3. **outbox-restart**: API chạy với `OUTBOX_POLL_MS=0`, tạo sự cố rồi bị kết thúc cưỡng bức. Sự kiện còn trong outbox, tiến trình mới phát lại; client lấy bằng `sync` như `lib/realtime.ts`.

## Chuẩn bị

PostgreSQL chạy trong container `dau-pg` như phần "Bắt đầu" của README gốc, Redis bật bằng `docker compose up -d`. Tạo database riêng rồi nạp schema + seed (không kèm lịch sử 120 ngày, `SEED_HISTORY=0`). Biến `DATABASE_URL` đặt trong phiên được ưu tiên hơn `apps/api/.env`:

```powershell
docker exec dau-pg createdb -U postgres dau_bench_rq
$env:DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/dau_bench_rq'; $env:SEED_HISTORY = '0'
corepack pnpm db:migrate
corepack pnpm db:seed
Remove-Item Env:DATABASE_URL, Env:SEED_HISTORY
corepack pnpm --filter web exec playwright install chromium
```

## Chạy

```powershell
$env:BENCH_DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/dau_bench_rq'
node bench/rq1/run.mjs
```

Script tự mở API (cổng 4317, 4327, 4328; đặt `RATE_LIMIT=off` theo D28 và `DEDUPE_WINDOW_MIN=0` để không gộp báo cáo cùng phòng – mỗi báo cáo là một bản ghi đếm được) và `next dev` trên một bản sao tạm `apps/.bench-rq1-web-*` (cổng 4318), không đụng server dev đang chạy, và tự dọn sau khi xong. Biến tuỳ chọn: `RQ1_OFFLINE_REPORTS` (mặc định 100), `RQ1_DUPLICATE_REQUESTS` (20, tối thiểu 20), `RQ1_DROP_EVERY` (5), `DEMO_PASSWORD` (demo1234). Script từ chối chạy trên `dau_campus`.

## Kết quả và giới hạn

Mỗi lần chạy đạt ghi `results/<thời điểm>.md` và `.csv`; lần không đạt dừng với lỗi và không ghi kết quả.

- Web chạy `next dev` nên Service Worker không đăng ký: không đo Background Sync, việc gửi lại do client làm khi mở lại ứng dụng (`Pwa` → `flushQueue`).
- Thời gian gửi lại chủ yếu là thời gian harness chờ ổn định sau mỗi lần tải trang (2 s/vòng), không phải độ trễ của hệ thống.
- Chưa đo hai relay chạy song song (NFR-04 dựa trên thiết kế `FOR UPDATE SKIP LOCKED`).
