# Nhật ký quyết định kỹ thuật

Ghi mọi quyết định ảnh hưởng tới agent khác hoặc báo cáo đồ án. Mới nhất ở trên. Mỗi mục 3–5 dòng.

```
## D<số> · YYYY-MM-DD · <tiêu đề> · <agent>
**Bối cảnh:** vì sao phải quyết định.
**Quyết định:** chọn gì.
**Hệ quả:** điều agent khác phải theo.
```

---

## D47 · 2026-12-24 · Bỏ dữ liệu viết cứng ở chế độ API, thêm `GET /categories/public` · claude
**Bối cảnh:** Rà giao diện chạy API thật còn hiện dữ liệu giả lập: lớp học + nút điểm danh ở trang phòng P.302, tên thiết bị và "hỏng 5 lần/90 ngày" ở màn KTV, "Quét gần đây" cố định, tìm kiếm chỉ 8 phòng, danh mục lấy từ `mock-data` (quản lý sửa ở màn SLA thì màn khác không đổi), ghép cặp AI đồ thất lạc, hội thoại mẫu của trợ lý.
**Quyết định:** Chế độ API chỉ hiện dữ liệu thật hoặc trạng thái trống. Thêm `GET /categories/public` (công khai, không có số liệu sự cố) + kho `lib/categories.ts` nạp bởi `<CategoriesSync />`; hook `lib/equipment-info.ts` (`GET /equipment/:code`); lịch sử quét `lib/scan-history.ts` (localStorage, chỉ đường dẫn). Phân hệ ngoài phạm vi không có backend tương ứng (ghép cặp AI, tồn kho mượn thiết bị, checklist bảo trì, biểu đồ theo tuần) thì ẩn/để trống hoặc dùng số liệu API gần nhất (tỷ lệ theo môn).
**Hệ quả:** Màn mới cần tên/tổ danh mục dùng `categoryOf`/`useCategories` từ `lib/categories.ts`, không import `CATEGORIES`/`categoryByCode` từ `mock-data`. Chế độ giả lập giữ nguyên dữ liệu trình diễn.

## D46 · 2026-12-16 · Cầu nối realtime TanStack Query và `audienceRoles` cho 6 phân hệ mở rộng · antigravity
**Bối cảnh:** Backend đã có `outbox_events` cho nhiều phân hệ mở rộng nhưng thiếu phân phối theo vai trò (KTV không nhận `maintenance.*`, GV không nhận `attendance.checked_in`), thiếu sự kiện cho thao tác huỷ đặt phòng / giải quyết đồ thất lạc / đóng-mở phiên điểm danh, và `remote.applyEvents` trên Web chưa invalidate cache TanStack Query khiến màn hình thứ 2 phải F5.
**Quyết định:** Bổ sung `payload.audienceRoles` trong `audienceOf` và `EventsGateway#sync` (`realtime.module.ts`); bổ sung sự kiện outbox còn thiếu (`booking.cancelled`, `event.unregistered`, `event.checked_in`, `attendance.session_updated`, `lost_found.resolved`, `campus.loan_created`) cùng `audienceIds`/`audienceRoles`/`broadcast` phù hợp; tạo `apps/web/src/lib/query-bridge.ts` đăng ký `QueryClient` tại `providers.tsx` và gọi `invalidateForEvents` trong `remote.applyEvents` cho mọi sự kiện realtime / đồng bộ bù.
**Hệ quả:** Đặt phòng, Sự kiện, Điểm danh QR, Đồ thất lạc, Bảo trì định kỳ và các thẻ thống kê/nhật ký quản trị tự cập nhật tức thì (< 2 giây) không cần F5; giữ nguyên tính riêng tư của `booking.*` (chỉ Quản lý + người đặt nhận). Khi thêm query mới trên Web, đối chiếu tiền tố `PREFIX_KEYS` trong `lib/query-bridge.ts`.

---

## D45 · 2026-12-12 · Service Worker bản dev không cache-first mã của `next dev` · claude
**Bối cảnh:** bật Web Push ở bản dev là `lib/push.ts` đăng ký `sw.js`; SW cache-first `/_next/static`, mà `next dev` giữ nguyên tên file khi sửa mã → Chrome chạy mã cũ (người dùng chưa báo an toàn vẫn về được trang chủ vì mã trước D44).
**Quyết định:** bản dev đăng ký `/sw.js?dev=1`; SW thấy `dev` thì network-first cho `/_next/` (vẫn lưu cache để dùng khi mất mạng). Bản build giữ cache-first. Nâng `VERSION` lên v7 để xoá cache cũ.
**Hệ quả:** máy đã cài SW cũ tự sửa sau 1–2 lần tải lại. Sửa chiến lược cache trong `sw.js` phải giữ nhánh `DEV`.

---

## D44 · 2026-12-12 · Khoá ứng dụng ở màn cảnh báo khẩn tới khi báo an toàn · claude
**Bối cảnh:** D42 chỉ tự mở `/emergency` một lần, người nhận thu nhỏ là dùng app bình thường mà chưa báo an toàn; chủ dự án muốn bắt buộc xác nhận.
**Quyết định:** `useEmergencyLock` = chế độ API + đã đăng nhập + không phải Quản lý + có cảnh báo khẩn hiệu lực + chưa `SAFE`. Khi khoá, `EmergencyTakeover` kiểm tra `window.location` mỗi 300 ms và khi `popstate`, ngoài `/emergency`, `/map`, `/offline` thì `router.replace("/emergency")` (không dùng `usePathname` theo quy tắc repo). Bỏ nút thu nhỏ; "Tôi cần hỗ trợ" không mở khoá, nút "Tôi đã an toàn" vẫn còn sau đó.
**Hệ quả:** thay cơ chế "mỗi cảnh báo tự mở một lần" của D42 (bỏ `sessionStorage`). Web chỉ theo dõi một cảnh báo khẩn hiệu lực mới nhất: báo an toàn cảnh báo mới nhất là mở khoá dù cảnh báo cũ hơn còn hiệu lực chưa phản hồi.

---

