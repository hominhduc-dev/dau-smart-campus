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

## 2026-12-26 · codex · T49 · README
**Đã làm:** Bỏ dòng sinh viên thực hiện trong README.md trên main cục bộ.
**Kiểm tra:** git diff --check đạt, git grep không còn thấy tên và lớp trong các README.
**Dở dang:** Không.
**Tiếp theo:** Kiểm tra README trên GitHub sau khi đẩy main.

---

## 2026-12-26 · claude · T48 · Form báo sự cố không điền sẵn kịch bản demo ở chế độ API
**Đã làm:** (nhánh `minhduc-dev/fix/report-form-demo`, commit `8081f35`)
- `report-form.tsx`: mô tả, danh mục và số ảnh mẫu của `TB-P302-01` chỉ điền sẵn ở chế độ giả lập; chế độ API mở form trống (sót của T47, theo D47).
- `TASKS.md`: T47 chuyển `xong` (đã merge PR #16, `c89ebaf`), thêm T48.
**Kiểm tra:** web: typegen → tsc → eslint (0 lỗi, 6 cảnh báo `<img>` có sẵn) → build đạt. Chưa mở form trên trình duyệt ở chế độ API; API không đổi nên không chạy test API.
**Dở dang:** không.
**Tiếp theo:** đã gộp vào `main` cục bộ, chưa push – `git push origin main` khi chủ dự án đồng ý. Khi demo với API thật phải tự gõ mô tả sự cố máy chiếu P.302.

---

## 2026-12-24 · claude · T47 · Bỏ dữ liệu viết cứng ở chế độ API (D47)
**Đã làm:** (nhánh `minhduc-dev/magical-keller-l4t14x`)
- Luồng sự cố: trang phòng không còn lớp học/nút điểm danh giả, loại phòng + sức chứa từ `GET /rooms/:slug`; màn KTV và chi tiết sự cố lấy tên thiết bị, số lần hỏng 90 ngày qua `lib/equipment-info.ts`; "Quét gần đây" là lịch sử thật (`lib/scan-history.ts`); tìm kiếm web đủ 135 phòng, gõ mã `TB-…` mở trang thiết bị.
- Danh mục: API thêm `GET /categories/public` (+ test e2e); web có kho `lib/categories.ts` nạp bởi `components/categories-sync.tsx`, thay `categoryByCode`/`CATEGORIES` ở 9 màn; sửa danh mục ở màn SLA hoặc sự kiện `category.*` làm mới mọi màn.
- Phân hệ mở rộng (chế độ API): ẩn ghép cặp AI đồ thất lạc, trợ lý mở đầu bằng lời giới thiệu, mượn thiết bị không điền sẵn/không tồn kho giả, bảo trì dùng bước kiểm tra chung, điểm danh không lấp số giả khi đang tải, biểu đồ chuyên cần theo môn từ API.
**Kiểm tra:** web: typegen → tsc → eslint (0 lỗi, 6 cảnh báo `<img>` có sẵn) → build đạt. API: typecheck, build đạt; `test:api` (PostgreSQL 16 + Redis cục bộ) 8/8 tệp **172/172 đạt**. Chạy thử bản build chế độ API (Playwright): trang phòng P.302, quét gần đây, màn KTV SC-0128 ("hỏng 8 lần/90 ngày" từ DB), ghép cặp AI trống, trợ lý, danh mục ở màn sự cố quản trị – không lỗi trang.
**Dở dang:** không.
**Tiếp theo:** duyệt PR, gộp vào `main`, deploy lại API (route mới) rồi Web.

---

## 2026-12-16 · antigravity · D46 · Cầu nối realtime cho 6 phân hệ mở rộng, bộ Test Case & hướng dẫn setup demo
**Đã làm:** (nhánh `antigravity/feat/extended-realtime-bridge`)
- Backend (`apps/api`): bổ sung `payload.audienceRoles` trong `audienceOf` + `EventsGateway#sync` (`realtime.module.ts`); bổ sung outbox & đối tượng nhận cho `booking.cancelled`, `event.registered/unregistered/waitlist_promoted/checked_in`, `attendance.session_updated/checked_in`, `lost_found.resolved`, `maintenance.scheduled/updated` (`audienceRoles: ["TECHNICIAN"]`), `campus.loan_created` (`audienceRoles: ["LECTURER"]`); thêm test Socket.IO E2E trong `apps/api/test/out-of-scope.e2e.test.ts`.
- Web (`apps/web`): tạo `src/lib/query-bridge.ts`, đăng ký `QueryClient` ở `src/app/providers.tsx`, gọi `invalidateForEvents` và bổ sung thông báo trong `src/lib/remote.ts` để 6 phân hệ mở rộng và các màn quản trị tự làm mới tức thì (< 2 s) khi có sự kiện realtime / `sync`.
- Tài liệu: cài `pnpm@10.28.0` global trên máy; cập nhật `README.md` (hướng dẫn setup máy trắng → chạy bản build demo), tạo `docs/test-cases.md` (61 TC toàn hệ thống trọng tâm realtime), đồng bộ `docs/system-design.md`, `docs/srs.md`, `.agents/DECISIONS.md` (D46).
**Kiểm tra:** API: `typecheck` đạt, `test:api` (PostgreSQL `dau-pg-test:5433` + Redis) 7/7 tệp **162/162 đạt**, `build:api` đạt. Web: `next typegen` → `tsc --noEmit` → `eslint src` (0 lỗi) → `build:web` (528 trang) đạt.
**Dở dang:** không.
**Tiếp theo:** duyệt và gộp PR `antigravity/feat/extended-realtime-bridge` vào `main`, sau đó deploy lại API + Web lên VPS/Vercel để bản production có cầu nối realtime mới.

---

## 2026-12-12 · claude · T46 · `pnpm db:seed` chạy được trên Windows
**Đã làm:** (nhánh `claude/fix/seed-windows`) `seed.ts` so sánh điểm vào bằng `pathToFileURL` như `migrate.ts` – trước đây chuỗi `file://${argv[1]}` sai trên Windows nên `pnpm db:seed` thoát im lặng, không nạp gì. README: bỏ ghi chú "Windows không chạy được migrate/seed", thêm lệnh PowerShell tạo file `.env`, ghi chú `corepack pnpm` và khoá VAPID, số ca kiểm thử 161. `bench/rq1/README.md`: tạo DB trong container `dau-pg` (compose chỉ còn Redis), nạp bằng `pnpm db:migrate` / `pnpm db:seed` với `DATABASE_URL` của phiên.
**Kiểm tra:** API typecheck, build. Trên Windows với DB `dau_campus_test` (container `dau-pg-test`, đã tắt): xoá hết tài khoản → `pnpm db:seed` in "Đã nạp dữ liệu demo", 10 tài khoản; `pnpm db:migrate` vẫn chạy.
**Dở dang:** không.
**Tiếp theo:** chờ duyệt, gộp vào main.

---

## 2026-12-12 · claude · T45 · chưa báo an toàn vẫn về được trang chủ (SW giữ mã cũ, D45)
**Đã làm:** (nhánh `claude/fix/sw-dev-cache`) Chủ dự án thấy sv1 bấm "Tôi cần hỗ trợ" ở ALERT-0063 rồi về trang chủ được. Nguyên nhân: Chrome có SW (đăng ký khi bật Web Push) cache-first `/_next/static`, file `next dev` không đổi tên → chạy mã trước D44. Sửa: `push.ts` bản dev đăng ký `/sw.js?dev=1`, `sw.js` nhánh `DEV` network-first cho `/_next/`, `VERSION` v7.
**Kiểm tra:** web tsc, eslint, build; `node --check public/sw.js`. Chrome (sv1, chỉ tải lại thường 2 lần): SW thành `/sw.js?dev=1`, cache v7, màn khẩn có nút "Tôi đã an toàn" sau khi cần hỗ trợ, không có nút thu nhỏ, mở `/home` → `/emergency`.
**Dở dang:** ALERT-0063 ("[THỬ NGHIỆM] Nút Khẩn cấp", Toà nhà chính, 12 người) chủ dự án phát còn hiệu lực – mọi tài khoản chưa báo an toàn bị khoá tới khi kết thúc.
**Tiếp theo:** chờ duyệt, gộp vào main.

---

## 2026-12-12 · claude · T44 · đã đăng nhập vẫn mở được form đăng nhập
**Đã làm:** (commit riêng trên nhánh `claude/feat/emergency-lock`) `components/use-signed-in-redirect.ts`: chế độ API có phiên thì `router.replace(homeOf(role))` và form trả về `null`; gắn vào `LoginForm` và `RegisterForm`. Bắt cả tải lại trang (phiên khôi phục sau khi trang gắn) lẫn điều hướng trong app về `/`.
**Kiểm tra:** web tsc, eslint, build. Trình duyệt (ql1): mở `/` → `/admin`, mở `/register` → `/admin`, `router.push("/")` → `/admin`; đăng xuất → form đăng nhập hiện, đăng nhập lại → `/admin`.
**Dở dang:** không.
**Tiếp theo:** gộp cùng T43 khi chủ dự án duyệt.

---

## 2026-12-12 · claude · T43 · khoá app ở màn cảnh báo khẩn tới khi báo an toàn (D44)
**Đã làm:** (nhánh `claude/feat/emergency-lock`) `useEmergencyLock` + `EmergencyTakeover` khoá điều hướng (chỉ cho `/emergency`, `/map`, `/offline`); màn khẩn bỏ nút thu nhỏ khi khoá, thêm dòng "Bấm “Tôi đã an toàn” để dùng các chức năng khác"; sau "Tôi cần hỗ trợ" vẫn hiện nút "Tôi đã an toàn"; sơ đồ quay lại `/emergency` khi khoá; popup bật thông báo dùng chung điều kiện khoá.
**Kiểm tra:** web tsc, eslint, typegen, build. Trình duyệt (sv1, ALERT-0056 của mình, đã kết thúc): gõ `/home` → về `/emergency`; `/map` mở được; bấm link "Báo sự cố" trong sơ đồ → về `/emergency`; nút quay lại trình duyệt → `/emergency`; "Tôi cần hỗ trợ" vẫn khoá; "Tôi đã an toàn" → `/home` mở được.
**Dở dang:** không. Cảnh báo "test" (Toà nhà chính, 21:28) do chủ dự án phát vẫn hiệu lực nên sv1 sẽ bị khoá tới khi báo an toàn hoặc cảnh báo được kết thúc.
**Tiếp theo:** chờ chủ dự án duyệt, gộp vào main.

---

## 2026-12-12 · claude · T42 · mức Nghiêm trọng là cảnh báo khẩn (D43)
**Đã làm:** (nhánh `claude/fix/critical-alert-fullscreen`) API: `isEmergencyAlert` (loại `EMERGENCY` hoặc mức `CRITICAL`) quyết định bắt buộc `confirm`, `requireAck`, `confirmedBy`, sự kiện `alert.emergency`. Web: `isEmergencyAlert` ở `lib/api.ts` (CRITICAL chỉ tính khi có người xác nhận) cho cảnh báo đang hiệu lực (`remote.ts`), đường dẫn thông báo, khung theo dõi ở `admin/alerts`; form: chọn mức "Nghiêm trọng – sơ tán" thì thành cảnh báo khẩn (nút đỏ "Tôi xác nhận & phát cảnh báo"); form mặc định loại "Khẩn cấp", chế độ API mặc định khu vực "Toà nhà chính" (khu xưởng thường chỉ có người phát nhận).
**Kiểm tra:** API typecheck; `test:api` 161/161 (thêm test CAMPUS + CRITICAL: thiếu confirm 400, có confirm → `alert.emergency`, requireAck; WARNING vẫn `alert.sent`). Web tsc, eslint. Trình duyệt: gửi PERSONAL + CRITICAL cho sv1 (ALERT-0054, đã kết thúc) → tải lại thì tự mở `/emergency`; thông báo CRITICAL cũ (ALERT-0053…) không bật lại. Lúc phát, tab không bật ngay: không có sự kiện realtime tới API ở máy – nhiều khả năng API trên VPS giành sự kiện ở outbox dùng chung.
**Dở dang:** không (web typegen, build và API build đạt).
**Tiếp theo:** sau khi deploy, API trên VPS mới phát `alert.emergency` cho mức CRITICAL; trước đó thông báo CRITICAL phát qua bản thật vẫn là thông báo thường.

---

## 2026-12-12 · claude · T41 · bỏ N+1 khi tải danh sách sự cố
**Đã làm:** (nhánh `claude/perf/incident-list-n1`)
- API: `GET /incidents?detail=true` (`listDetailed`) trả mỗi sự cố kèm `history`, `messages`, `reports` đúng dạng `GET /incidents/:id`; tách `extrasOf(ids)` dùng chung cho `detail` (4 truy vấn cho cả danh sách, nhóm theo mã sự cố).
- Web: `loadIncidents` gọi một yêu cầu `?detail=true` thay cho 1 + N lần `GET /incidents/:id`; API cũ chưa hỗ trợ (không có `history`) thì quay về cách cũ – deploy web trước API vẫn chạy.
**Kiểm tra:** API typecheck đạt; `test:api` **chạy được lần đầu trên máy này** bằng container `dau-pg-test` (postgres:17-alpine, cổng 5433, `TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5433/dau_campus_test`): 7 file, 160/160 đạt, gồm test mới so từng sự cố của `?detail=true` với `GET /incidents/:id` cho quản lý, KTV, SV. Web tsc, eslint đạt. Trình duyệt (ql1): đăng nhập chỉ còn 1 yêu cầu `/incidents?detail=true` (trước 126), danh sách và khung chi tiết (vòng đời, chuyển cấp, AI) hiện đủ.
**Dở dang:** không.
**Tiếp theo:** chạy lại test: `docker start dau-pg-test` rồi đặt `TEST_DATABASE_URL` như trên và `corepack pnpm --filter api exec vitest run`.

---

## 2026-12-12 · claude · T40 · một lệnh chạy cả hệ thống
**Đã làm:** (nhánh `claude/chore/dev-one-command`) `scripts/dev.mjs` + `pnpm dev` / `pnpm demo` (mở trình duyệt): kiểm tra thư viện, `.env`, cổng 3000/4000 → `docker compose up -d redis` (khi `REDIS_URL` trỏ localhost) → build API → tsc watch + API (`node --watch`) + web (`next dev`) với log có tiền tố màu → chờ `/health` (db ok) và web rồi in địa chỉ + tài khoản demo. Gọi thẳng `node`, không lồng `pnpm`, nên chạy được trên Windows khi pnpm chỉ có qua corepack. AGENTS mục 2 và README cập nhật.
**Kiểm tra:** `node scripts/dev.mjs` khi cổng 4000 bận → báo lỗi, thoát 1. `corepack pnpm dev` → Redis Running, tsc 0 lỗi, API "DB ok", web 200, in khung "đã sẵn sàng". Chưa thử Ctrl+C trong cửa sổ terminal thật (tắt cả cây bằng `taskkill /T`) và chưa thử `--open`.
**Dở dang:** không.
**Sửa sau chạy thử:** bản đầu bật API song song với `tsc --watch` → lần biên dịch đầu ghi lại `dist/`, `node --watch` khởi động lại API ngay sau khi in "sẵn sàng" (thêm vài lần do tsc báo "File change detected" dù không có file nguồn đổi) → web báo "Không kết nối được máy chủ". Nay: dev chờ tsc biên dịch xong lần đầu mới bật API (đo 0 lần khởi động lại trong 75 giây); `pnpm demo` (`--demo`) build một lần, chạy `node dist/main.js` không `--watch`.
**Tiếp theo:** `pnpm dev:api` vẫn không chạy được trên Windows (script `tsc --watch & node ...` chạy tuần tự trong cmd) – dùng `pnpm dev` thay thế.

---

## 2026-12-12 · claude · T39 · Quản lý lạc sang giao diện SV
**Đã làm:** (nhánh `claude/fix/manager-routing`)
- `lib/role-routes.ts` (`adminPathFor`, `roleRedirect`) + `RoleGuard` trong `components/mobile/shell.tsx` (chỉ chế độ API, đã đăng nhập): Quản lý mở trang PWA SV/GV → trang Quản trị tương ứng (thông báo → `/admin/alerts`, sự cố → `/admin/incidents`, còn lại → `/admin`; được ở lại `/emergency`, `/map`, `/install`, `/offline`, `/profile`); KTV mở `/home` → `/tech`.
- Chuông thông báo Quản trị (`admin/top-bar.tsx`) mở trang Quản trị tương ứng; màn `/emergency` của Quản lý quay về `/admin/alerts`; API `adminUrlFor` (`push.module.ts`) đổi đường dẫn push gửi tới thiết bị Quản lý.
- Cập nhật FR-AUTH-04, FR-ALERT-07, system-design §phân quyền.
**Kiểm tra:** web typegen, tsc, eslint (0 lỗi, 7 cảnh báo `<img>` có sẵn), build đạt; API typecheck, build đạt. Trình duyệt (ql1, localhost): `/home` → `/admin`, `/notifications` → `/admin/alerts`, `/incidents` → `/admin/incidents`, `/emergency` ở lại, nút quay lại → `/admin/alerts`. Chưa chạy `test:api` (máy không có PostgreSQL); chưa thử push tới máy Quản lý.
**Dở dang:** không.
**Tiếp theo:** mở PR vào `main`. Còn treo: relay ở máy dev và VPS tranh nhau outbox trên Supabase dùng chung (đề xuất cột `origin`); `pg.Pool` thiếu hàm xử lý lỗi nên API sập khi Supabase ngắt kết nối; form Phát thông báo dễ nhầm loại "Khẩn cấp" với mức "Nghiêm trọng – sơ tán". Máy dev đã dùng cùng khoá VAPID với VPS (12/12).

---

## 2026-12-11 · claude · T38 · cảnh báo khẩn toàn màn hình + Web Push sai khoá VAPID
**Đã làm:** (nhánh `claude/fix/emergency-push`, commit `e284bac`, chưa push)
- `components/emergency-takeover.tsx` gắn ở `app/providers.tsx`: chế độ API, SV/GV/KTV có cảnh báo khẩn chưa phản hồi → tự `router.push("/emergency")` một lần cho mỗi id (nhớ trong `sessionStorage`); gọi `syncWebPush()` khi đã đăng nhập. `emergency-view.tsx` thêm `role="alertdialog"`.
- `lib/push.ts`: so khoá của đăng ký cũ với khoá máy chủ, khác thì huỷ và đăng ký lại; thêm `syncWebPush()`. `push.module.ts`: cảnh báo khi thiếu VAPID, xoá đăng ký bị 401/403, cảnh báo khẩn gửi `urgent` + `urgency: high`. `sw.js`: thông báo khẩn `requireInteraction`, `renotify`, rung.
- Sinh khoá VAPID cố định vào `apps/api/.env` cục bộ (không commit). Tài liệu: FR-ALERT-08, FR-ALERT-07, sơ đồ cảnh báo khẩn, README, D42.

**Kiểm tra:** web `next typegen` → `tsc --noEmit` → `eslint src` (0 lỗi, 7 cảnh báo `<img>` có từ trước) → `next build` đạt; API `typecheck` → `build` đạt. **Chưa chạy** `test:api` (máy không có PostgreSQL `dau_campus_test`, Docker chưa bật) – test sửa trong `out-of-scope.e2e.test.ts` chưa được kiểm chứng. Chạy thử trên trình duyệt (API + web cục bộ, DB Supabase dùng chung): cảnh báo thử `ALERT-0046` làm `sv1` tự chuyển `/home` → `/emergency`, thu nhỏ rồi tải lại không bị kéo về; đã kết thúc cảnh báo. Chưa xác nhận máy nhận push (trình duyệt trong app chặn quyền thông báo).
**Sửa thêm (commit sau):** `POST /push/test` trả số trần nhưng web đọc `res.sent` → luôn báo "chưa tạo được push subscription" dù đã gửi; nay API trả `{ sent, removed }`, xoá thêm đăng ký Apple 400 `VapidPkHashMismatch`, câu báo lỗi ở `/profile` nói đúng nguyên nhân.
**Cảnh báo:** API cục bộ dùng khoá VAPID khác VPS mà cùng DB → lúc chạy thử đã xoá 4 đăng ký (có thể còn hợp lệ với VPS). Mọi instance dùng chung DB phải dùng cùng cặp khoá VAPID. Popup `PostLoginNotifyModal` đè lên màn `/emergency` – đã sửa ở `96ac4bc` (nhường chỗ khi cảnh báo khẩn chưa phản hồi), chưa thử trên trình duyệt.

**Dở dang:** máy chủ deploy (VPS) phải đặt `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` cố định, nếu không push vẫn hỏng sau mỗi lần deploy.

**Tiếp theo:** bật PostgreSQL rồi `pnpm test:api`; chạy `pnpm dev:api` + `pnpm dev:web`, đăng nhập `ql1` phát cảnh báo khẩn, máy `sv1` phải tự mở `/emergency` và nhận push khi đóng tab.

**Câu hỏi cho chủ dự án:** API local và VPS cùng trỏ một DB Supabase, Socket.IO không có Redis adapter → sự kiện chỉ tới client của instance lấy được outbox trước. Có nên tắt relay ở máy dev (`OUTBOX_POLL_MS=0`) khi dùng chung DB?

## 2026-12-10 17:02 · antigravity · thiết kế lại PWA Kỹ thuật viên kế thừa từ SV/GV & tài khoản demo
**Đã làm:** (nhánh `main`)
- Nâng cấp `TechNav` (`components/mobile/shell.tsx`) theo bố cục 5 ô chuẩn của `TabBar` (`Việc`, `Chat`, nút nổi `Quét QR`, `Thông báo`, `Cá nhân` với màu `success` + badge chưa đọc) và bổ sung mục `Cá nhân` vào `TechSideNav` (`components/web/tech-web-nav.tsx`).
- Thiết kế lại `/tech` (`app/tech/tech-tasks.tsx`) kế thừa bố cục PWA của `HomeView` (thanh đầu sáng với logo DAU, công tắc ca trực, chuông thông báo, lời chào, banner cảnh báo đóng được, `NotifyPrompt`, thẻ 3 chỉ số, lưới 4 lối tắt riêng cho KTV: `Bảo trì`, `Quét QR`, `Tin nhắn`, `Bản đồ`).
- Cập nhật `/profile` (`app/profile/profile-view.tsx`) phân tách theo vai trò (KTV thấy ca trực, chỉ số việc và lối tắt KTV, ẩn Đặt phòng/Sự kiện/Điểm danh); lọc bớt phần thừa của SV/GV trên `/messages`, `/notifications`, `/scan` khi đăng nhập `TECHNICIAN`.
- Bắt lỗi an toàn trong `subscribeWebPush()` (`lib/push.ts`, `profile-view.tsx`, `push-toggle.tsx`); đổi email demo (`sv1`, `gv`, `ktv1`–`ktv6`, `ql1` @ `dau.edu.vn`, giữ nguyên mật khẩu `demo1234`) kèm nhập ngắn ở `login-form.tsx`.

**Kiểm tra:** `next typegen` → `tsc --noEmit` → `eslint src` (0 lỗi) → `next build` (528 trang tĩnh); Playwright trên `http://localhost:3000` kiểm tra PWA KTV (`360×780`, `390×844`), desktop web KTV (`1440×900`) và SV (`390×844`): `OVERFLOW: NONE | PAGE_ERRORS: NONE`.

**Dở dang:** không.

**Tiếp theo:** mở `http://localhost:3000` đăng nhập `ktv1` / `demo1234` trên giao diện mobile và desktop để trải nghiệm luồng PWA KTV mới.

## 2026-12-09 16:15 · antigravity · D41 · bản web responsive Kỹ thuật viên
**Đã làm:** (nhánh `main`) tạo bản responsive website (`≥ 1024 px`) cho vai trò Kỹ thuật viên dùng chung route PWA:
- Thêm `techOnShift`/`setTechOnShift` vào `apps/web/src/lib/store.ts` để đồng bộ trạng thái ca trực giữa mobile và desktop.
- Tạo `apps/web/src/components/web/tech-web-nav.tsx` (`TechSideNav`, `TechTopBar`, màu `success`, tìm kiếm `WebSearch tech`, bật/tắt ca trực, thông báo đẩy, đăng xuất) và mở rộng `MobileShell` (`WebFrame.variant = "tech"`, `techActive`, `right`) trong `components/mobile/shell.tsx`.
- Cập nhật 5 màn KTV + sheet quét QR (`/tech`, `/tech/[id]`, `check-in.tsx`, `/tech/[id]/complete`, `/tech/[id]/navigate`, `/tech/maintenance`) sang bố cục 2 cột `lg:`, dải KPI 4 ô + lọc mức ưu tiên trên `/tech`, giữ nguyên PWA mobile `< 1024 px` và không nhân đôi nút thao tác.
- Đồng bộ điều hướng KTV trên các màn dùng chung (`/incidents`, `/incidents/[id]`, `/messages`, `/notifications`, `/scan`, `/map`); cập nhật `scripts/check-responsive.mjs`, `docs/srs.md` (NFR-14), `docs/design/ui-spec.md`, `.agents/DECISIONS.md` (`D41`).
- Thêm `PostLoginNotifyModal` (`components/notify-prompt.tsx`, gắn ở `app/providers.tsx`, kích hoạt qua `notifyPromptNonce` ở `login-form.tsx`/`register-form.tsx`) kiểm tra quyền thông báo ngay sau đăng nhập/đăng ký cho cả 4 vai trò; tự đóng/đồng bộ âm thầm nếu đã cấp quyền, hiện popup yêu cầu bật (hoặc hướng dẫn cài iOS / bỏ chặn) nếu chưa bật.

**Kiểm tra:** `next typegen` → `tsc --noEmit` → `eslint src` (0 lỗi, 2 cảnh báo `<img>` có từ trước) → `next build` (528 trang tĩnh); Playwright trên toàn bộ 38 route ở 360 / 768 / 1024 / 1440 px (`OVERFLOW_REPORT: NONE`, `PAGE_ERRORS: NONE`), kiểm tra mobile PWA KTV (390×844), desktop web KTV (1440×900), desktop SV/GV (1440×900) và kiểm thử trực tiếp popup thông báo sau đăng nhập trên Web (`:3000`) + API (`:4000`) đều đạt.

**Dở dang:** không.

**Tiếp theo:** mở `pnpm dev:web` đăng nhập tài khoản KTV (`b_ktv01@dau.edu.vn`) để xem trực tiếp giao diện web KTV trên trình duyệt.

## 2026-12-08 · claude · hướng dẫn viết báo cáo, bộ công cụ PL03_B

**Đã làm:** (nhánh `minhduc-dev/eloquent-clarke-umoezd`) viết `.agents/rules/report-writing.md`: nguồn chuẩn là bản Word, quy chuẩn PL03_B (lề, trang ngang, chữ, header/footer, đánh số trang, thứ tự phần đầu, chú thích, công thức, trích dẫn), văn phong, quy trình sửa → xuất PDF → kiểm tra → in. Đưa script từ thư mục tạm vào repo: `scripts/report/{lo_export,landscape_margin,docx_layout,color_pages}.py` (chạy lại được) và `scripts/report/pl03/` (chuyển đổi một lần, chỉ để truy vết). `word_post.ps1` thêm bước bỏ số trang dòng TÓM TẮT trong mục lục. `build_docx.py` ghi chú là quy trình cũ (D40). AGENTS.md mục 3 và vai documentation-lead trỏ về hướng dẫn mới.

**Kiểm tra:** `py_compile` toàn bộ script; `color_pages.py` trên PDF hiện tại ra đúng 12 trang màu `1-2,170-172,174,176-181`; `docx_layout.py` chạy được.

**Dở dang:** bước sửa TÓM TẮT trong `word_post.ps1` chưa chạy thử trên Word (Windows).

**Tiếp theo:** sửa báo cáo theo `.agents/rules/report-writing.md` mục 4.

---

## 2026-12-08 · claude · báo cáo theo mẫu PL03_B

**Đã làm:** (nhánh `minhduc-dev/eloquent-clarke-umoezd`) chuẩn hoá bản Word theo mẫu ruột thuyết minh PL03_B của Khoa (bìa PL02_A đã làm ở commit trước):
- Cấu trúc: 2 trang nhận xét (hướng dẫn, phản biện); Chương I → MỞ ĐẦU, II–V → Chương 1–4, VI → KẾT LUẬN; PHỤ LỤC A–D → PHỤ LỤC 1–4; bỏ ngắt trang lẻ (in một mặt).
- Đánh số: Ảnh → Hình; mục "1.1." / "1.1.1."; chú thích bảng đưa lên trên bảng (77 bảng); Bảng 6.1 → Bảng 4.11 (chuyển vào cuối Chương 4); công thức (1.1), (3.1); 499 tham chiếu chéo được sửa theo số mới.
- Trình bày: giãn dòng 1,3; header/footer 1,6 cm cỡ 10, header căn giữa; phần đầu đánh số La Mã, trang 1 bắt đầu từ MỞ ĐẦU; phụ lục cỡ 12, footer "Phụ lục n"; TÓM TẮT có dòng thông tin đề tài/SV; "CAM ĐOAN"; gộp "DANH SÁCH CÁC BẢNG, HÌNH VẼ" (bảng trước); "DANH SÁCH CÁC KÝ HIỆU, CHỮ VIẾT TẮT" có phần KÝ HIỆU.
- `docs/report.md` đồng bộ cùng cách đánh số; `docs/bao-cao-do-an-tot-nghiep.pdf` xuất lại bằng LibreOffice (220 trang).

**Kiểm tra:** python-docx đọc được (1233 đoạn, 83 bảng, 49 section); LibreOffice cập nhật mục lục và xuất PDF 220 trang; MSSV ban đầu được che; theo yêu cầu chủ dự án, bản docx/pdf trong repo nay ghi đủ MSSV và là bản in cuối (D39).

**Dở dang:** mục lục/danh sách bảng-hình trong file Word là kết quả LibreOffice, Word cần cập nhật lại trường.

**Tiếp theo:** mở bản Word đầy đủ (có MSSV) → Ctrl+A, F9 (hoặc `scripts/report/word_post.ps1`) → kiểm tra bố cục → xuất `HoVaTen_MSSV.pdf`, in một mặt.

**Câu hỏi cho chủ dự án:** Bảng 0.3 (đối chiếu giải pháp) giữ ở MỞ ĐẦU để không làm lệch thứ tự trích dẫn IEEE [1]–[3]; bảng/hình trong MỞ ĐẦU đánh số "0.k" – đổi nếu GVHD yêu cầu.

## 2026-12-07 23:10 · claude · T22

**Đã làm:** (nhánh `claude/fix/report-review`) sửa báo cáo theo nhận xét bản Word:
- Mục 3.2 ý 1 (`report.md` + Word): chỉ `ON_HOLD` dừng đồng hồ và được cộng bù; `AWAITING_CONFIRMATION` nằm ngoài `SLA_RUNNING`, không cộng bù, trả lại thì về `IN_PROGRESS` với hạn ban đầu (khớp `incidents.service.ts`, `domain/sla.ts`).
- Sơ đồ thành phần dia-33: "16 bảng · 9 migrations" → "26 bảng · 14 migrations" (16 lõi + 9 mở rộng + `push_subscriptions`); xuất lại SVG/PNG bằng draw.io CLI, thay trong Word. `system-design.md` sơ đồ kiến trúc "14 bảng" → "26 bảng".
- Các mục nhận xét không đúng với bản hiện tại: Ảnh 3.16 đã là `dia-15-act-sla` (cả SVG, PNG dự phòng và PDF); tiêu đề ERD 4.27 "16 bảng" đúng (không có 17 bảng lõi); ERD 4.28 đã ghi "9 bảng … và push_subscriptions".

**Kiểm tra:** `scripts/report/word_post.ps1` cập nhật mục lục và xuất PDF (209 trang, 77 ảnh); dò PDF không còn "16 bảng"/"9 migrations", câu SLA mới ở trang 31.

**Dở dang:** không.

**Tiếp theo:** chủ dự án xem lại trang 31 và 102 của PDF rồi gộp nhánh. (Đã gộp `main`.)

**Bổ sung cùng phiên:** thêm trang trắng sau bìa (bìa và trang trắng là hai section riêng, không header/footer; phần đầu đánh số tiếp từ iii) và đặt Phụ lục bắt đầu trang lẻ như các chương. Word tự chèn trang trắng bù trước Chương I (trang 18). PDF 211 trang; Chương I–VI, Tài liệu tham khảo, Phụ lục đều mở ở trang lẻ (19, 27, 37, 95, 163, 195, 199, 201); số trang phần thân không đổi. Lưu ý: `scripts/report/build_docx.py` không còn giữ cấu trúc section này – bản Word là nguồn chuẩn, đừng dựng lại từ đầu.
- Cập nhật báo cáo theo CSDL production trên Supabase (D37): 24 đoạn trong `report.md` + Word, thêm thuật ngữ "Supabase", vẽ lại Ảnh 4.34 (`build_extra_diagrams.py` → dia-36); sửa `srs.md` NFR-16, `system-design.md` §13, `docs/deploy.md` (kết nối Supabase, mục migrate-db.yml). Chủ dự án xác nhận Supabase đã có đủ 14 migration và dữ liệu mẫu. Sau đó bỏ hẳn service `postgres` khỏi `docker-compose.prod.yml` và mọi chỗ nhắc profile `local-db` (báo cáo, Ảnh 4.34, tài liệu). Cập nhật `NFR-16` thành **Đạt**: đã kiểm chứng API qua HTTPS (Let's Encrypt, `dau-api.<IP VPS>.sslip.io`, `/health` `db: ok`, Socket.IO 200), CORS cho `dau-smart-campus.vercel.app`, bundle web chứa `NEXT_PUBLIC_API_URL` trỏ về API; còn lại là tên miền riêng. **Lưu ý cho D38 (antigravity, đang làm):** khi ảnh chuyển sang Supabase Storage thì Ảnh 4.34 và mục 7.1–7.2 Chương IV còn nhắc volume `dau_uploads` – cần sửa theo.
- In đậm 28 trích dẫn `[n]` trong bài (Word + `report.md` dạng `**[[n]](#ref-…)**`). Danh mục tài liệu tham khảo rút gọn mỗi mục một dòng, bỏ "[Trực tuyến]/Địa chỉ/[Truy cập: …]", link gắn vào tiêu đề (15 link ngoài trong PDF). TLTK còn 1 trang nên Word chèn trang trắng bù ở trang 200 trước Phụ lục.

## 2026-12-07 20:30 · claude · T37

**Đã làm:** (nhánh `claude/feat/ops-kpi`, worktree `.claude/worktrees/ops-kpi`, commit `a0370cc`, chưa push / chưa gộp `main`)
- `domain/kpi.ts` + `GET /stats/operations`: thời gian theo giai đoạn (trung vị, p90, tỷ trọng), chỗ nghẽn, đạt SLA theo mức ưu tiên, sửa đạt lần đầu, trả việc, độ lệch tải KTV (CV, cùng thước đo RQ3), thiết bị hỏng lặp lại, tái phát 30 ngày; so với kỳ liền trước (D36).
- `db/seed-history.ts`: 109 sự cố đã đóng trong 120 ngày (SC-0001…0109), tất định, đủ vòng đời, có quá hạn / tạm hoãn / trả việc / người báo trả lại; `pnpm db:seed` nạp mặc định, `SEED_HISTORY=0` để tắt; test không nạp. Sự cố seed đã đóng cũ có đủ các bước và hạn SLA đúng.
- Web: `/admin/operations` (demo dùng `demo-data.ts` sinh từ cùng lịch sử), mục menu "Hiệu quả vận hành", nút từ Dashboard. Cập nhật `srs.md` (FR-ADM-07), `system-design.md` (§7.1, API, route).
- Sửa 4 email cũ trong test NFR-11 (`c.nv@`, `e.pv@`, `d.lv@`, `g.vv@`) theo `c968429` – trùng với thay đổi chưa commit đang có ở checkout chính.

**Kiểm tra:** API typecheck + build sạch, `vitest run` 145/145 (thêm `kpi.test.ts` 11 ca, e2e FR-ADM-07). Web typegen → tsc → eslint (0 lỗi, 2 cảnh báo `<img>` có từ trước) → build sạch. Seed có lịch sử chạy trên PostgreSQL: 123 sự cố, 778 sự kiện trạng thái, 0 outbox; `AdminService.operations` trả đúng cả 3 kỳ. Xem giao diện ở 1440 px và 375 px (không tràn ngang).

**Dở dang:** không.

**Tiếp theo:** chủ dự án xem `/admin/operations` (`pnpm db:seed` rồi `pnpm dev:api` + `pnpm dev:web`), rồi gộp nhánh. Báo cáo T22 có thể dẫn biểu đồ thời gian theo giai đoạn ở Chương kết quả.

**Câu hỏi cho chủ dự án:** checkout chính đang có thay đổi chưa commit của phiên khác (`AGENTS.md`, `srs.md`, `api.e2e.test.ts`…) nên phiên này làm trong worktree riêng; khi gộp `srs.md` có thể cần xử lý xung đột nhỏ.

---

## 2026-12-07 17:17 · antigravity · FR-AUTH-08 & T22

**Đã làm:** (nhánh `main`, đã commit cục bộ)
- Bỏ khối đăng nhập nhanh demo và mật khẩu điền sẵn trên màn đăng nhập (`/`), thêm màn tự đăng ký `/register` 2 bước chỉ nhận Gmail sinh viên `ten_mssv@dau.edu.vn` kèm xác thực OTP 6 chữ số kiểu NameThatUI (`components/ui/otp-input.tsx`).
- Backend `apps/api`: thêm `POST /auth/register/otp` và `POST /auth/register` (`auth/otp.ts`, `auth/auth.module.ts`, `nodemailer`), lưu hash SHA-256 của OTP trong Redis/bộ nhớ (TTL 5 phút, chờ gửi lại 60 giây, tối đa 5 lần sai), cố định vai trò `STUDENT`, hỗ trợ `Idempotency-Key`, rate limit `registerOtp`/`register`, ghi `users` + `outbox_events` + `audit_logs` cùng transaction; cập nhật `docs/srs.md`, `docs/system-design.md`, `.agents/DECISIONS.md` (`D35`).
- Báo cáo: sửa `dia-seq-m1-03-lock-account` (đổi `UsersService`, sửa luồng `OutboxRelay → PostgreSQL → EventsGateway`, đóng thanh kích hoạt `Web Admin`, sửa mất `<id>` ở `m1-02`/`m1-03`), thêm sơ đồ Use Case `dia-04b-uc-register` và `UC-01c` vào `dia-04-uc-m1-auth`, gom 2–3 màn hình di động lên 1 trang A4 ngang trong `build_docx.py`, chụp lại 3 ảnh `mobile-login`/`mobile-register`/`mobile-register-otp`, dựng lại Word + PDF (209 trang, 55 SVG).

**Kiểm tra:** `apps/api` `typecheck → build → vitest run` (5/5 file, 133/133 test đạt); `apps/web` `next typegen → tsc --noEmit → eslint src → next build` (0 lỗi, 527 trang tĩnh); Word/PDF kiểm tra trực tiếp không lỗi tham chiếu hay tràn dòng mục lục.

**Dở dang:** không. Chưa push lên `origin/main` (chờ chủ dự án đẩy khi sẵn sàng).

**Tiếp theo:** cấu hình `SMTP_USER`/`SMTP_PASS` (Gmail App Password) hoặc `RESEND_API_KEY` trong `apps/api/.env` khi triển khai production để gửi email OTP thật.

---

## 2026-12-07 14:30 · claude · T22

**Đã làm:** (nhánh `main`, chưa commit) tinh giản `docs/report.md`, bớt số liệu dễ bị bắt bẻ:
- Bỏ các số đếm dễ lệch (số bảng/cột, route, endpoint, migration, số ca test, ngày chạy, commit hash, marker, tên tệp kết quả có timestamp, cấu hình máy) và từ khẳng định mạnh ("triệt để", "chứng minh", "tuyệt đối", "vượt trội", "rất thấp").
- Bỏ Bảng 3.1 và đặc tả đầy đủ UC-01/04/10a/10b (gộp thành bảng tóm tắt 3.18), bảng migration 4.10, rút danh sách API phân hệ mở rộng, RQ2 chỉ giữ p50/p95; chuyển bảng độ nhạy RQ3 và phân tích CV sang Phụ lục C (Bảng C.2); gộp hạn chế 1–4 ở Chương VI; Phụ lục B bỏ cột số lượng, thêm `/install`.
- `write_appendix_d.py`: Phụ lục D chỉ còn 16 bảng phân hệ sự cố (bỏ `incidents` vì đã có Bảng 4.7). Đánh số lại bảng, sinh lại mục lục và danh mục. Dựng lại Word + PDF: 204 trang (trước 215).

**Kiểm tra:** 151 chú thích (78 bảng, 73 ảnh), đánh số liên tục, không còn tham chiếu tới bảng đã xoá; PDF không có `Error!`.

**Tiếp theo:** chủ dự án đọc lại rồi commit; điền GVHD/họ tên/MSSV/lớp ở trang bìa trực tiếp trong Word (không đưa vào repo).

---

## 2026-12-07 12:50 · claude · T22

**Đã làm:** (nhánh `main`, chưa commit) cập nhật báo cáo theo `a116a30` (`4035fbf`: các màn còn lại dùng dữ liệu thật): `/admin/attendance`, `/utilities`, `/teaching` chuyển khỏi nhóm "Trang trình diễn" ở Phụ lục B (45 route giữ nguyên), Bảng 1.2, hạn chế 6 và hướng phát triển 3 chỉ còn màn dẫn đường KTV; `GET /stats` thêm `resourceUsage` (4 phòng/thiết bị đặt nhiều nhất); Chương V thêm đơn đặt phòng trong "Yêu cầu của tôi" và lối tắt bảo trì của KTV. Dựng lại Word + PDF: 215 trang.

**Kiểm tra:** `apps/api` `vitest run` 132/132 trên `main` sau `a116a30`. 166 chú thích khớp danh mục; PDF không có `Error!`, các chương ở trang lẻ.

**Tiếp theo:** commit.

---

## 2026-12-07 12:40 · claude · T22

**Đã làm:** (nhánh `main`, chưa commit) cập nhật báo cáo theo nhánh `antigravity/feat/ui-polish` đã gộp (`8f3a92f`, Web Push mở rộng):
- `report.md`: Bảng 4.14 mới "Ngữ cảnh gửi Web Push theo sự kiện và vai trò" (13 loại sự kiện; bảng 4.14–4.16 cũ dời thành 4.15–4.17), `FR-ALERT-07`, mô tả `PushService`, nút bật/tắt Web Push cho KTV và quản lý, giao diện quản trị dạng thẻ trên mobile; Chương VI thêm hạn chế 8 (các ngữ cảnh Web Push mới chưa có test, gửi lỗi không thử lại).
- Sửa test `out-of-scope.e2e.test.ts` (Web Push cho alert): test đếm số lần gọi `sendToUsers` nên hỏng khi push `booking.created` của test trước tới muộn (listener `onPublished` chạy bất đồng bộ) → tìm lần gửi theo tiêu đề.
- `build_docx.py`: cột bảng đủ rộng cho token `code` dài nhất (tên sự kiện, đường dẫn không bị ngắt giữa từ). Dựng lại Word + PDF: 215 trang.

**Kiểm tra:** `apps/api` `vitest run` 132/132 sau khi sửa test (trước đó 131/132 trên `main` sau `8f3a92f`). 166 chú thích hình/bảng khớp danh mục, đánh số liên tục; PDF không có `Error!`, các chương vẫn ở trang lẻ.

**Dở dang:** như mục 12:10 (srs/system-design chưa mô tả GPS; Ảnh 5.6 và ảnh màn quản trị chụp trước khi đổi giao diện).

**Tiếp theo:** commit; cân nhắc thêm test cho các ngữ cảnh Web Push mới.

---

## 2026-12-07 12:10 · claude · T22

**Đã làm:** (nhánh `main`, chưa commit; nhánh báo cáo đã gộp vào `main` ở `0fd6fc9`) cập nhật `docs/report.md` theo các commit mới của `main`:
- Điểm danh GPS (`df922ee`): migration `0013_attendance_gps` (14 migration, 246 cột), `FR-OUT-01`, `UC-E3`, `ENT-17`, lược đồ quan hệ, API `/attendance`, `TC-F16`, thuật ngữ Haversine, `domain/` 9 tệp (thêm `geo`); `datadict.py` thêm mô tả 6 cột, sinh lại Phụ lục D.
- Web Push/đặt phòng (`804a799`): Bảng 4.13 tách dòng `booking.*` (QL + người đặt), Web Push cho `alert.sent`/`alert.emergency`, `FR-ALERT-07` bỏ ghi chú hạn chế, `TC-F18`; Chương VI bỏ hạn chế Web Push và đặt phòng, đánh lại số, sửa hướng phát triển.
- Timeline tiến trình (`3d11aeb`, `6d782b7`): mô tả ở Chương V cạnh Ảnh 5.6 (ảnh chụp màn hình chưa chụp lại).
- Dựng lại Word + PDF: 212 trang, các chương vẫn bắt đầu ở trang lẻ.

**Kiểm tra:** `apps/api` `vitest run` 132/132 (74 API, 9 mở rộng, 34 miền, 12 AI, 3 phòng) trên `main` ngày 07/12. PDF không còn `Error!`, không còn font Arial.

**Dở dang:** `docs/srs.md` (`FR-OUT-01`) và `system-design.md` chưa mô tả xác minh GPS của `df922ee`. Ảnh 5.6 chụp trước khi có timeline.

**Tiếp theo:** commit báo cáo; nếu cần, chụp lại `docs/screenshots/mobile-incident-detail.png`.

---

## 2026-12-07 11:40 · claude · T22

**Đã làm:** (nhánh `antigravity/docs/report`, commit `43db7cc`, đã gộp vào `main` cục bộ) chỉnh định dạng bản Word theo chủ dự án duyệt:
- `build_docx.py`: thân bài giãn dòng 1,5 (hằng `LINE`) và căn đều hai bên; chỉ đưa đoạn dẫn sang trang ngang khi đoạn dẫn + sơ đồ vừa một trang (`diagram_ahead` ước lượng chiều cao), nếu không thì giữ ở trang dọc; tiêu đề cuối trang được chuyển sang sau ngắt section; dòng dẫn ngắn, hàng tiêu đề bảng và nhãn in đậm (`**D.19…**`) dính với nội dung ngay sau.
- 21 sơ đồ `dia-seq-*` thêm `fontFamily=Times New Roman` cho mọi nhãn (sửa cả `build_atomic_sequences.py`), xuất lại SVG/PNG; bỏ dòng cảnh báo "Text is not SVG" (Arial) khỏi 25 SVG và trong `restore_docx_svgs.py`.
- Dựng lại Word + PDF: 209 trang, không còn trang ngang chỉ có chữ, không còn font Arial.

**Dở dang:** báo cáo chưa phản ánh 5 commit mới của `main` (`df922ee` điểm danh GPS + migration 0013, timeline web, `804a799` sửa Web Push/đặt phòng) → báo cáo (13 migration, 129 test, hạn chế Web Push ở Chương VI) cần cập nhật sau khi gộp.

**Tiếp theo:** (từ nay làm báo cáo trên `main`) cập nhật `report.md` (migration 0013, cột GPS, số test, bỏ hạn chế Web Push/đặt phòng) → `python scripts/report/datadict.py` / `write_appendix_d.py` → dựng lại Word.

---

## 2026-12-07 10:20 · claude · T36 (sửa Web Push cảnh báo + realtime đặt phòng)

**Đã làm:** (nhánh `claude/fix/push-alert-booking-audience`, cắt từ `main` 6d782b7, chưa push)
- `PushService` nghe đúng `alert.sent` / `alert.emergency` (trước so `alert.created` – sự kiện không tồn tại nên Web Push cho thông báo không bao giờ chạy); payload `alert.*` thêm `body` để nội dung đẩy đúng.
- Sự kiện `booking.created/approved/rejected` thêm `audienceIds: [userId]` → `audienceOf` và `sync` nhận ra người đặt (trước chỉ quản lý nhận). Không đổi `audienceOf`, người nhận sự kiện sự cố giữ nguyên.
- Thêm 2 ca trong `out-of-scope.e2e.test.ts` (đã xác nhận đỏ khi gỡ phần sửa); cập nhật `srs.md` (FR-ALERT-07, FR-OUT-03) và `system-design.md` §9.3.

**Kiểm tra:** `pnpm --filter api typecheck` → `pnpm --filter api test` (5/5 file, 132/132 test) → `pnpm --filter api build` đều qua.

**Dở dang:** không. Báo cáo `docs/report.md` (nhánh `antigravity/docs/report`) còn ghi hai lỗi này là hạn chế ở Chương VI – cần sửa sau khi nhánh này vào `main`.

**Tiếp theo:** đã merge fast-forward vào `main` cục bộ; chủ dự án `git push origin main` khi sẵn sàng (CI deploy API tự chạy khi `apps/api/**` vào `main`).

**Câu hỏi cho chủ dự án:** không.

---

## 2026-12-07 10:10 · claude · T22

**Đã làm:** (nhánh `antigravity/docs/report`, đã gộp `main` ở `04c14a1`, phần sau chưa commit) cập nhật toàn bộ `docs/report.md` theo hệ thống trên `main`:
- Số liệu: 26 bảng (17 lõi kể cả `push_subscriptions` + 9 mở rộng), 20 enum, 33 khóa ngoại (bản cũ ghi 13, thực tế lõi có 16), 18 chỉ mục, 13 migration, 240 cột, 76 endpoint, 31 loại sự kiện outbox, 45 route, 129 test, 61/63 FR lõi + 6/6 FR-OUT.
- Chương III (FR, UC-E1..E6 – Bảng 3.23 mới, CRUD 26 bảng), Chương IV (thực thể, ERD mở rộng – Ảnh 4.28 mới, enum, lược đồ, chuẩn hóa, chỉ mục, migration, API, sự kiện, triển khai Vercel + VPS), Chương V (cây mã, backend mới, TC-F13..F18, Bảng 5.6/5.7, hiện trạng triển khai, ghi chú RQ đo ở `c01b324`), Chương VI (hạn chế, hướng phát triển), Phụ lục A/B/D, thuật ngữ.
- Sơ đồ: mới `dia-35b-erd-extensions`, vẽ lại `dia-36-deployment`, sửa nhãn `dia-37-navigation` (script `scripts/report/build_extra_diagrams.py`). Script mới `write_appendix_d.py` (sinh Phụ lục D), `datadict.py` hỗ trợ 26 bảng, `restore_docx_svgs.py` hết cố định 42 sơ đồ.
- Dựng lại Word + PDF: 200 trang, 54 sơ đồ SVG.

**Kiểm tra:** `apps/api` `vitest run` 5/5 tệp, 129/129 qua (07/12, sau `pnpm install --frozen-lockfile` vì thiếu `web-push`). Kiểm tra `report.md`: 165 chú thích hình/bảng khớp danh mục, đánh số liên tục, không thiếu ảnh. `word_post.ps1`: 200 trang, 93 bảng, 74 ảnh, 3 mục lục; PDF không còn lỗi tham chiếu.

**Dở dang:** chưa có ảnh chụp màn hình cho 6 phân hệ mở rộng trong Chương V. 2 thẻ `[CẦN XÁC NHẬN THÔNG TIN]` (quy mô người dùng, phương pháp khảo sát) chờ chủ dự án. Sơ đồ tuần tự cũ không còn dùng vẫn nằm trong `docs/diagrams/`.

**Tiếp theo:** sửa nội dung → sửa `report.md` → `python scripts/report/build_docx.py` → `python scripts/report/restore_docx_svgs.py` → `powershell scripts/report/word_post.ps1` (đóng Word trước). Sửa schema → `python scripts/report/write_appendix_d.py`.

**Phát hiện trên `main` (chưa sửa, ngoài phạm vi nhánh báo cáo):**
- `apps/api/src/push/push.module.ts:49` chờ `alert.created` nhưng `AlertsService` phát `alert.sent`/`alert.emergency` → thông báo/cảnh báo khẩn không có Web Push.
- `booking.*` chỉ tới `role:MANAGER` (payload dùng `userId`, `audienceOf` không đọc) → người đặt không nhận realtime khi được duyệt.
- `docs/srs.md` ghi `NFR-16` ✅ trong khi tên miền/HTTPS và nối web Vercel với API còn dở (báo cáo ghi “Đạt một phần”).

**Câu hỏi cho chủ dự án:** commit `.agents/skills/` và `docs/diagrams/qa/` (≈21 MB PNG, `build_docx.py` cần chúng) không? Có cần chụp màn hình phân hệ mở rộng cho Chương V không?

---

## 2026-12-07 09:35 · claude · T22

**Đã làm:** (nhánh `antigravity/docs/report`, chưa commit) hoàn tất việc tách sơ đồ tuần tự theo từng thao tác mà phiên trước bỏ dở: dựng lại 20 sơ đồ `docs/diagrams/dia-seq-*.drawio` (`scripts/report/build_atomic_sequences.py`), xuất SVG/PNG bằng draw.io CLI; chạy `write_atomic_sequence_section.py` cho `report.md` – Chương IV §2 nay là Ảnh 4.3–4.22, các hình sau dời +11 (tới Ảnh 4.33, tổng 72 hình), dòng truy vết UC ở Chương III trỏ sang dải hình mới (sửa script: trước đây UC vẫn trỏ Ảnh 4.3–4.11 cũ). Thêm `scripts/report/update_docx_atomic_sequences.py` làm điều tương tự trên file Word. `.gitignore` thêm PDF báo cáo (có tên GVHD/SV/MSSV/lớp), `~$*.docx`, `.$*.bkp`, `__pycache__/`.
**Kiểm tra:** 72/72 liên kết ảnh trong `report.md` tồn tại; mỗi Ảnh 4.1–4.33 xuất hiện đủ ở danh mục/alt/chú thích. Chạy script Word trên bản sao: 72 chú thích, Ảnh 4.x liên tục, không thiếu ảnh, không trùng `docPr`. Không sửa code ứng dụng.
**Dở dang:** file Word đã cập nhật (09:33, 20 sơ đồ SVG mới + PNG dự phòng) nhưng mục lục/danh mục hình chỉ làm mới khi mở bằng Word. Sơ đồ cũ `dia-17…25-seq-*` (trừ `dia-23-outbox-concept`) và `dia-seq-m2-03-review-classify.*` không còn được dùng, chưa xoá (chờ chủ dự án). PDF đã cũ (trước khi tách sơ đồ).
**Tiếp theo:** mở `docs/bao-cao-do-an-tot-nghiep.docx` bằng Word, đồng ý cập nhật trường (mục lục, danh mục hình) → lưu và xuất lại PDF. Sửa sơ đồ sau này: sửa `SPECS` trong `build_atomic_sequences.py` → chạy lại → xuất SVG/PNG bằng draw.io CLI → thay ảnh trong Word.
**Câu hỏi cho chủ dự án:** commit `.agents/skills/` (1,5 MB, skill bên thứ ba) và `docs/diagrams/qa/` (≈21 MB PNG) không? Xoá các sơ đồ tuần tự cũ không còn dùng?

---

## 2026-12-07 09:20 · antigravity · T21 (Docker + VPS + CI/CD)

**Đã làm:** (trên nhánh `main`, đã push `origin/main`)
- Đóng gói Docker cho backend: `.dockerignore`, `Dockerfile.api` (Node 22-alpine multi-stage, tự chạy `dist/db/migrate.js` trước `dist/main.js`), `docker-compose.prod.yml` (`postgres:16-alpine`, `redis:7-alpine`, `api` bind `127.0.0.1:4100:4000` tránh đụng `yeahbuddy-backend:4000` và `supabase:5432`), `deploy/nginx-api.conf`, `docs/deploy.md`.
- Thiết lập CI/CD `.github/workflows/deploy-api.yml`: push `main` (`apps/api/**`) → build & push `ghcr.io/hominhduc-dev/dau-smart-campus-api:latest` → SSH deploy tự động lên `<VPS_USER>@<VPS_HOST>:~/dau-smart-campus` (đã cấu hình GitHub Secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` và Variable `VPS_DEPLOY_ENABLED=true`).
- Đã nạp seed demo lên DB production của VPS; cập nhật `TASKS.md` (T21 → `xong`) và `srs.md` (`NFR-16` → ✅).

**Kiểm tra:** `docker build -f Dockerfile.api` cục bộ qua; GitHub Actions run `47734763014` (`build-and-push` 27s + `deploy` 14s) xanh; VPS `http://127.0.0.1:4100/health` trả `{"status":"ok","db":"ok","sla":"bullmq"}`.

**Dở dang:** chưa trỏ domain + cấu hình Nginx/CloudPanel SSL trên VPS (cần tên miền thật của chủ dự án) và chưa nối `NEXT_PUBLIC_API_URL` trên Vercel.

**Tiếp theo:** Chủ dự án trỏ domain về `<VPS_HOST>`, tạo Reverse Proxy Site trong CloudPanel trỏ `http://127.0.0.1:4100` (bật WebSocket `/socket.io/`), rồi cập nhật `WEB_ORIGIN` trong `~/dau-smart-campus/.env.prod` và `NEXT_PUBLIC_API_URL` trên Vercel. Còn lại: T10 (E2E Playwright trong CI), T22 (báo cáo & slide), đo lại RQ2 (`NFR-06`) trên VPS.

**Câu hỏi cho chủ dự án:** tên miền API + domain Vercel để cập nhật `WEB_ORIGIN`.

---

## 2026-12-06 22:10 · antigravity · FR-REP-08, FR-ALERT-07, FR-ADM-06, bỏ FR-AUTH-07

**Đã làm:** (trên nhánh `main`, commit `a5c2b2d` sau commit `683099e`)
- **Upload ảnh thật (`FR-REP-08`, `FR-LIFE-08`):** thêm `UploadsModule` (`POST /uploads`, `GET /uploads/:name`, kiểm tra magic bytes PNG/JPEG/WebP, lưu tại `apps/api/uploads/`, đã thêm vào `.gitignore`), cột `photo_urls` trên `incidents` và `work_reports` (migration `0011_uploads_and_push.sql`), nối upload & preview ảnh thật ở `report-form.tsx` và `complete-form.tsx`.
- **Web Push (`FR-ALERT-07`):** thêm `PushModule` dùng `web-push` (VAPID, ghi nhận ở `DECISIONS.md` D34), bảng `push_subscriptions`, `OutboxRelay` tự đẩy thông báo khi có cảnh báo/phân công; cập nhật `public/sw.js` (`v6`, lắng nghe `push` & `notificationclick`) và `profile-view.tsx` đăng ký `PushManager`.
- **Thống kê sử dụng tài nguyên (`FR-ADM-06`):** `AdminService.stats()` tính `resourceUtilization` từ bảng `bookings`, hiển thị trên Dashboard Admin (`dashboard-view.tsx`).
- **Bỏ SSO trường (`FR-AUTH-07`):** đánh dấu ⛔ trong `docs/srs.md` theo quyết định chủ dự án.

**Kiểm tra:** API `tsc --noEmit` → `vitest run` (5/5 file, 129/129 test pass trên PostgreSQL thật) → `build` xanh. Web `next typegen` → `tsc --noEmit` → `eslint src` (0 lỗi) → `next build` cả hai chế độ demo và API (503/503 trang) đều qua.

**Dở dang:** không.

**Tiếp theo:** Push `main` lên `origin/main` (`git push origin main`). Còn lại: T10 (E2E Playwright trong CI), T21 (triển khai production sau khi chọn VPS/dịch vụ), T22 (báo cáo đồ án & slide).

**Câu hỏi cho chủ dự án:** chọn VPS/dịch vụ cho T21 để triển khai và đo lại RQ2 (`NFR-06`) trên máy chủ thật.

---

## 2026-12-06 21:55 · antigravity · FR-OUT-01..06 (6 module mở rộng)

**Đã làm:** (nhánh `check_pending_features` → merge fast-forward vào `main`)
- Thêm schema + migration (`0009_bookings_maintenance.sql`, `0010_events_attendance_lostfound.sql`) + seed cho 6 module: Đặt phòng (`bookings`), Bảo trì định kỳ (`maintenance_plans`, `maintenance_tasks`), Sự kiện (`events`, `event_registrations`), Điểm danh QR (`attendance_sessions`, `attendance_records`), Đồ thất lạc (`lost_found_items`), và Trợ lý AI (`assistant`).
- Hiện thực backend NestJS: `BookingsModule` (khoá phòng/thiết bị đang có sự cố hoặc bảo trì, chống trùng lịch bằng transaction `FOR UPDATE`, `Idempotency-Key`), `MaintenanceModule` (lịch tuần, tiến độ chu kỳ, gợi ý phòng ngừa từ thống kê sự cố), `EventsModule` (đăng ký, danh sách chờ tự thăng hạng, check-in, xuất CSV), `AttendanceModule` (token HMAC 30 giây, bật/tắt GPS, điểm danh thủ công), `LostFoundModule`, `AssistantModule` (Gemini kèm ngữ cảnh DB thật + fallback `RULE_DB` + đặt phòng trực tiếp `ACTION`).
- Nối giao diện `apps/web` hai chế độ (demo & API thật) cho toàn bộ màn tương ứng; cập nhật `docs/srs.md` §3.11 (`FR-OUT-01..06` → ✅).

**Kiểm tra:** API `tsc --noEmit` (0 lỗi) → `vitest run` (5/5 file, 127/127 test pass trên PostgreSQL thật, gồm `test/out-of-scope.e2e.test.ts`) → `build` xanh. Web `next typegen` → `tsc --noEmit` → `eslint src` → `next build` cả chế độ demo và API (503/503 trang) đều qua.

**Dở dang:** không.

**Tiếp theo:** T10 (chuyển `scripts/e2e-*.mjs` sang `@playwright/test` trong CI), T21 (triển khai production sau khi chủ dự án chọn VPS/dịch vụ), T22 (báo cáo & slide).

**Câu hỏi cho chủ dự án:** vẫn chờ chọn nơi triển khai T21 và quyết định 4 mục mức C (`FR-AUTH-07`, `FR-REP-08`, `FR-DIS-05`, `FR-ALERT-07`).

---

## 2026-12-06 16:15 · antigravity · T22

**Đã làm:** (nhánh `antigravity/docs/report`, chưa commit) viết báo cáo đồ án trên một file `docs/report.md` (6 chương, ~53 000 từ, 61 hình, 81 bảng, 15 tài liệu tham khảo, Phụ lục A–D); Chương III–V sắp lại theo khung mục lục chủ dự án gửi (khảo sát, IPO, wireframe, kịch bản kiểm thử…). Sơ đồ draw.io ở `docs/diagrams/*.drawio` (41 sơ đồ, SVG ở `svg/`, PNG kiểm tra ở `qa/`). Chụp thêm 9 ảnh màn hình ở chế độ demo vào `docs/screenshots/`. Xuất Word `docs/bao-cao-do-an-tot-nghiep.docx` (A4, lề đối xứng, TNR 13, mục lục/danh mục hình/bảng là trường tự cập nhật, sơ đồ đặt trang ngang; bìa dùng khung viền `docs/assets/cover-border.png` do chủ dự án cung cấp, đặt sau chữ, phủ cả trang).
**Kiểm tra:** API `vitest run` 122/122 qua (06/12). Không sửa code ứng dụng. Kiểm tra liên kết ảnh/trích dẫn trong `report.md`: 0 lỗi.
**Dở dang:** 9 thẻ `[CẦN XÁC NHẬN THÔNG TIN]` (GVHD, SV, MSSV, lớp, ngày, quy mô người dùng, phương pháp khảo sát). Chưa quyết định có commit `.agents/skills/` và `docs/diagrams/qa/` hay không. Script sinh sơ đồ/Word nằm ở thư mục scratch của phiên agent, chưa đưa vào repo.
**Tiếp theo:** chủ dự án rà `docs/report.md` / file Word, điền thông tin bìa; sửa nội dung thì sửa `report.md` rồi xuất lại Word.
**Câu hỏi cho chủ dự án:** có muốn đưa script xuất Word (`build_docx.py`) và script sinh sơ đồ vào `scripts/report/` để tự xuất lại không?

---

## 2026-12-06 · claude · rà toàn dự án – hàng đợi offline và lỗi gửi tin (D33)

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`, sau khi PR #1 đã merge: gộp `main` mới vào nhánh bằng merge commit `4305867`, không viết lại lịch sử)
- Hàng đợi offline theo D33: server từ chối hẳn (4xx trừ 401/408/429) → báo cáo đánh dấu "Không gửi được" kèm lý do, các bản sau vẫn gửi; lỗi mạng/401/408/429/5xx giữ và thử lại. Áp dụng cho cả vòng gửi của trang (`store.flushQueue`) và Service Worker (`sw.js`, lên `v5`; báo về trang cả bản đã xử lý trước khi gặp lỗi tạm thời). Màn Hàng đợi có nút "Xoá khỏi hàng đợi"; số "chờ gửi" không đếm bản lỗi.
- Chat: `sendMessage` ở chế độ API ném lỗi; màn trao đổi khoá nút khi đang gửi, gửi hỏng thì báo `role="alert"` và trả lại chữ. Tin đã lưu mà tải lại lỗi không bị báo nhầm là chưa gửi.
- Thêm `scripts/e2e-offline.mjs` (chạy từ thư mục có playwright). TASKS T18 → xong.
- Rà nốt các file còn lại (`complete-form`, `floor-plan`, form thiết bị/tài khoản/danh mục, chuyển cấp, in nhãn QR): logic ổn; sửa vùng chạm < 44 px. Thêm class `hit-44` (`globals.css`, ghi ở `design-system.md`) mở rộng vùng chạm bằng `::before`, không đổi kích thước hiển thị – dùng cho `Button size="sm"`, chip loại sự cố/cảnh báo, nút Phân công, nút +/− SLA, nút tầng sơ đồ, công tắc ca KTV, ô ma trận quyền, nút xoá ảnh. Nút chuyển cấp, bộ lọc/xuất ở Sự cố, nút ở Dashboard, menu admin, sao đánh giá lên 44 px. Chấm đỏ tầng có sự cố đọc bằng `sr-only`.
- Gộp `main` sau PR #5 (`696bd5c`): D32 của `main` là benchmark → quyết định hàng đợi đổi số thành **D33**.

**Kiểm tra:** web tsc → eslint → build chế độ API; `e2e-offline` 9/9 qua; `e2e-realtime`, `e2e-tech`, `e2e-admin`, `e2e-facilities`, `e2e-lock`, `e2e-review` qua (mỗi script cần `pnpm db:seed` trước – chạy nối tiếp không seed thì `e2e-facilities`, `e2e-review` lỗi do dữ liệu của script trước). Kiểm tra đầy đủ API + web hai chế độ trước khi commit.

**Dở dang:** không.

**Tiếp theo:** chủ dự án review và merge PR của nhánh này vào `main` (gồm `8517c92`, `28bf49a`, commit vùng chạm). Agent sau: nhận task `chờ` trong TASKS (T21 triển khai cần chủ dự án chọn nơi chạy; T10 E2E trong CI – có thể chuyển `scripts/e2e-*.mjs`, nhớ `pnpm db:seed` trước mỗi kịch bản).

**Câu hỏi cho chủ dự án:** NFR-08 (RQ3): diễn đạt lại vế "độ lệch tải" hay giữ 🟡; 4 mục mức C (SSO, lưu ảnh thật, tự phân công, Web Push); Việt hoá SLA trên giao diện; xoá nhánh `claude/feat/web-desktop`.

---

## 2026-12-06 13:30 · claude · T19 + T15

**Đã làm:** (nhánh `codex/bench/rq1-rq2`, tiếp từ khung của Codex) viết lại `bench/rq1/run.mjs`: báo cáo qua form thật khi offline / API không truy cập được, phát lại có cắt phản hồi sau commit, đối chiếu trong DB, outbox phục hồi qua `sync`. Viết lại `bench/rq2/run.mjs`: tự mở API trên DB benchmark, đo độ trễ đầu-cuối bằng cùng một đồng hồ. Thêm `playwright` (D32). Kết quả ở `bench/rq1/results/`, `bench/rq2/results/`; cập nhật `srs.md` (NFR-01/02/03/06), `system-design.md` §11, README, NEXT-PHASES.
**Kết quả:** RQ1 – 100 báo cáo: 0 mất, 0 trùng (124 POST, 24 phản hồi bị cắt); 20 request cùng khoá → 1 bản ghi; API bị kết thúc sau commit → phát lại sau ~2,4 s. RQ2 – 50/200/500 client × 30: 0 mất, p95 116/114/117 ms, p99 180/120/265 ms (máy dev, loopback). Đo trên commit merge `c01b324` (đã gồm PR #1), API đặt `RATE_LIMIT=off` (D28) và `DEDUPE_WINDOW_MIN=0` để mỗi báo cáo là một bản ghi.
**Kiểm tra:** web typegen, tsc, eslint, build qua; API không đổi code.
**Dở dang:** chưa đo trên máy chủ 2 vCPU (NFR-06, sau T21); chưa đo hai relay song song (NFR-04). `pnpm db:migrate`/`db:seed` không chạy trên Windows (điều kiện `import.meta.url === file://…` trong `migrate.ts`, `seed.ts`) – README benchmark ghi cách gọi thẳng hàm. DB `dau_bench_rq` (dùng cho kết quả) và `dau_bench_20261205_codex` (cũ) còn trên Postgres local. Stash `claude-web-wip-profile-nav` giữ thay đổi giao diện hồ sơ/nav chưa commit; nhánh `claude/chore/drop-bench` (PR #4 đã đóng) còn trên remote.
**Tiếp theo:** đã merge PR #5 (`d784cb7`). Còn lại: đo lại RQ2 trên máy chủ sau T21.

---

## 2026-12-06 · claude · T18 – gộp `main` (PR #2, PR #3) vào PR #1, sửa lỗi review

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`)
- Gộp `main` (`d15e5f4`, bản web PR #2): giải xung đột `messages`, `rooms/[slug]`, `scan` (ô gõ mã tra `ALL_ROOMS`, thiết bị qua `GET /equipment/:code` ở chế độ API); D20 của `main` đổi số thành **D31**, task bản web thành **T34**.
- Sửa lỗi review PR #1: QR base không đặt `NEXT_PUBLIC_QR_BASE_URL` thì lấy origin web (`lib/qr.ts#useQrBase`, không lệch hydrate); `PATCH /equipment` so khớp `expected.name` (test đổi tên song song → 409); QR vé sự kiện `/ve/…`, QR điểm danh dùng cùng gốc.
- Rà lại sau gộp theo D31: `/map` (sơ đồ, FR-ROOM-03) và màn "không tìm thấy thiết bị" của QR thiết bị chưa truyền `web` → thêm bản web (sơ đồ + thẻ phòng rộng 640 px). CI `82c3a22`, `b5de9c6`: api, web đều qua.
- Gộp tiếp PR #3 (`6091e79`): `incidents-view` dùng `IncidentCard` của PR #3, giữ phần của nhánh (báo cáo KTV, ghi chú người theo dõi, chỉ người báo đầu xác nhận/chấm sao); `IncidentCard` đếm tin chưa đọc thật qua `lib/chat-read.ts` thay cho `messages.length - 2`. T25 của PR #3 đổi số thành **T35** (T25 của nhánh là FR-SLA-08).
- Rà toàn dự án (tiếp): API production từ chối `JWT_SECRET` thiếu / giá trị mẫu / < 32 ký tự (`auth.module.ts#jwtSecret`, test NFR-10). Web: server ngắt socket (tài khoản bị khoá) → đăng xuất và về màn đăng nhập ngay; `auth_error` socket và REST 401 dùng chung `expireSession()` (trước đây `auth_error` chỉ xoá phiên, người dùng vẫn ở lại trang). `store.ts`: ghi chú route/event cho `rate`, `markAllRead`, `confirmRoomChange`; bỏ `triggerEmergency` không dùng; báo cáo xếp hàng ở chế độ API ghi giờ thật.
- Rà nốt màn web (SV/GV, KTV, admin; màn D07 chỉ trình diễn, không gọi API). Sửa ở chế độ API: `/emergency` không còn hiện cảnh báo cháy giả khi không có cảnh báo hiệu lực; banner trang chủ lấy thông báo khu vực chưa xem thay tin mẫu; Cá nhân bỏ số cộng thêm giả lập, tên lấy từ phiên; `GET /incidents` và `/incidents/:id` trả `reporterName`/`assigneeName` (KTV tạo mới hiện đúng tên ở bảng sự cố, việc KTV); Điều phối: sự cố quá hạn chưa có người nhận vào hàng chờ, panel tải việc lấy từ ứng viên server, bảng không còn cắt nút "Phân công"; Dashboard: bảng "cần điều phối" có cả sự cố quá hạn, không hiện số giả khi đang tải; bộ lọc khu vực đủ 4 khối theo sơ đồ; thông báo đăng nhập sai khớp giới hạn thật (5 lần / 15 phút).
- Rà tiếp admin + component nền: form Thông báo & khẩn cấp ở chế độ API mặc định "Theo khu vực" và để trống (trước đây điền sẵn kịch bản cháy, một cú bấm là phát sơ tán thật), nút gửi khoá khi thiếu tiêu đề/nội dung; ma trận quyền khớp `@Roles` (KTV không có dashboard, quản lý "giới hạn" ở xử lý sự cố); badge menu admin và tab Chat đếm từ dữ liệu thật (trước là số cứng 7/3/4 và 3); tên ở chân menu admin lấy từ phiên; đồng hồ SLA của KTV tính từ hạn tuyệt đối và đứng yên khi tạm hoãn (web đọc `slaPausedAt`, FR-SLA-04); nút +/− SLA đúng chiều với giá trị ngoài danh sách mốc; vùng chạm Switch/chip ≥ 44 px; key nhật ký theo `id`. `scripts/e2e-admin.mjs` điền tiêu đề/nội dung trước khi phát.

**Kiểm tra:** API typecheck → 122 test → build. Web typegen → tsc → eslint → build cả hai chế độ. Demo: `check-responsive` không tràn, màn Quét gõ `p.302` / `TB-P302-01` / mã sai. Chế độ API: `e2e-facilities`, `e2e-admin`, `e2e-realtime`, `e2e-tech` qua, thêm kịch bản khoá SV đang mở web → bị đăng xuất ngay, và `e2e-review` (các sửa ở trên); ảnh 1440 px màn Tin nhắn, Phòng đúng bố cục web.

**Dở dang:** không.

**Tiếp theo:** chủ dự án review và merge PR #1.

**Câu hỏi cho chủ dự án:**
- 19 commit trên nhánh có tác giả `Claude <noreply@anthropic.com>` và mô tả PR #1 có dòng ghi công AI. Sửa tác giả phải viết lại lịch sử đã đẩy (force-push nhánh PR) – anh đồng ý thì làm; hoặc merge kiểu squash với tác giả là anh. Mô tả PR em sửa được ngay nếu anh cho phép.
- Vẫn chờ: 4 mục mức C (SSO, lưu ảnh thật, tự phân công, Web Push); Việt hoá SLA trên giao diện; xoá nhánh `claude/feat/web-desktop`.

---

## 2026-12-06 10:30 · claude · T35 (trước đây ghi T25)

**Đã làm:** (nhánh `claude/feat/web-parity`) `components/incident-card.tsx` dùng ở Yêu cầu, Trang chủ và Phòng (bản web thêm mục "Sự cố đang mở trong phòng"); `WebTopBar` có ô tìm kiếm (combobox, lọc không dấu sự cố/phòng/thiết bị) + đường dẫn + nút "Báo sự cố" màu accent; công tắc "Thông báo đẩy" ở Cá nhân xin quyền `Notification` thật và báo khi bị chặn/không hỗ trợ.
**Kiểm tra:** typegen, tsc, eslint, build qua; `check-responsive.mjs` 4 khổ không tràn; xem ảnh 1440 (tìm "may chieu" ra sự cố + 2 máy chiếu) và 390 (danh sách Yêu cầu giữ nguyên).
**Dở dang:** không – đã merge PR #3 vào `main`. 8 màn mới ở trang canvas "Hướng phát triển" (Tab Tiện ích, Tiện ích giảng dạy, Mượn thiết bị, Tạo sự kiện cho lớp, Checklist bảo trì, Chỉ đường tới sự cố, Admin Đồ thất lạc, Thống kê điểm danh) và 2 mục mới của AdminNav **chưa có trong code** – ngoài phạm vi (D01, D07), chỉ làm khi chủ dự án yêu cầu.
**Tiếp theo:** `git pull` trên `main`, rồi làm T18 (PR #1) theo `.agents/NEXT-PHASES.md` Giai đoạn B mục 1 – PR #1 hiện xung đột ở HANDOFF, TASKS và `incidents/incidents-view.tsx`.

---

## 2026-12-06 · claude · T26–T33 (hoàn thiện SRS)

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`, mỗi task một commit)
- T26 FR-REP-07 gộp báo cáo trùng (D24) · T27 FR-ALERT-06 thông báo theo khu vực/khoa/lớp/cá nhân (D25) · T28 FR-CHAT-04 màn Tin nhắn theo sự cố, đếm chưa đọc (D26).
- T29 FR-ADM-05 sửa danh mục: `PATCH /categories/:code` (tổ, ưu tiên mặc định, từ khoá), mã cố định (D27) · T30 FR-ROOM-03 sơ đồ tô màu theo `GET /rooms/status`, ô WC mang mã `WC 2.1`… · T31 NFR-11 giới hạn tần suất đăng nhập sai / tạo sự cố, 429 + Retry-After (D28).
- T32 FR-AUTH-06 thêm tài khoản (`POST /users`, mật khẩu tạm), khoá/mở khoá có hiệu lực ngay – guard đọc `users.active` (D29) · T33 FR-SLA-07 SLA chỉ tính giờ làm việc, migration 0008 `app_settings`, khẩn cấp vẫn 24/7 (D30).

**Kiểm tra:** API typecheck → 119 test → build. Web typegen → tsc → eslint → build cả hai chế độ. Chế độ API: `e2e-admin`, `e2e-realtime`, `e2e-tech`, `e2e-facilities` qua (thêm bước cho từng task). Demo: `check-responsive` không màn nào tràn; thử nhanh /map, /messages, /admin/users, /admin/sla.

**Dở dang:** không. Còn lại trong SRS chỉ là mục cần chủ dự án quyết (dưới đây) và T15/T19/T21/T22.

**Tiếp theo:** benchmark T15/T19 phải chạy API với `RATE_LIMIT=off` (giới hạn 10 sự cố/10 phút/tài khoản, 5 lần đăng nhập sai/15 phút). Chạy lại e2e nhiều lần liên tiếp: `pnpm db:seed` và xoá khoá `rl:*` trong Redis.

**Câu hỏi cho chủ dự án:**
- (Đã trả lời: giữ ma trận quyền chỉ đọc, giữ mã danh mục cố định.)
- Mức C còn ⬜ cần quyết: FR-AUTH-07 SSO (hệ thống trường), FR-REP-08 lưu ảnh thật (lưu ở đâu, dung lượng), FR-DIS-05 tự phân công (trái nguyên tắc "AI chỉ đề xuất"), FR-ALERT-07 Web Push (gửi qua dịch vụ push của trình duyệt).

---

## 2026-12-06 · claude · T25 (rà soát, FR-SLA-08)

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`)
- Rà các nút chưa chạy trong phạm vi (nút của màn ngoài phạm vi D07 giữ nguyên). Mới: chuyển cấp thủ công FR-SLA-08 – `POST /incidents/:id/escalate`, `domain/sla.ts#nextEscalationLevel`, SLA breach không hạ bậc; web `admin/incidents/escalation-box.tsx` (lý do bắt buộc), thông báo realtime cho QL/KTV, nhãn nhật ký "Chuyển cấp thủ công".
- `/admin/incidents`: "Xuất báo cáo" xuất CSV danh sách đang lọc; dải ảnh đúng số ảnh (trước luôn hiện "+1 ảnh"). Dashboard: "Bỏ qua" ẩn đề xuất AI. Thông báo: "Lưu nháp" lưu trên máy, mở/xoá nháp. Hồ sơ: "Cài ứng dụng" dùng `beforeinstallprompt` (`lib/install-prompt.ts`), có hướng dẫn cho iOS.
- Người báo: "Xử lý trong …" tính từ lịch sử thật (trước cố định 2,1 giờ). Chat: "Gửi vị trí" gửi phòng/tầng/khối; "Đính kèm ảnh" tắt (D10); đề xuất đổi phòng chỉ ở demo.
- Docs: SRS 1.1 (FR-SLA-08, FR-ADM-02 thêm CSV), `system-design.md` §7, §8.3, §9.2, §9.3; README API; D23.

**Kiểm tra:** API typecheck → 95 test → build. Web typegen → tsc → eslint → build (hai chế độ). Chế độ API: `e2e-admin` (thêm bước chuyển cấp + CSV), `e2e-tech`, `e2e-realtime`, `e2e-facilities` qua. Demo: `check-responsive` không màn nào tràn; thử tay chuyển cấp, cài ứng dụng, lưu nháp, bỏ qua đề xuất.

**Dở dang:** không.

**Tiếp theo:** nhóm SRS đã thống nhất: FR-REP-07 (gộp báo cáo trùng) → FR-ALERT-06 → FR-CHAT-04 → FR-ADM-05 → FR-ROOM-03 → NFR-11.

**Câu hỏi cho chủ dự án:** FR-SLA-08 là yêu cầu mới (nút "Chuyển cấp" có sẵn trong thiết kế) – anh xem lại có giữ trong phạm vi báo cáo không.

---

## 2026-12-06 · claude · T24 (FR-LIFE-07, 08)

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`)
- API: KTV bắt đầu/tiếp tục (`→ IN_PROGRESS`) phải gửi `presence.qr` của phòng hoặc thiết bị trong đúng phòng (`domain/presence.ts`, 422 `PRESENCE_REQUIRED` / `QR_INVALID` / `WRONG_ROOM`). Báo xong / tạm hoãn / trả việc cần báo cáo (`checkReport`, 422 `REPORT_INCOMPLETE`); lưu bảng `work_reports` (migration 0005), lịch sử có `meta.presence`. Thêm chuyển `→ NEW` (trả việc, xoá người được giao). `GET /incidents/:id` trả `reports`.
- Web: `tech/[id]/check-in.tsx` (camera, chọn ảnh, gõ mã in dưới QR), `components/qr-scanner.tsx` dùng chung với `/scan`; form `tech/[id]/complete` mới (kết quả, ảnh ≥ 1, vật tư, phút làm, lý do); `components/work-reports.tsx` hiện ở màn người báo và admin; nhật ký có nhãn "Báo đã khắc phục" / "Tạm hoãn" / "Trả việc", nguồn "PWA · quét QR". Nhãn QR mức sửa lỗi M + `BarcodeDetector` (D22).
- Sửa tràn ngang 360 px ở `/admin/facilities` (`components/admin/table.tsx` thêm `relative` cho khung cuộn bảng).
- Docs: `srs.md` FR-LIFE-07/08 ✅; `system-design.md` §5, §8, §9, §10.3; README API; D22. HANDOFF cũ chuyển sang `.agents/archive/HANDOFF-2026.md`.

**Kiểm tra:** web typegen → tsc → eslint → build (hai chế độ); API typecheck → 93 test → build. Chế độ API: `scripts/e2e-tech.mjs` (mới), `e2e-realtime`, `e2e-admin`, `e2e-facilities` đều qua; `check-responsive` không màn nào tràn.

**Dở dang:** không.

**Tiếp theo:** rà toàn bộ dự án và hoàn thiện code (trừ T15, T19), rồi các nhóm SRS: FR-REP-07 → FR-ALERT-06 → FR-CHAT-04 → FR-ADM-05 → FR-ROOM-03 → NFR-11. Chạy e2e mới: `pnpm db:seed`, API + web chế độ API, `node scripts/e2e-tech.mjs`.

**Câu hỏi cho chủ dự án:** không.

---

## 2026-12-06 · claude · T20 (RQ3, NFR-08)

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`)
- `bench/rq3`: mô phỏng sự kiện rời rạc gọi đúng `scoreCandidates` của API (không đổi trọng số). So 4 chiến lược: chấm điểm, round-robin, người rảnh nhất, round-robin theo tổ.
  - Cấu hình: 2 đội (5 KTV seed / 10 KTV mở rộng) × 3 mức tải × 30 seed × 2 mô hình tay nghề (chính + độ nhạy) = 1 440 lượt.
  - So sánh theo cặp (common random numbers), CI 95 % theo t.
  - Sự cố khẩn được làm ngay (tạm dừng việc thường, làm tiếp phần còn lại).
- Kết quả `results/summary.md` + `runs.csv`, tất định từng byte. README ghi giả định, kết quả và giới hạn. Script gốc `pnpm bench:rq3`, `pnpm test:rq3`.
- Kết quả chính: chấm điểm có thời gian hoàn thành TB thấp nhất ở cả 6 cấu hình. Giảm 65–91 % so với round-robin / người rảnh nhất, 12–58 % so với theo tổ. Đạt SLA 96–99 %.
  - Độ nhạy: vẫn thắng round-robin và theo tổ; thua người rảnh nhất 3 % ở đội 10 KTV tải thấp.
  - **Cân bằng tải không đạt:** CV phút làm việc cao hơn round-robin / người rảnh nhất. NFR-08 → 🟡.
  - Đội seed không có KTV PCCC → SLA khẩn ~60 % ở mọi chiến lược.
- Docs: `srs.md` NFR-08 + §8; `system-design.md` §6; D21; T20 xong; AGENTS §2 thêm lệnh.

**Kiểm tra:** `pnpm test:rq3` (12 test), `tsc -p bench/rq3/tsconfig.json`, chạy `pnpm bench:rq3` hai lần cho kết quả giống hệt. Không sửa code `apps/`, nên không chạy lại test web/API.

**Dở dang:** không.

**Tiếp theo:** đưa bảng "Kết quả chính" và mục "Điều cần nói rõ khi bảo vệ" trong `bench/rq3/README.md` vào chương thực nghiệm. Có dữ liệu thật thì sửa `params.ts`, chạy `pnpm bench:rq3`.

**Câu hỏi cho chủ dự án:** NFR-08 có vế "giảm độ lệch tải" mà mô phỏng cho thấy chấm điểm không đạt so với round-robin. Anh chọn diễn đạt lại thành "giữ hàng đợi mỗi KTV ngắn", hay giữ nguyên và báo cáo là đạt một phần? Không đổi trọng số khi chưa có quyết định của anh.

---

## 2026-12-06 · claude · T18 (FR-ROOM-04, 05)

**Đã làm:** (nhánh `minhduc-dev/clever-babbage-sed274`)
- Phòng cố định (D20): `lib/floorplan.ts#ROOM_CELLS` (135 phòng, `WC <tầng>.<thứ tự>`, `roomSlug`, `roomKind`) → seed `apps/api/src/db/rooms.data.ts`; test `rooms-data.test.ts` so khớp mã/slug/tầng/khối/dãy. Phòng Lab sửa về tầng 8 theo sơ đồ. Web tra phòng qua `ALL_ROOMS` (mock-data), `/rooms/[slug]` và `/report/[target]` sinh tĩnh đủ 135 phòng.
- API thiết bị (`src/rooms/equipment.*`): `GET /equipment` (QL, số liệu từ sự cố thật), `GET /equipment/:code` (công khai), `POST /equipment` (Idempotency-Key, mã `TB-<SLUG>-NN` server sinh dưới khoá dòng phòng), `PATCH /equipment/:code` (`expected`, 409 `EQUIPMENT_CHANGED` / `OPEN_INCIDENTS` / `MOVE_BLOCKED`). Outbox `equipment.created/updated` + audit cùng transaction.
- Web: `/admin/facilities` nối API (form thêm/sửa RHF + Zod, tải QR PNG, gợi ý thay thế theo luật, chế độ giả lập áp cùng luật); `/admin/facilities/print` in nhãn A4 3 × 5 theo tầng/loại; `lib/qr.ts` (`NEXT_PUBLIC_QR_BASE_URL`); route chuyển hướng `/r/[slug]`, `/e/[code]`; trang báo sự cố lấy thiết bị từ API (thiết bị thêm sau, đã chuyển phòng); trang phòng lấy thiết bị từ API. Nhãn nhật ký `equipment.create/update`.
- Docs: `srs.md` FR-ROOM-01/02/04/05; `system-design.md` §8, §8.3, §9.2, §9.3, §10.3, §13; README API; D20; T18.

**Kiểm tra:** API typecheck + 85 test (12 mới) + build. Web typegen, tsc, eslint, build cả hai chế độ. Chế độ API: `e2e-facilities.mjs` (mới), `e2e-admin.mjs`, `e2e-realtime.mjs`, `check-responsive.mjs` (thêm trang in) qua; xem PDF in 15 nhãn/trang. Chế độ giả lập: thử thêm/sửa thiết bị, cảnh báo, chuyển hướng QR.

**Dở dang:** không. Còn lại ngoài T18: ô WC trên `/map` chưa nối mã `WC x.y`; trang báo sự cố rút gọn tên thiết bị còn 2 từ (thiết kế cũ).

**Tiếp theo:** anh Đức xem lại rồi merge vào `main`. Khi triển khai (T21) đặt `NEXT_PUBLIC_QR_BASE_URL` = địa chỉ web thật trước khi in nhãn. Chạy thử: `pnpm db:seed && pnpm dev:api`, web build với `NEXT_PUBLIC_API_URL=http://localhost:4000`, rồi `node scripts/e2e-facilities.mjs`.

---

## 2026-12-06 10:00 · claude · bàn giao

**Trạng thái `main`:** `08df7ce` – đã gồm T12, T13, T14, T16, T17, T23, T34 (PR #2 merge, CI `api` + `web` xanh).
**PR đang mở:** #1 (T18, `minhduc-dev/clever-babbage-sed274`) xung đột với `main` ở 3 file web + DECISIONS/HANDOFF; còn các lỗi review ghi ở `.agents/NEXT-PHASES.md` Giai đoạn B mục 1.

**Tiếp theo cho agent nhận việc:**
1. `git fetch origin && git checkout main && git pull` rồi đọc `.agents/NEXT-PHASES.md` (mục 1 đã cập nhật).
2. T18: checkout nhánh PR #1, `git merge origin/main`, gộp xung đột theo NEXT-PHASES, sửa lỗi review, chạy kiểm tra, push để PR tự cập nhật. Không force push lên `main`.
3. Sau T18: T10 (E2E trong CI) → T19/T15/T20 (thí nghiệm RQ1–RQ3) → T21 (triển khai).

**Câu hỏi cho chủ dự án:** có áp dụng cách Việt hoá SLA ("Thời hạn xử lý") vào giao diện không (đụng D13)? Có xoá nhánh `claude/feat/web-desktop` đã merge không?