## D43 · 2026-12-12 · Mức "Nghiêm trọng – sơ tán" là cảnh báo khẩn ở mọi loại thông báo · claude
**Bối cảnh:** chủ dự án nhiều lần phát thông báo loại "Toàn trường"/"Theo khu vực" mức "Nghiêm trọng – sơ tán" và mong người nhận thấy toàn màn hình; trước đây chỉ loại `EMERGENCY` mới là cảnh báo khẩn.
**Quyết định:** cảnh báo khẩn = loại `EMERGENCY` **hoặc** mức `CRITICAL` (`isEmergencyAlert` ở `alerts.module.ts` và `lib/api.ts`): bắt buộc `confirm`, `requireAck`, lưu `confirmedBy`, phát `alert.emergency` (toàn màn hình, Web Push khẩn). Phạm vi người nhận vẫn theo loại (toàn trường, khu vực, cá nhân…). Web chỉ coi CRITICAL là khẩn khi có người xác nhận – thông báo CRITICAL phát trước D43 không bật lại toàn màn hình.
**Hệ quả:** client gửi `level: "CRITICAL"` thiếu `confirm: true` bị 400. Muốn thông báo thường thì chọn mức "Cảnh báo" hoặc "Thông tin".

---

## D42 · 2026-12-11 · Cảnh báo khẩn tự mở toàn màn hình, khoá VAPID cố định · claude
**Bối cảnh:** cảnh báo khẩn chỉ hiện băng đỏ ở Thông báo; Web Push hỏng vì API sinh khoá VAPID mới mỗi lần khởi động và trình duyệt giữ đăng ký gắn khoá cũ.
**Quyết định:** `EmergencyTakeover` (gắn ở `providers.tsx`) tự chuyển SV/GV/KTV sang `/emergency` một lần cho mỗi cảnh báo chưa phản hồi (nhớ trong `sessionStorage`), chỉ ở chế độ API, không áp dụng cho Quản lý. Khoá VAPID bắt buộc cố định ở mọi môi trường có Web Push; đăng ký bị từ chối 401/403 bị xoá; web tự đăng ký lại khi khoá máy chủ đổi.
**Hệ quả:** đổi khoá VAPID trên máy chủ sẽ làm mọi đăng ký cũ hỏng tới khi người dùng mở lại app. Không tự chuyển trang trong chế độ giả lập.

## D41 · 2026-12-09 · Bản web responsive cho Kỹ thuật viên dùng chung route PWA · antigravity
**Bối cảnh:** Giao diện KTV trước đây chỉ có khung mobile (`430–640 px`) và `TechNav` đáy màn; cần trải nghiệm responsive website đầy đủ trên máy tính (`≥ 1024 px`) dựa trên cùng các route PWA hiện có.
**Quyết định:** Mở rộng `MobileShell` (`web.variant = "tech"` hoặc `role === "TECHNICIAN"`): dưới `1024 px` giữ nguyên PWA mobile (`TechNav`), từ `1024 px` trở lên hiện `TechSideNav` + `TechTopBar` (màu nhận diện `success`), đồng bộ trạng thái ca trực (`techOnShift` trong `lib/store.ts`), nâng cấp bố cục lưới 2 cột cho `/tech`, `/tech/[id]`, `/tech/[id]/complete`, `/tech/[id]/navigate`, `/tech/maintenance` và các màn dùng chung (`/incidents`, `/incidents/[id]`, `/messages`, `/notifications`, `/scan`, `/map`) mà không nhân đôi nút thao tác trong DOM.
**Hệ quả:** Màn mới dành cho KTV truyền `web={{ variant: "tech", ... }}` cho `MobileShell`; kiểm thử E2E mobile (`scripts/e2e-tech.mjs`) và `scripts/check-responsive.mjs` tiếp tục chạy trên cùng bộ route.

## D40 · 2026-12-08 · Bản Word là nguồn chuẩn của báo cáo, bỏ dựng lại từ report.md · claude
**Bối cảnh:** báo cáo đã chuyển sang mẫu PL02_A/PL03_B bằng các bước sửa trực tiếp trên docx (bìa, trang nhận xét, section, đánh số); `build_docx.py` vẫn sinh định dạng cũ nên dựng lại từ `report.md` sẽ xoá hết.
**Quyết định:** sửa nội dung trên `docs/bao-cao-do-an-tot-nghiep.docx`, đồng bộ chữ sang `report.md`, xuất PDF bằng `word_post.ps1` (Word) hoặc `lo_export.py` (LibreOffice). Quy chuẩn và quy trình ghi ở `.agents/rules/report-writing.md`; script chuyển đổi một lần để ở `scripts/report/pl03/`.
**Hệ quả:** không chạy `build_docx.py` và các script `update_docx_*`/`restore_docx_svgs.py` nữa. Thêm bảng/hình phải tự đánh lại số chú thích và tham chiếu vì chú thích không dùng trường SEQ.

## D39 · 2026-12-08 · Báo cáo trong repo ghi đủ MSSV · claude
**Bối cảnh:** AGENTS.md mục 8 và SRS C-06 cấm commit MSSV vì repo public; bản docx/pdf trong repo trước đó che MSSV bằng "……………..".
**Quyết định:** chủ dự án yêu cầu commit `docs/bao-cao-do-an-tot-nghiep.docx` và `.pdf` bản đầy đủ có MSSV (bản in cuối, 220 trang). Ngoại lệ chỉ áp dụng cho hai file báo cáo này.
**Hệ quả:** agent sau không che lại MSSV trong hai file này; quy tắc không commit dữ liệu cá nhân vẫn giữ nguyên cho mã nguồn, seed và tài liệu khác.

## D38 · 2026-12-07 · Lưu ảnh sự cố trên Supabase Storage (fallback ổ đĩa cục bộ) · antigravity
**Bối cảnh:** Trên VPS production, ảnh sự cố trước đây lưu trong Docker volume `dau_uploads` gắn chặt với máy chủ; cần chuyển sang Supabase Storage cùng hạ tầng CSDL production (D37) để dễ sao lưu và giảm tải ổ đĩa VPS.
**Quyết định:** Upload ảnh sự cố lên Supabase Storage (bucket công khai `incident-photos`) qua REST API bằng `fetch` với `SUPABASE_SECRET_KEY` (không thêm SDK); khi bỏ trống cấu hình ở môi trường dev/test thì tự động fallback lưu ổ đĩa cục bộ `uploads/`.
**Hệ quả:** Production cần khai báo `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_STORAGE_BUCKET`; frontend dùng `resolveMediaUrl` để tương thích cả URL tuyệt đối và đường dẫn `/uploads/...`.

## D37 · 2026-12-07 · CSDL production chuyển sang Supabase (session pooler) · duc
**Bối cảnh:** PostgreSQL chạy trong Docker trên VPS bị giới hạn 512 MB RAM; chủ dự án chuyển CSDL production sang Supabase (PostgreSQL 17.12, `ap-southeast-1`), API và Redis vẫn ở VPS.
**Quyết định:** kết nối qua Supavisor **session pooler** cổng 5432 (`sslmode=require`, `DB_POOL_MAX=5`). Không dùng host trực tiếp (chỉ IPv6, Docker trên VPS chỉ IPv4) và không dùng cổng 6543 transaction mode (mất `LISTEN/NOTIFY`). Bỏ hẳn service `postgres` khỏi `docker-compose.prod.yml` (VPS chỉ còn `api`, `redis`; `DATABASE_URL` lấy từ `.env.prod`), PostgreSQL Docker chỉ còn ở `docker-compose.yml` cho dev/test và CI; migration production do `.github/workflows/migrate-db.yml` chạy (thử trên PostgreSQL 16 sạch trước).
**Hệ quả:** mỗi truy vấn production thêm khoảng 10 ms mạng – phải tính khi đo lại RQ1/RQ2. Dev/test/CI vẫn PostgreSQL 16; production 17 – tránh tính năng chỉ có ở 17. Báo cáo (mục 7.1–7.2 Chương IV, 5.1 Chương V, Ảnh 4.34), `srs.md` NFR-16, `system-design.md` §13, `docs/deploy.md` đã cập nhật.

## D36 · 2026-12-07 · Chỉ số hiệu quả vận hành tính từ lịch sử trạng thái; seed thêm lịch sử 120 ngày · claude
**Bối cảnh:** tên đề tài là "quản lí và **tối ưu vận hành**" nhưng chưa có chỉ số nào đo được mức tối ưu ngoài RQ3. Seed cũ không dùng được để đo: sự cố đã đóng nhảy thẳng `NEW → RESOLVED`, hạn SLA đặt bằng lúc đóng (luôn đạt 100 %), tất cả giao cho một KTV.
**Quyết định:** `domain/kpi.ts` (hàm thuần) tính thời gian theo giai đoạn = cộng thời gian ở từng trạng thái (OVERDUE là lớp phủ, tính cho trạng thái trước đó), trung vị + p90 thay vì chỉ trung bình. Đạt SLA = chưa từng chuyển sang OVERDUE (tự đúng với ON_HOLD và giờ làm việc). Sửa đạt lần đầu = không có `AWAITING_CONFIRMATION → IN_PROGRESS`. Độ lệch tải = CV số sự cố mỗi KTV (cùng thước đo RQ3). Thời gian giữa hai lần hỏng ước lượng bằng khoảng cách giữa các lần báo (không có giờ chạy máy). `db/seed-history.ts` sinh tất định 109 sự cố đã đóng (SC-0001…0109, đủ vòng đời, có quá hạn / tạm hoãn / trả lại), chỉ nạp khi chạy `pnpm db:seed` (tắt bằng `SEED_HISTORY=0`), không ghi outbox.
**Hệ quả:** test gọi `seed()` không có lịch sử nên số đếm cũ giữ nguyên. Mã sự cố seed mới phải ≥ SC-0110. Số liệu demo web ở `app/admin/operations/demo-data.ts` sinh từ cùng bộ lịch sử – đổi `seed-history.ts` hoặc `kpi.ts` thì sinh lại.

## D35 · 2026-12-07 · Tự đăng ký @dau.edu.vn kèm xác thực OTP 6 số qua SMTP/Resend · antigravity
**Bối cảnh:** chủ dự án bỏ khối đăng nhập nhanh demo trên `/` và thêm tự đăng ký chỉ nhận Gmail trường `@dau.edu.vn`, cần chứng minh quyền sở hữu hộp thư để tránh đăng ký mạo danh.
**Quyết định:** thêm `nodemailer` vào `apps/api` (`auth/otp.ts`) hỗ trợ gửi OTP 6 số qua Gmail SMTP hoặc Resend API (dev không cấu hình mail sẽ log mã ra console, test tiêm `MailService.useSender`). Lưu hash SHA-256 của mã trong Redis (có `REDIS_URL`) hoặc bộ nhớ (TTL 5 phút, chờ gửi lại 60 giây, tối đa 5 lần nhập sai) thay vì thêm bảng CSDL mới.
**Hệ quả:** `POST /auth/register/otp` và `POST /auth/register` (cố định vai trò `STUDENT`, hỗ trợ `Idempotency-Key` kiểm tra trước OTP); triển khai production cần cấu hình `SMTP_USER`/`SMTP_PASS` hoặc `RESEND_API_KEY`.

## D34 · 2026-12-06 · Thông báo đẩy Web Push PWA bằng web-push (VAPID) · antigravity
**Bối cảnh:** cần thông báo đẩy cấp hệ điều hành khi người dùng đóng tab hoặc thu nhỏ PWA.
**Quyết định:** thêm `web-push` vào `apps/api`, lưu subscription trong bảng `push_subscriptions`, và gắn listener vào `OutboxRelay.onPublished` để gửi push cho cảnh báo khẩn/sự cố; `public/sw.js` xử lý `push` và `notificationclick`.
**Hệ quả:** khi thiếu `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`, push tự tắt an toàn (không làm lỗi API).

## D33 · 2026-12-06 · Chính sách mã lỗi khi gửi lại hàng đợi offline · claude
**Bối cảnh:** hàng đợi coi mọi mã khác 2xx là "chưa gửi được": một báo cáo bị server từ chối hẳn (422 phòng không tồn tại, 400…) nằm đầu hàng đợi, chặn mọi bản phía sau, Background Sync thử lại vô hạn.
**Quyết định:** lỗi mạng, 401, 408, 429, 5xx → giữ, dừng vòng gửi, thử lại sau. 4xx còn lại → đánh dấu `failed` kèm thông báo của server, bỏ qua và gửi tiếp các bản sau; màn Hàng đợi hiện lý do và nút "Xoá khỏi hàng đợi". Khoá idempotency giữ nguyên nên gửi lại sau 5xx không tạo trùng.
**Hệ quả:** `isPermanent` có hai bản (`lib/offline-queue.ts`, `public/sw.js`) – sửa thì sửa cả hai. Đếm "chờ gửi" dùng `!sentAs && !failed`. Cùng đợt: `sendMessage` ở chế độ API ném lỗi để màn chat báo và trả lại chữ.

## D32 · 2026-12-06 · Benchmark RQ1/RQ2 bằng Node + Playwright, không dùng k6 · codex, claude
**Bối cảnh:** T19 phải đo hàng đợi IndexedDB trên trình duyệt thật (không chỉ gửi HTTP); T15 cần client Socket.IO có JWT. k6 không chạy được client Socket.IO (giao thức riêng trên WebSocket).
**Quyết định:** thêm `playwright` (devDependency của `apps/web`) cho RQ1; RQ2 dùng `socket.io-client` sẵn có trong `apps/api`. Mỗi script tự khởi động API (và web dev bản sao tạm) trên database benchmark riêng `BENCH_DATABASE_URL`, đối chiếu kết quả trực tiếp trong PostgreSQL. RQ2 đo độ trễ đầu-cuối bằng cùng một đồng hồ của tiến trình đo (tránh lệch giờ giữa máy và container).
**Hệ quả:** chạy lại theo `bench/rq1/README.md`, `bench/rq2/README.md`; kết quả commit trong `bench/rq*/results/`. Không chạy benchmark trên `dau_campus`. Số liệu là máy dev, loopback – chưa phải máy chủ 2 vCPU (NFR-06). API benchmark chạy với `RATE_LIMIT=off` (D28) và `DEDUPE_WINDOW_MIN=0` (tắt gộp báo cáo trùng, để mỗi báo cáo là một bản ghi đếm được mất/trùng).

## D31 · 2026-12-06 · Bản web SV/GV dùng chung route, bật bằng prop `web` của MobileShell · claude
**Bối cảnh:** canvas có trang "Web – Sinh viên & Giảng viên"; trước đó màn SV/GV trên máy tính chỉ là khung 640 px ở giữa.
**Quyết định:** không thêm route. `MobileShell` nhận `web={{ active, title, sub, back }}`; từ 1024 px hiện `WebSideNav` + `WebTopBar`, ẩn TabBar và `PageHeader`, từng màn thêm lưới `lg:`. Dưới 1024 px giữ nguyên bản mobile (khác canvas: canvas dùng thanh menu ngang dưới 860 px, code dùng TabBar để thống nhất với PWA). KTV chỉ dùng mobile; Cảnh báo khẩn giữ toàn màn hình. Màn Quét QR thêm ô gõ mã (P.302, TB-P302-01) vì máy tính thường không có camera sau.
**Hệ quả:** màn mới của SV/GV phải truyền `web` và kiểm tra ở 1024/1440 px.
**Bổ sung (T35, trước ghi T25):** `WebTopBar` có ô tìm kiếm lọc ngay trên máy (sự cố của tôi, phòng, thiết bị; không dấu, không gọi API) và đường dẫn; thẻ sự cố dùng chung `components/incident-card.tsx`.

## D30 · 2026-12-06 · SLA theo giờ làm việc: công tắc toàn hệ thống, khẩn cấp luôn 24/7 · claude
**Bối cảnh:** FR-SLA-07 – công tắc đã có trên giao diện nhưng engine luôn tính 24/7.
**Quyết định:** bảng `app_settings` (migration 0008), khoá `sla.business_hours`. `domain/sla.ts#addWorkingMinutes`: 07:00–21:00 UTC+7, nghỉ Chủ nhật, lễ dương lịch cố định + `SLA_HOLIDAYS` (Tết âm lịch thay đổi theo năm nên khai qua env). EMERGENCY không áp dụng (an toàn). Dùng ở tạo sự cố, AI đổi mức, quản lý đổi mức (so chênh lệch hạn hiệu dụng của hai mức). Mặc định tắt.
**Hệ quả:** tạm hoãn vẫn cộng theo giờ đồng hồ và mốc nhắc 75% tính theo khoảng đồng hồ – xấp xỉ có chủ đích. Seed xoá `app_settings`.

## D29 · 2026-12-06 · Khoá tài khoản có hiệu lực ngay; ma trận quyền cố định · claude
**Bối cảnh:** FR-AUTH-06 – khoá tài khoản mà JWT (8 giờ) vẫn dùng được thì vô nghĩa. Ma trận quyền sửa trên giao diện cần bảng quyền động thay `@Roles` – lớn so với mức C.
**Quyết định:** AuthGuard và kết nối Socket.IO đọc `users.active`/`role` theo khoá chính mỗi yêu cầu (vai trò trong JWT chỉ để hiển thị). Khoá → outbox `user.updated`, relay ngắt socket của người đó. Không tự khoá mình; KTV còn việc mở phải phân công lại trước. `POST /users` sinh id + mật khẩu tạm (chỉ trả một lần), KTV mới có hồ sơ `staff` (chuyên môn chính = 1, chưa vào ca). Ma trận quyền: chỉ đọc ở chế độ API.
**Hệ quả:** mỗi yêu cầu có thêm một truy vấn theo khoá chính. Chủ dự án đã chọn giữ ma trận chỉ đọc (2026-12-06); muốn sửa được thì thêm bảng `role_permissions` + guard đọc bảng.

## D28 · 2026-12-06 · Giới hạn tần suất tự viết, không thêm thư viện · claude
**Bối cảnh:** NFR-11 – chặn dò mật khẩu và spam báo cáo. `@nestjs/throttler` chưa chắc hợp Nest 12, và cần đếm "chỉ lần sai" / "chỉ báo cáo mới" mà throttler không có sẵn.
**Quyết định:** `auth/rate-limit.ts`: interceptor + `@RateLimit(policy)`, cửa sổ cố định, Redis (`INCR` + `PEXPIRE NX`) khi có `REDIS_URL`, bộ nhớ khi không. Đăng nhập: đếm lần sai theo (IP, email), đúng thì xoá. Tạo sự cố: đếm báo cáo mới theo tài khoản, bỏ qua gửi lại cùng khoá. Giới hạn đọc từ env mỗi yêu cầu. Kho đếm lỗi → cho qua.
**Hệ quả:** benchmark gửi dồn từ một IP / tài khoản (T15, T19) phải đặt `RATE_LIMIT=off` cho API. Triển khai sau Nginx đặt `TRUST_PROXY=1`.

## D27 · 2026-12-06 · Danh mục sự cố: mã cố định, sửa tổ / ưu tiên / từ khoá · claude
**Bối cảnh:** FR-ADM-05 – QL cần thêm/sửa danh mục và từ khoá. Mã danh mục là enum gắn với `staff.skills`, nhãn/icon ở web và công thức điều phối (RQ3).
**Quyết định:** `PATCH /categories/:code` sửa tổ phụ trách, ưu tiên mặc định, từ khoá (chữ thường, bỏ trùng, 1–40 từ). Không thêm mã mới: "loại sự cố mới" được đưa vào bằng từ khoá của danh mục gần nhất. Bỏ nút "Thêm danh mục", thay bằng nút sửa từng dòng. Audit `category.update`, outbox `category.updated` (chỉ QL). Chế độ demo: sửa giữ trong trang.
**Hệ quả:** thêm mã danh mục thật cần đổi enum, kỹ năng KTV, nhãn web và chạy lại RQ3. Chủ dự án đã chọn giữ mã cố định (2026-12-06).

## D26 · 2026-12-06 · Tin chưa đọc lưu theo thiết bị · claude
**Bối cảnh:** FR-CHAT-04 – màn Tin nhắn cần đếm tin chưa đọc; backend chưa có bảng `message_reads`.
**Quyết định:** `lib/chat-read.ts` lưu `{incidentId: số tin đã xem}` trong localStorage theo người dùng (`dau.chatRead.<userId>`), đọc bằng `useSyncExternalStore`. Mở luồng chat ghi lại số tin hiện có; chưa đọc = tin `user` của người khác sau mốc đó. Không thêm bảng/route mới.
**Hệ quả:** đổi thiết bị thì đếm lại từ đầu. Khi cần đồng bộ nhiều máy, thêm `message_reads(user_id, incident_id, last_message_id)` và thay `chatReadSnapshot` bằng dữ liệu API.

## D25 · 2026-12-06 · Thông báo theo đối tượng: khu vực ước lượng từ hoạt động gần đây · claude
**Bối cảnh:** FR-ALERT-06 – thông báo khu vực trước đây phát cho mọi người. Chưa có thời khoá biểu, Wi-Fi hay vị trí người dùng (ngoài phạm vi).
**Quyết định:** `domain/audience.ts`. Khu vực là danh sách cố định (khu xưởng, khối 1/2/3, toà nhà chính) suy từ `rooms.block/side`. "Người trong khu vực" = có hoạt động ở phòng thuộc khu vực trong 12 giờ (báo / theo dõi / được giao sự cố) + KTV trong ca có `staff.floor` thuộc khu vực; QL luôn nhận. Khẩn cấp theo khu vực gửi thêm mọi KTV; "Toà nhà chính" = mọi người. Khoa/lớp so khớp `users.unit` (không phân biệt hoa thường); cá nhân theo `userId`. Lưu `alerts.audience_ids` (mảng, null = mọi người) và phát `audienceIds` thay cho `broadcast`; `GET /alerts`, ack và `sync` chỉ cho người nhận.
**Hệ quả:** khi có thời khoá biểu / điểm danh thật, chỉ cần thay cách tính `present` trong `AlertsService.audience`. Số người nhận ở chế độ demo là ước lượng cố định.

## D24 · 2026-12-06 · Gộp báo cáo trùng phía server, người báo sau thành người theo dõi · claude
**Bối cảnh:** FR-REP-07 – nhiều SV báo cùng một máy chiếu hỏng tạo nhiều sự cố, điều phối phải gộp tay.
**Quyết định:** gộp ngay trong `POST /incidents` (cùng transaction, khoá dòng phòng để hai báo cáo đến cùng lúc không tạo hai sự cố). Luật `domain/dedupe.ts`: cùng phòng, trong 120 phút (`DEDUPE_WINDOW_MIN`, 0 = tắt), sự cố đang chờ/đang xử lý (không gộp vào sự cố đã báo xong – báo lại lúc đó nghĩa là chưa khắc phục), cùng thiết bị khi cả hai có mã, ngược lại cùng danh mục theo luật từ khoá (chưa chờ LLM). Người báo sau vào `incidents.follower_ids` (mảng, không thêm bảng): xem, nhận realtime, nhắn tin; không xác nhận/đánh giá. Trả `200 + merged: true` và id sự cố cũ.
**Hệ quả:** test API tạo nhiều sự cố giống nhau phải đặt `DEDUPE_WINDOW_MIN=0` (đã làm trong `api.e2e.test.ts`). Báo cáo offline gửi lại sau 2 giờ có thể thành sự cố mới. Gộp nhầm (hai thiết bị khác nhau không quét mã thiết bị) thì QL xử lý bằng tay – chưa có thao tác tách.

## D23 · 2026-12-06 · Chuyển cấp thủ công (FR-SLA-08) và rà soát nút chưa chạy · claude
**Bối cảnh:** chủ dự án yêu cầu rà toàn dự án, hoàn thiện code. Màn Quản lý sự cố có nút "Chuyển cấp" theo thiết kế nhưng chưa làm gì; SRS chỉ có chuyển cấp tự động theo SLA.
**Quyết định:** thêm FR-SLA-08 (SRS 1.1): `POST /incidents/:id/escalate { reason, expectedLevel }` đẩy bậc 0 → 1 → 2, không đổi trạng thái, cùng transaction outbox `incident.escalated` (`manual: true`) + audit `incident.escalate`. So khớp `expectedLevel` thay vì `version` (KTV đổi trạng thái không gây 409 oan; bấm lặp trả 200). Bước breach của SLA giữ `max(1, bậc)`. Hạ mức ưu tiên làm sự cố hết quá hạn (D19) vẫn đặt bậc về 0. Các nút khác trong phạm vi được nối: xuất CSV, "Bỏ qua" đề xuất AI (chỉ trong phiên), "Lưu nháp" thông báo (localStorage, không gửi server), cài PWA từ Hồ sơ, "Gửi vị trí" trong chat; "Đính kèm ảnh" trong chat tắt vì chưa lưu tệp ảnh (D10). Đề xuất đổi phòng trong chat (đặt phòng – ngoài phạm vi) chỉ hiện ở chế độ demo.
**Hệ quả:** nút của màn ngoài phạm vi (D07: điểm danh, sự kiện, đặt phòng, bảo trì, đồ thất lạc) vẫn chỉ để trình diễn. "Thêm tài khoản" (FR-AUTH-06), "Thêm danh mục" (FR-ADM-05), "Cuộc trò chuyện mới" (FR-CHAT-04) làm theo nhóm SRS đã thống nhất.

## D22 · 2026-12-06 · KTV quét QR có mặt, báo cáo bắt buộc, trả việc về điều phối · claude
**Bối cảnh:** T24 (FR-LIFE-07, 08). Trước đây API cho KTV chuyển `IN_PROGRESS` không cần chứng cứ, vật tư/ảnh không lưu, KTV không có cách trả việc ngoài nhờ QL phân công lại.
**Quyết định:** chủ dự án chọn: (a) KTV được giao trả việc `ACCEPTED/IN_PROGRESS/ON_HOLD/OVERDUE → NEW`, bắt buộc lý do, xoá `assignee_id`, giữ hạn SLA; (b) đã khắc phục cần ghi chú ≥ 5 ký tự và ≥ 1 ảnh. Có mặt = nội dung QR phòng hoặc thiết bị thuộc đúng phòng (`domain/presence.ts`, cùng regex ở `lib/qr.ts`); QR tĩnh nên **không chống gian lận** (chụp lại nhãn vẫn qua) – chỉ là bằng chứng có quét, ghi `meta.presence` để đối soát. Có ô gõ mã in dưới QR khi camera không đọc được, cùng luật kiểm tra. Nhãn QR chuyển sang mức sửa lỗi M và bật `BarcodeDetector`: bộ giải mã JS của html5-qrcode đọc sai ~34 % mã mức L (zxing-cpp đọc đủ 540/540 nên mã sinh ra đúng). Báo cáo lưu bảng `work_reports` (migration 0005); ảnh vẫn chỉ đếm số (D10).
**Hệ quả:** gọi `PATCH /status` từ KTV phải gửi `presence` / `report` đúng luật, test cũ đã sửa theo. Nhãn QR in trước đây (mức L) vẫn đọc được với `BarcodeDetector`; nên in lại nếu quét chậm.

## D21 · 2026-12-05 · Thí nghiệm RQ3 bằng mô phỏng sự kiện rời rạc, tham số giả định chốt trước · claude
**Bối cảnh:** T20 cần số liệu cho RQ3/NFR-08 nhưng chưa có dữ liệu sự cố thật; chủ dự án đồng ý dùng giả định.
**Quyết định:** `bench/rq3` mô phỏng bằng TypeScript thuần (không thêm thư viện), gọi `scoreCandidates` của API, trọng số giữ nguyên. Tham số chốt trong `params.ts` trước khi chạy: seed 1 chỉ để kiểm mô hình, kết quả dùng seed 101–130. Sau lượt chạy thử, bổ sung "sự cố khẩn làm ngay, thời gian ×0,4" (lượt thử cho SLA khẩn ~0 % ở mọi chiến lược – mô hình sai, không phải do thuật toán). So sánh theo cặp với common random numbers; thêm mô hình tay nghề "độ nhạy" để kiểm tra kết luận. Chạy qua công cụ của `apps/api` (`pnpm bench:rq3`, `pnpm test:rq3`), không thêm package vào workspace.
**Hệ quả:** đổi trọng số `dispatch.ts` phải chạy lại `pnpm bench:rq3` và commit `results/`. Có dữ liệu thật thì cập nhật `params.ts` rồi chạy lại, không sửa tay `results/`.

## D20 · 2026-12-05 · Phòng cố định theo sơ đồ; mã và QR thiết bị · claude
**Bối cảnh:** T18 – chủ dự án chốt "phòng là cố định". DB trước chỉ seed 10 phòng trong khi sơ đồ có 135 ô, nên phần lớn phòng không gắn được thiết bị hay in QR.
**Quyết định:** danh sách phòng = `ROOM_CELLS` (`lib/floorplan.ts`, ô "WC" đánh số `WC <tầng>.<thứ tự>`), seed từ `db/rooms.data.ts`, có test so khớp; không có API thêm/sửa/xoá phòng. Vị trí phòng theo sơ đồ (sửa Phòng Lab từ tầng 4 về tầng 8). Thiết bị: mã `TB-<SLUG>-NN` server sinh (khoá dòng phòng + Idempotency-Key), không đổi khi chuyển phòng; không xoá thiết bị. `PATCH` so khớp `expected { name, status, roomCode }` (như D19); còn sự cố mở thì chặn chuyển phòng và hỏi lại khi đặt "Hoạt động". Gợi ý thay thế là luật cố định (≥ 3 lần hỏng / 90 ngày), không phải AI. QR: `<NEXT_PUBLIC_QR_BASE_URL>/r/<slug>` và `/e/<mã>` (không đặt env thì lấy origin web), web có route chuyển hướng tương ứng.
**Hệ quả:** đổi sơ đồ thì sửa cả `floorplan.ts` và `rooms.data.ts`; không đổi `slug` của phòng đã in QR. Ô WC trên `/map` chưa nối với mã `WC x.y` (map vẫn hiện "WC").

## D19 · 2026-12-05 · Duyệt phân loại: nguồn MANUAL, so khớp phân loại thay vì version · claude
**Bối cảnh:** FR-AI-04 – quản lý chấp nhận hoặc sửa phân loại AI. Phải tránh duyệt nhầm khi AI vừa đổi kết quả, nhưng không được chặn oan vì KTV đổi trạng thái (cũng tăng `version`).
**Quyết định:** `ai_source` thêm `MANUAL`; cột `classification_reviewed_at/by` (đã duyệt → job AI không ghi đè). Client gửi `expected { category, priority, aiSource }`, server so với bản hiện tại → khác thì `409 CLASSIFICATION_CHANGED`. Chấp nhận không tăng `version`; sửa tay tăng. Đổi mức: hạn dời đúng chênh lệch thời hạn (`domain/sla.ts#reprioritize`); hạn mới đã qua → `409 SLA_DEADLINE_PAST` để giao diện cảnh báo, gửi lại kèm `acknowledgePastDeadline` thì lưu và SLA engine đặt OVERDUE ngay; đang OVERDUE mà hạn mới còn ở tương lai → quay về trạng thái trước khi quá hạn (`overdueRevertTarget`), bậc chuyển cấp về 0.
**Hệ quả:** thống kê "AI đúng" (cho báo cáo) = số `incident.classification_confirm` / (confirm + `incident.reclassify` có `previousSource = LLM`) trong `audit_logs`. Migration 0004 chỉ `ADD VALUE` + `ADD COLUMN`, không dùng `'MANUAL'` trong cùng file.

## D18 · 2026-12-05 · AI phân loại: Gemini qua REST, chạy sau theo sự kiện · claude
**Bối cảnh:** T14 cần LLM phân loại sự cố nhưng không được làm chậm hay làm hỏng `POST /incidents` (RQ1), và phải chạy được khi không có khoá (CI, demo).
**Quyết định:** chủ dự án chọn **Gemini**. Gọi `generateContent` bằng `fetch` (không thêm SDK), ép JSON bằng `responseJsonSchema`, kiểm lại bằng zod; model mặc định `gemini-flash-latest`, đổi qua `AI_MODEL`. Theo cách (b) của NEXT-PHASES: tạo sự cố bằng luật, job BullMQ `ai-classify` cập nhật sau và phát `incident.classified`; chỉ ghi đè khi sự cố còn `NEW` và chưa ai sửa (`version`). Che email/SĐT/dãy số dài trước khi gửi; không gửi tên hay ID người báo.
**Hệ quả:** thêm biến `AI_*` vào `.env.example`; test dùng client giả qua `AiClassifier.useClient`, không gọi LLM thật. Đề xuất trên Dashboard/màn cảnh báo sinh từ thống kê (`GET /ai/insights`), không gọi LLM. Muốn thêm nhà cung cấp khác: viết lớp mới theo `LlmClient` trong `src/ai/gemini.ts`.

## D17 · 2026-12-05 · Responsive: khung mobile 430 → 640 px, Admin dùng menu ngăn kéo dưới 1024 px · claude
**Bối cảnh:** chủ dự án cần mọi màn dùng tốt trên mọi khổ; thiết kế chỉ có khổ điện thoại và desktop Admin.
**Quyết định:** biến `--app-w` (430 px, từ 768 px là 640 px) cho mọi khung mobile và phần tử fixed. Admin < 1024 px: thanh trên + menu ngăn kéo thay cho menu trái xếp chồng. Giữ nguyên thiết kế ở khổ điện thoại và desktop Admin.
**Hệ quả:** token mới `size.mobile-max-tablet`; `admin-sidebar` ghi đúng 260 px.

## D16 · 2026-12-05 · Thông báo/cảnh báo khẩn qua outbox với cờ broadcast · claude
**Bối cảnh:** thông báo khu vực và cảnh báo khẩn phải đến mọi người dùng, không gắn với một sự cố; cảnh báo khẩn cần người có thẩm quyền xác nhận.
**Quyết định:** bảng `alerts` + `alert_acks` (migration 0003). Sự kiện outbox mang `broadcast: true` → `audienceOf` phát cho mọi vai trò, `sync` trả cả sự kiện broadcast. `POST /alerts` kiểu `EMERGENCY` bắt buộc `confirm: true` (người phát là người xác nhận). Ack "đã xem" không ghi đè "an toàn"/"cần hỗ trợ".
**Hệ quả:** số người nhận hiện là số tài khoản đang hoạt động (chưa lọc theo khu vực thật). Phần "Tỷ lệ sử dụng tài nguyên" và đề xuất AI trên Dashboard vẫn là giả lập vì thuộc module ngoài phạm vi / T14.

## D15 · 2026-12-05 · SLA engine: BullMQ + vòng quét đối soát · claude
**Bối cảnh:** T12 cần nhắc 75%, đặt OVERDUE, chuyển cấp đúng giờ và không sót kể cả khi Redis/API gặp sự cố.
**Quyết định:** thêm `bullmq` + `ioredis` (BullMQ 6 chạy ESM cần client ioredis dựng sẵn). Job trễ đặt khi OutboxRelay phát sự kiện; bước SLA idempotent (khoá dòng + kiểm tra lại bằng `domain/sla.ts`); vòng quét đối soát mỗi `SLA_SWEEP_MS`. OVERDUE đặt cho NEW/ASSIGNED/ACCEPTED/IN_PROGRESS; ON_HOLD và AWAITING_CONFIRMATION không chạy đồng hồ. Cột mới: `sla_paused_at`, `sla_warned_at`, `escalation_level` (migration 0002).
**Hệ quả:** CI cần dịch vụ Redis. Chạy không Redis vẫn đúng, chỉ trễ tối đa một chu kỳ quét.

## D14 · 2026-12-05 · Web hai chế độ: giả lập và API thật · claude
**Bối cảnh:** T13 nối web với API, nhưng vẫn cần chạy giao diện khi không có backend (trình diễn, CI, chụp ảnh).
**Quyết định:** `NEXT_PUBLIC_API_URL` quyết định chế độ. Store Zustand vẫn là bộ nhớ đệm duy nhất; ở chế độ API mỗi action gọi REST (`lib/remote.ts`) rồi tải lại sự cố bị ảnh hưởng, Socket.IO (`lib/realtime.ts`) báo thay đổi của người khác. Thêm cột `ai_hint`, `duplicates` (migration 0001) và `POST /incidents/:id/rating`. Token cho Service Worker lưu trong IndexedDB `meta` (DB phiên bản 2).
**Hệ quả:** màn hình không đổi cách đọc dữ liệu. Danh sách tải chi tiết từng sự cố (đủ cho quy mô một trường); khi dữ liệu lớn cần endpoint gộp. Thông báo realtime lưu ở localStorage theo tài khoản.

## D13 · 2026-12-05 · Giao diện bám 100% canvas thiết kế · duc
**Bối cảnh:** So sánh cạnh nhau cho thấy app lệch thiết kế ở Trang chủ, Phòng, Báo cáo, Yêu cầu, thanh tab, Dashboard.
**Quyết định:** chủ dự án yêu cầu bám đúng 100% canvas "DAU Smart Campus – UI Design". Thanh tab có Chat (`/messages`), Trang chủ lưới 9 ô, form báo cáo chỉ có Mô tả + khối AI sơ bộ, bỏ nhãn "Hướng phát triển" (thay phần đó của D07), bỏ nút thử gửi trùng ở `/offline` (RQ1 chứng minh bằng test API).
**Hệ quả:** sửa giao diện phải đối chiếu artboard tương ứng trên canvas trước; muốn khác thiết kế thì sửa canvas trước và ghi lý do.

## D12 · 2026-12-05 · Backend NestJS 12 dạng ESM, test bằng vitest + SWC · claude
**Bối cảnh:** NestJS 12 chuyển gói lõi sang ESM; Jest chỉ chạy được gói ESM-only trên Node 24.9+.
**Quyết định:** `apps/api` là ESM (`"type": "module"`, `module: nodenext`, import tương đối có `.js`), build bằng `tsc`, test bằng vitest + `unplugin-swc` (để có decorator metadata). Validate bằng Standard Schema (zod) thay cho class-validator.
**Hệ quả:** quên đuôi `.js` sẽ lỗi lúc chạy dù `tsc` có thể không báo – chạy `pnpm test:api` trước khi báo xong.

## D11 · 2026-12-05 · Đổi Prisma sang Drizzle ORM · duc
**Bối cảnh:** Prisma 7 tải schema engine từ binaries.prisma.sh lúc generate/migrate; môi trường agent chặn host này nên không chạy và kiểm thử được backend.
**Quyết định:** dùng Drizzle ORM (thuần TypeScript, không cần binary) + `pg`, vẫn chạy trên PostgreSQL của Supabase. Schema ở `src/db/schema.ts`, migration SQL ở `drizzle/`.
**Hệ quả:** không thêm Prisma; transaction, `FOR UPDATE SKIP LOCKED`, `ON CONFLICT` viết trực tiếp bằng Drizzle – sát SQL, dễ giải thích khi bảo vệ.

## D10 · 2026-12-05 · Endpoint giả lập POST /api/incidents · claude
**Bối cảnh:** Chưa có NestJS nhưng cần chứng minh thật (không mô phỏng) rằng gửi lại không tạo trùng – RQ1.
**Quyết định:** Route Handler `app/api/incidents/route.ts` kiểm tra header `Idempotency-Key`, lưu khoá trong bộ nhớ tiến trình, trả `201` lần đầu và `200 + duplicate: true` cho bản gửi lại. Mã sự cố từ `SC-0500`.
**Hệ quả:** khi có NestJS, giữ nguyên hợp đồng (header, mã trạng thái, body `{id, duplicate}`) và đổi URL trong `lib/offline-queue.ts` + `public/sw.js`.

## D09 · 2026-12-05 · Service Worker viết tay thay vì Serwist/next-pwa · claude
**Bối cảnh:** Cần cache app shell + Background Sync; các plugin PWA phụ thuộc webpack, repo dùng Turbopack.
**Quyết định:** `public/sw.js` viết tay: precache trang shell kèm JS/CSS chúng tham chiếu, `/_next/static` cache-first, điều hướng network-first rồi fallback `/offline`, sync tag `report-queue` đọc IndexedDB và gửi lại. Chỉ đăng ký ở bản production (`components/pwa.tsx`).
**Hệ quả:** đổi cấu trúc IndexedDB phải sửa cả `lib/offline-queue.ts` và `public/sw.js`; đổi chiến lược cache phải tăng `VERSION` trong `sw.js`.

## D08 · 2026-12-05 · Thêm thư viện uqr để sinh mã QR · claude
**Bối cảnh:** Thiết kế vẽ QR giả bằng ô ngẫu nhiên; màn CSVC và phiên điểm danh cần mã quét được khi demo.
**Quyết định:** dùng `uqr` (không phụ thuộc, chạy đồng bộ, render được khi prerender) qua `components/qr-code.tsx`.
**Hệ quả:** mọi QR trong giao diện dùng `<QrCode value=… />`, không tự vẽ.

## D07 · 2026-12-05 · Code giao diện cả các màn "Hướng phát triển" · duc
**Bối cảnh:** Chủ dự án yêu cầu hoàn thiện toàn bộ giao diện như bản thiết kế, gồm cả màn ngoài phạm vi D01.
**Quyết định:** code làm bản trình diễn: dữ liệu tĩnh ở `lib/future-data.ts`, không thêm action vào store, gắn `<FutureTag />` trên mỗi màn và gom riêng nhóm "Hướng phát triển" trong menu Admin.
**Hệ quả:** không nối các màn này vào backend khi chưa có yêu cầu mới; D01 vẫn là phạm vi bảo vệ.

## D06 · 2026-12-05 · Một file hướng dẫn chung cho mọi agent · claude
**Bối cảnh:** Repo dùng chung cho Codex, Claude Code, Antigravity; hướng dẫn tách rời dễ lệch nhau.
**Quyết định:** `AGENTS.md` là nguồn chuẩn; `CLAUDE.md` chỉ import `@AGENTS.md` + phần riêng; `.agents/rules/` chỉ chứa quy tắc chuyên sâu theo ngữ cảnh.
**Hệ quả:** sửa quy tắc chung ở `AGENTS.md`, không sao chép sang file khác.

## D05 · 2026-12-05 · Mã phòng theo sơ đồ thật · claude
**Bối cảnh:** Thiết kế ban đầu dùng “Nhà A/A302”, trường thực tế là một toà 8 tầng, mã P.xxx, chia khối nhà số 1/nối/2/3.
**Quyết định:** dữ liệu phòng lấy từ `lib/floorplan.ts` (số hoá bảng sơ đồ mặt bằng của trường).
**Hệ quả:** không dùng mã kiểu “A302” trong code mới.

## D04 · 2026-12-05 · Không dùng usePathname trong thanh điều hướng · claude
**Bối cảnh:** Next.js 16 + Cache Components buộc hook đọc URL phải nằm trong Suspense, nếu không build lỗi.
**Quyết định:** mỗi trang tự truyền `active` cho `TabBar`, `TechNav`, `AdminShell`.
**Hệ quả:** trang mới phải truyền `active`.

## D03 · 2026-12-05 · Dữ liệu giả lập qua Zustand · claude
**Bối cảnh:** Backend chưa có nhưng cần demo luồng liên màn (báo cáo → điều phối → KTV → xác nhận).
**Quyết định:** `lib/store.ts` giữ trạng thái trong bộ nhớ; mỗi action ghi chú API/domain event tương ứng.
**Hệ quả:** khi có NestJS, thay action bằng gọi REST + nhận cập nhật Socket.IO, giữ nguyên giao diện.

## D02 · 2026-12-05 · Font qua @fontsource · claude
**Bối cảnh:** `next/font/google` cần mạng lúc build; môi trường CI/agent có thể chặn.
**Quyết định:** nạp Be Vietnam Pro từ `@fontsource/be-vietnam-pro` (400–800).
**Hệ quả:** không thêm `next/font/google`.

## D01 · 2026-12-05 · Phạm vi đồ án thu hẹp · duc
**Bối cảnh:** Làm một mình, dưới 3 tháng, trọng tâm realtime & độ tin cậy.
**Quyết định:** chỉ làm quản lý & điều phối sự cố; điểm danh, đặt phòng, sự kiện… là hướng phát triển.
**Hệ quả:** không code tính năng ngoài phạm vi nếu chủ dự án chưa yêu cầu.

---

## D34 · Mở rộng 6 module, thêm `web-push`, bỏ SSO trường (2026-12-06)

- **Bối cảnh:** Chủ dự án yêu cầu bỏ SSO trường (`FR-AUTH-07`), đồng thời triển khai thật 6 module mở rộng (`FR-OUT-01..06`), upload ảnh thật (`FR-REP-08`), Web Push (`FR-ALERT-07`), và thống kê sử dụng tài nguyên (`FR-ADM-06`).
- **Quyết định:** Thêm thư viện `web-push` (và `@types/web-push`) cho `apps/api` để ký VAPID và mã hoá payload theo chuẩn RFC 8291/8292 thay vì tự cài đặt crypto thuần. Upload ảnh lưu cục bộ trong `apps/api/uploads/` (gitignored) kèm kiểm tra magic bytes PNG/JPEG/WebP.
- **Hệ quả:** Không cần dịch vụ trả phí bên thứ ba; chạy được hoàn toàn cục bộ và trên VPS.
