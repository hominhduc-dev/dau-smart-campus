# Bộ Test Case Toàn Hệ Thống & Kiểm Chứng Realtime – DAU Smart Campus

Tài liệu đặc tả các ca kiểm thử (Test Case) cho **toàn bộ hệ thống DAU Smart Campus** (bao gồm 10 nhóm chức năng lõi trong phạm vi bảo vệ và **6 phân hệ mở rộng**: Điểm danh QR, Sự kiện, Đặt phòng, Trợ lý AI, Đồ thất lạc, Bảo trì định kỳ), đặt trọng tâm vào việc **kiểm chứng hiển thị Realtime đa vai trò không cần tải lại trang (F5)**.

Đối chiếu trực tiếp từ mã nguồn (`apps/api`, `apps/web`) và đặc tả yêu cầu [`docs/srs.md`](srs.md).

---

## 1. Điều kiện tiên quyết & Cách bố trí kiểm thử đa vai trò

### 1.1. Điều kiện môi trường
1. Web chạy ở **chế độ API thật** (`apps/web/.env.local` có `NEXT_PUBLIC_API_URL=http://localhost:4000` hoặc URL production) – **không** test realtime ở chế độ dữ liệu giả lập.
2. Nên chạy trên **bản build production** (`pnpm build:api && pnpm build:web`, sau đó `pnpm --filter api start` và `pnpm --filter web start`) để bật đầy đủ Service Worker (PWA offline, Web Push) và tốc độ phản hồi thực tế.
3. Kiểm tra `GET /health` trả `"db": "ok"`.
4. Nếu test trên DB local: chạy `pnpm db:seed` để có dữ liệu sạch ban đầu *(không chạy `db:seed` trên DB Supabase production)*.
5. **Lưu ý tránh nhiễu Realtime:** Không chạy API local trỏ chung DB Supabase với API production trên VPS đang bật (tránh `OutboxRelay` trên VPS lấy mất sự kiện trong bảng `outbox_events`).

### 1.2. Mở song song các cửa sổ trình duyệt độc lập
Dùng các profile / cửa sổ ẩn danh khác nhau để phiên JWT và Socket.IO không đè nhau (mật khẩu chung `demo1234`):

| Ký hiệu | Vai trò | Tài khoản mẫu | Màn hình mở sẵn |
| --- | --- | --- | --- |
| **W-SV** | Sinh viên 1 | `sv1@dau.edu.vn` | `/home` · `/incidents` · `/map` |
| **W-SV2** | Sinh viên 2 *(kiểm tra gộp trùng / lọc phạm vi)* | `minhanh_230001@dau.edu.vn` | `/home` · `/notifications` |
| **W-GV** | Giảng viên *(điểm danh, sự kiện, mượn thiết bị)* | `gv@dau.edu.vn` | `/teaching` · `/attendance/session` |
| **W-KTV1** | Kỹ thuật viên 1 (AV) | `ktv1@dau.edu.vn` | `/tech` |
| **W-KTV2** | Kỹ thuật viên 2 (Điện nước) | `ktv2@dau.edu.vn` | `/tech` |
| **W-QL** | Quản lý (Phòng Quản trị) | `ql1@dau.edu.vn` | `/admin/dispatch` · `/admin/incidents` · `/admin/alerts` |

---

## 2. Ma trận hiện trạng Realtime toàn hệ thống (đối chiếu mã nguồn)

Sau khi triển khai cầu nối [`apps/web/src/lib/query-bridge.ts`](../apps/web/src/lib/query-bridge.ts) cùng mở rộng `audienceRoles` ở [`apps/api/src/realtime/realtime.module.ts`](../apps/api/src/realtime/realtime.module.ts) (D46), toàn bộ chức năng lõi lẫn 6 phân hệ mở rộng đều đã kết nối với `OutboxRelay` → Socket.IO:

| Mức độ | Cơ chế kỹ thuật | Các màn hình / chức năng áp dụng | Kỳ vọng khi kiểm thử |
| --- | --- | --- | --- |
| **RT – Realtime tức thì (< 1–2 giây)** | `OutboxRelay` → Socket.IO `event` → `remote.applyEvents()` cập nhật Zustand store + `invalidateForEvents()` làm mới TanStack Query đang mở | **Nhóm lõi:** Toàn bộ vòng đời sự cố, gộp trùng, AI phân loại, duyệt/sửa phân loại, điều phối & phân công lại, SLA/chuyển cấp, Chat 3 chiều & đếm chưa đọc, Thông báo & Cảnh báo khẩn khoá toàn màn hình (`/emergency`), Thống kê phản hồi `/admin/alerts`, Nhật ký `/admin/audit`, Dashboard `/admin`, Thiết bị `/admin/facilities`, SLA/Danh mục `/admin/sla`, Tài khoản `/admin/users` + khoá tài khoản tự đăng xuất, Sơ đồ `/map`.<br>**6 phân hệ mở rộng:** **Đặt phòng** (`/booking` ↔ `/admin/bookings`), **Sự kiện** (`/events`, `/events/[slug]` ↔ `/admin/events`), **Điểm danh QR** (`/attendance/session` ↔ `/attendance`, `/admin/attendance`, `/teaching`), **Đồ thất lạc** (`/lost-found` ↔ `/admin/lost-found`), **Bảo trì định kỳ** (`/admin/maintenance` ↔ `/tech/maintenance`). | **Không F5** – giao diện bên nhận tự cập nhật ngay trong **≤ 2 giây** |
| **POLL – Tự làm mới dự phòng định kỳ** | TanStack Query `refetchInterval` (chạy song song làm lưới an toàn bên cạnh Socket.IO) | `/admin/alerts` stats (**2 s**), `/admin/audit` (**10 s**), `/attendance/session` (**10 s** + xoay QR mỗi 30 s), `/admin` & `/admin/facilities` (**30 s**), `/admin/operations` (**60 s**) | Vẫn tự cập nhật nếu sự kiện không thuộc phạm vi riêng tư |
| **FUNC – Request/Response 1-1** | REST trực tiếp cho phiên hiện tại | **Trợ lý AI** (`/assistant` – riêng nếu chat đặt phòng thành công thì `booking.created` vẫn đẩy realtime sang Quản lý `/admin/bookings`), **Mượn thiết bị** (`/teaching/borrow` – hiện chỉ có form gửi, đã ghi outbox `campus.loan_created`) | Phản hồi trực tiếp trên phiên thao tác |

---

## 3. Bộ Test Case chi tiết

> Quy ước cột **Loại**: `RT` = kiểm tra realtime tức thì < 2 giây không F5 · `POLL` = cận-realtime dự phòng theo chu kỳ · `FUNC` = chức năng & ràng buộc nghiệp vụ.

### Nhóm 1: Xác thực, Phân quyền & Khoá tài khoản Realtime

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-AUTH-01** | FR-AUTH-01, 04 | FUNC | Đăng nhập đúng vai trò & tự chuyển hướng khi đã đăng nhập | Chưa đăng nhập | 1. Mở `/`, nhập `sv1@dau.edu.vn` / `demo1234` → bấm Đăng nhập.<br>2. Gõ lại `/` hoặc `/register` trên thanh địa chỉ.<br>3. Thử đăng nhập sai mật khẩu. | 1. Chuyển sang `/home`, lưu phiên JWT và kết nối Socket.IO (`ready`).<br>2. Tự chuyển về `/home`, không hiện lại form đăng nhập.<br>3. Sai mật khẩu trả lỗi 401 chung (không lộ email có tồn tại hay không). | `[ ]` |
| **TC-AUTH-02** | FR-AUTH-08 | FUNC | Tự đăng ký tài khoản Sinh viên `@dau.edu.vn` kèm OTP 6 số | Mở `/register` | 1. Nhập email sai định dạng (vd `abc@gmail.com`) → gửi OTP.<br>2. Nhập đúng `test_229999@dau.edu.vn` → bấm Gửi mã OTP.<br>3. Nhập sai OTP → kiểm tra chặn; nhập đúng OTP 6 số (từ email hoặc log API dev) → hoàn tất đăng ký. | 1. Bị chặn ngay bởi validation (chỉ chấp nhận `ten_mssv@dau.edu.vn`).<br>2. Gửi OTP thành công, đếm ngược chờ gửi lại 60 s.<br>3. Đăng ký thành công với vai trò `STUDENT`, tự đăng nhập vào `/home`. | `[ ]` |
| **TC-AUTH-03** | FR-AUTH-03, 04 | FUNC | Bảo vệ tuyến đường theo vai trò (RBAC) | W-SV, W-KTV1, W-QL | 1. Ở W-SV: truy cập `/admin`, `/tech`.<br>2. Ở W-KTV1: truy cập `/home`, `/admin`.<br>3. Ở W-QL: truy cập `/home`, `/notifications`, `/incidents`. | 1. W-SV bị chặn khỏi `/admin` và `/tech`.<br>2. W-KTV1 mở `/home` tự chuyển về `/tech`.<br>3. W-QL tự chuyển sang trang Quản trị tương ứng (`/admin`, `/admin/alerts`, `/admin/incidents`), vẫn mở được `/map`, `/emergency`, `/profile`. | `[ ]` |
| **TC-AUTH-04** | NFR-11 | FUNC | Giới hạn tần suất đăng nhập sai (`RATE_LIMIT` đang bật) | `RATE_LIMIT` không đặt `"off"` | Nhập sai mật khẩu cho cùng 1 tài khoản 6 lần liên tiếp trong 15 phút. | Từ lần thứ 6 trở đi API trả `429 RATE_LIMITED` kèm `Retry-After`, giao diện báo chờ trước khi thử lại. | `[ ]` |
| **TC-AUTH-05** | FR-AUTH-06 | **RT** | **Khoá tài khoản có hiệu lực tức thì qua Socket.IO** | W-SV (`sv1`) đang mở `/home`; W-QL mở `/admin/users` | 1. Ở W-QL: tìm `sv1@dau.edu.vn` → bấm **Khoá tài khoản**.<br>2. Quan sát W-SV **(không bấm F5)**.<br>3. Mở khoá lại `sv1` ở W-QL rồi đăng nhập lại. | 1. API ghi `user.updated (active: false)`, `OutboxRelay` ngắt socket của `sv1`.<br>2. Trong **≤ 2 giây**, W-SV tự động đăng xuất và quay về `/`.<br>3. Đăng nhập khi đang khoá bị từ chối; mở khoá xong đăng nhập lại bình thường. | `[ ]` |
| **TC-AUTH-06** | FR-AUTH-06 | FUNC | Thêm tài khoản KTV mới & chặn khoá KTV còn việc mở | W-QL mở `/admin/users` | 1. Bấm Thêm tài khoản, chọn vai trò KTV (chuyên môn, tầng) → tạo.<br>2. Thử khoá chính tài khoản `ql1` đang đăng nhập.<br>3. Thử khoá `ktv1` đang có sự cố mở (`SC-0128`). | 1. Hiện mật khẩu tạm 1 lần, KTV mới có hồ sơ điều phối.<br>2. Không cho tự khoá mình.<br>3. Chặn khoá KTV đang còn việc mở (yêu cầu phân công lại trước). | `[ ]` |

---

### Nhóm 2: Quét QR, Sơ đồ 8 tầng & Cơ sở vật chất

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-ROOM-01** | FR-ROOM-01, 02 | FUNC | Mở trang phòng & thiết bị công khai từ mã QR | Trình duyệt ẩn danh chưa đăng nhập | 1. Truy cập `/r/p302` và `/e/TB-P302-01`.<br>2. Ở W-SV mở `/scan`, gõ tay `P.302` và `TB-P302-01` (hoặc quét QR thật). | 1. Tự chuyển sang `/rooms/p302` và `/report/TB-P302-01`; trang phòng hiển thị thiết bị + sự cố đang mở mà không cần đăng nhập.<br>2. Quét/gõ mã đều điền sẵn đúng phòng/thiết bị. | `[ ]` |
| **TC-ROOM-02** | FR-ROOM-03 | **RT** | **Sơ đồ 8 tầng tự đổi màu phòng khi có sự cố mới** | W-QL mở `/map` tầng 4 (chọn phòng đang xanh, vd `P.402`); W-SV mở `/report/p402` | 1. Ở W-SV: gửi báo cáo sự cố mức Cao/Khẩn tại `P.402` (vd *"Ổ cắm phòng P.402 bốc khói, mùi khét"*).<br>2. Quan sát W-QL đang mở `/map` tầng 4 **(không F5)**. | Trong **≤ 2 giây**, sự cố mới đẩy qua Socket.IO vào store kích hoạt `FloorPlan` refetch `/rooms/status` → ô `P.402` đổi màu cảnh báo đỏ/cam và hiện số sự cố mở mới. | `[ ]` |
| **TC-ROOM-03** | FR-ROOM-04 | POLL | Quản lý thiết bị: thêm mới, sửa tên, chuyển phòng, chặn khi có sự cố mở | W-QL mở `/admin/facilities` | 1. Thêm thiết bị mới vào `WC 3.1` → kiểm tra mã sinh tự động `TB-WC31-01`.<br>2. Sửa `TB-P302-01` (đang có sự cố mở `SC-0128`): thử chuyển sang phòng khác.<br>3. Thử đổi trạng thái `TB-P302-01` sang "Hoạt động". | 1. Tạo thành công kèm audit log, quét `/e/TB-WC31-01` trỏ đúng `WC 3.1`.<br>2. Chặn chuyển phòng (`409 MOVE_BLOCKED`).<br>3. Cảnh báo còn sự cố mở (`409 OPEN_INCIDENTS`), chỉ lưu khi xác nhận tiếp tục. *(Nếu mở 2 tab QL: tab kia cập nhật danh sách thiết bị sau tối đa 30 s.)* | `[ ]` |
| **TC-ROOM-04** | FR-ROOM-05 | FUNC | In nhãn QR hàng loạt & tải PNG từng phòng/thiết bị | W-QL mở `/admin/facilities/print` | 1. Lọc theo tầng 3, chọn loại nhãn Phòng / Thiết bị.<br>2. Bấm tải PNG cho 1 mã QR.<br>3. Kiểm tra bố cục xem trước in A4 (3 × 5 nhãn). | Đếm đúng số nhãn, tải được ảnh PNG quét ra đúng URL `/r/<slug>` hoặc `/e/<code>`, in không bị vỡ khung. | `[ ]` |

---

### Nhóm 3: Báo sự cố Realtime, Tải ảnh, Gộp trùng & Offline/Idempotency (RQ1)

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-REP-01** | FR-REP-01, 05, NFR-06 | **RT** | **Gửi báo cáo sự cố mới → hiển thị Realtime ngay trên Điều phối & Quản lý sự cố** | W-QL mở sẵn `/admin/dispatch` (và/hoặc tab 2 mở `/admin/incidents`); W-SV mở `/report/p304` | 1. Ở W-SV: nhập mô tả *"Máy chiếu phòng P.304 không lên nguồn, lớp đang học"*, bấm Gửi báo cáo.<br>2. Bấm đồng hồ và quan sát W-QL **(không F5)**. | 1. W-SV nhận mã mới dạng `SC-xxxx` tăng dần và hiện trong `/incidents`.<br>2. **≤ 2 giây** sau khi gửi, sự cố `#SC-xxxx` **tự động xuất hiện** trong hàng đợi `/admin/dispatch`, danh sách `/admin/incidents` và chuông thông báo Quản lý (*"Sự cố mới #SC-xxxx cần điều phối"*). | `[ ]` |
| **TC-REP-02** | FR-REP-08 | **RT** | Đính kèm ảnh thật khi báo sự cố & hiển thị sang màn Quản lý / KTV | W-SV mở `/report/p305`; W-QL mở `/admin/incidents` | 1. Ở W-SV: chọn 1–2 ảnh PNG/JPEG/WebP hợp lệ (và thử chọn file không phải ảnh hoặc > giới hạn) → gửi báo cáo.<br>2. Mở chi tiết sự cố vừa xuất hiện ở W-QL. | File sai định dạng bị từ chối; ảnh hợp lệ tải lên `POST /uploads` thành công (Supabase Storage hoặc `uploads/`), ảnh hiển thị rõ ngay ở chi tiết sự cố bên W-QL và W-KTV mà không lỗi đường dẫn. | `[ ]` |
| **TC-REP-03** | FR-REP-07 | **RT** | **Gộp báo cáo trùng trong 120 phút & người báo sau theo dõi Realtime** | `DEDUPE_WINDOW_MIN=120`; W-SV vừa tạo sự cố máy chiếu ở `P.304` (TC-REP-01); W-SV2 mở `/report/p304` | 1. Ở W-SV2: báo cùng lỗi *"Máy chiếu P.304 bị tắt đột ngột"* trong vòng 2 giờ.<br>2. Quan sát W-SV, W-SV2 và W-QL **(không F5)**. | 1. API trả `200 + merged: true` cùng mã `#SC-xxxx` của W-SV (không tạo sự cố thứ 2).<br>2. Số báo trùng tăng thêm 1 trên W-QL và W-SV; W-SV nhận thông báo *"Thêm 1 người báo cùng sự cố"*.<br>3. W-SV2 trở thành người theo dõi: xem được sự cố, chat được và nhận mọi cập nhật realtime, nhưng không thấy nút Xác nhận/Chấm sao. | `[ ]` |
| **TC-REP-04** | FR-REP-03, 04, NFR-01, 09 | **RT** | **Báo sự cố khi mất mạng (PWA Offline) → có mạng tự gửi & hiện Realtime bên QL** | Chạy bản build production; W-SV đã mở `/home` 1 lần để SW cache; W-QL mở `/admin/dispatch` | 1. Ở W-SV: bật **Offline** trong DevTools Network (hoặc ngắt mạng).<br>2. Vẫn mở được `/report/p306`, điền mô tả và bấm Gửi.<br>3. Mở `/offline` kiểm tra hàng đợi, thử F5 trang khi đang offline.<br>4. Tắt Offline (bật mạng lại) và quan sát cả W-SV lẫn W-QL **(không F5)**. | 1–2. Hiện trạng thái *"Đã lưu vào hàng đợi"*, lưu trong IndexedDB kèm `Idempotency-Key`.<br>3. Trang `/offline` mở được khi mất mạng, báo cáo vẫn còn nguyên sau khi tải lại.<br>4. Khi có mạng lại, báo cáo tự gửi lên server **đúng 1 lần** (0 mất, 0 trùng), đổi trạng thái "Đã gửi" kèm mã `#SC-xxxx`, và **xuất hiện realtime** ở `/admin/dispatch` bên W-QL. | `[ ]` |
| **TC-REP-05** | FR-REP-03 (D33) | FUNC | Bản ghi lỗi 4xx trong hàng đợi offline không chặn các bản ghi hợp lệ đứng sau | W-SV đang ở `/offline` | Chèn/tạo 1 bản ghi offline với phòng không tồn tại (`KHONG-CO`) đứng trước 1 bản hợp lệ (`P.302`), sau đó bật mạng lại. | Bản sai phòng bị đánh dấu **Không gửi được** kèm lý do server (`422`) và nút *"Xoá khỏi hàng đợi"*; bản `P.302` đứng sau vẫn gửi thành công và xuất hiện realtime bên W-QL. | `[ ]` |
| **TC-REP-06** | FR-REP-02, NFR-02 | FUNC | Chống trùng bằng `Idempotency-Key` khi gửi lặp / mạng chập chờn | Công cụ API/DevTools hoặc nhấn gửi đúp | Gửi 2 request `POST /incidents` liên tiếp (hoặc song song) cùng 1 `Idempotency-Key` và cùng nội dung; sau đó gửi tiếp cùng key nhưng khác nội dung. | Request đầu trả `201`; request lặp trả `200 + duplicate: true` cùng `id` cũ (chỉ tạo đúng 1 sự cố trên DB & màn QL); khác nội dung trả `409`. | `[ ]` |
| **TC-REP-07** | FR-REP-06 | FUNC | Kiểm tra ràng buộc phòng & thiết bị không hợp lệ | API / form | Gửi `POST /incidents` với `roomCode` không tồn tại hoặc `equipmentCode` không thuộc `roomCode` đó. | Server trả `422`, không tạo sự cố và không phát sự kiện outbox. | `[ ]` |

---

### Nhóm 4: AI Phân loại & Duyệt phân loại Realtime

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-AI-01** | FR-AI-01, 03 | **RT** | **Phân loại tức thì bằng luật + AI Gemini chạy nền cập nhật Realtime** | Cấu hình `AI_PROVIDER="gemini"` + `AI_API_KEY`; W-QL mở `/admin/incidents` | 1. W-SV gửi mô tả *"Quạt trần phòng P.308 kêu lạch cạch rất to, lớp đang học"* (mặc định MEDIUM → luật nâng lên `HIGH` vì có "lớp đang học").<br>2. Quan sát dòng sự cố ở W-QL trong 3–5 giây **(không F5)**. | 1. Ngay khi tạo: sự cố hiện lập tức với phân loại luật (không bị chậm do chờ LLM).<br>2. Sau 1–3 giây khi job AI xong: sự kiện `incident.classified` đẩy về cập nhật độ tin cậy, ghi chú AI, gợi ý KTV và hạn SLA (nếu ưu tiên đổi) ngay trên màn W-QL. | `[ ]` |
| **TC-AI-02** | FR-AI-02 | FUNC | Dự phòng khi LLM lỗi / quá hạn / tắt `AI_PROVIDER` | Để trống `AI_PROVIDER` hoặc đặt `AI_TIMEOUT_MS=1` | Gửi báo cáo sự cố mới từ W-SV. | Tạo sự cố không bị lỗi; sự cố giữ phân loại từ luật (`RULE_FALLBACK`), `audit_logs` ghi rõ lý do rơi về luật dự phòng. | `[ ]` |
| **TC-AI-03** | FR-AI-04 | **RT** | **Quản lý chấp nhận / sửa tay phân loại → cập nhật hạn SLA & thông báo Realtime** | W-QL mở chi tiết sự cố `NEW` ở `/admin/incidents`; W-SV mở `/incidents/[id]` | 1. Ở W-QL: bấm **Chấp nhận** trên 1 sự cố → kiểm tra gắn dấu đã duyệt.<br>2. Trên sự cố khác: sửa danh mục hoặc đổi mức ưu tiên từ `MEDIUM` lên `HIGH` → lưu.<br>3. Quan sát W-SV **(không F5)**. | 1. Lưu `classification_reviewed_at/by`, job AI không ghi đè nữa.<br>2. Nguồn đổi thành `MANUAL`, hạn SLA dời đúng chênh lệch; **W-SV nhận cập nhật mức ưu tiên & hạn SLA realtime** kèm thông báo đổi mức ưu tiên. | `[ ]` |
| **TC-AI-04** | FR-AI-04 (D19) | FUNC | Chặn duyệt nhầm (`409`) và cảnh báo hạn SLA mới đã quá giờ | 2 tab QL mở cùng 1 sự cố; hoặc sự cố cũ đã tạo > 4 giờ đang mức `MEDIUM` | 1. Tab QL1 sửa phân loại; Tab QL2 (chưa tải lại) bấm Chấp nhận.<br>2. Nâng mức một sự cố tạo cách đây 5 giờ lên `EMERGENCY` (hạn 30 phút đã trôi qua). | 1. Tab QL2 nhận `409 CLASSIFICATION_CHANGED` và tự làm mới.<br>2. Server trả `409 SLA_DEADLINE_PAST` yêu cầu xác nhận; đồng ý thì lưu và SLA đặt `OVERDUE` ngay. | `[ ]` |

---

### Nhóm 5: Điều phối chấm điểm (RQ3) & Phân công Realtime

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-DIS-01** | FR-DIS-01, 03 | FUNC | Kiểm tra bảng điểm chấm ứng viên 4 thành phần | W-QL mở `/admin/dispatch` | Chọn sự cố `SC-0127` (Nước, P.203) và 1 sự cố `AV` (P.302) để xem bảng ứng viên. | Chỉ hiện KTV đang trong ca (`onShift = true`, trừ `ktv6` đang nghỉ ca); KTV đúng chuyên môn & gần tầng đứng đầu với đủ 4 cột điểm (0,35 Chuyên môn + 0,25 Tải + 0,20 Khoảng cách + 0,20 Tốc độ). | `[ ]` |
| **TC-DIS-02** | FR-DIS-02 | **RT** | **Phân công KTV → việc hiện tức thì bên KTV & cập nhật trạng thái bên SV** | W-QL mở `/admin/dispatch`; W-KTV1 mở `/tech`; W-SV mở `/incidents` | 1. Ở W-QL: chọn sự cố `NEW` vừa báo bởi W-SV → bấm **Phân công** cho `Trần Văn B (ktv1)`.<br>2. Quan sát W-KTV1 và W-SV **(không F5)**. | **≤ 2 giây**:<br>- W-KTV1: sự cố xuất hiện ngay trong danh sách việc mới + chuông thông báo (*"Bạn được giao sự cố #SC-xxxx"*).<br>- W-SV: trạng thái đổi sang **Đã phân công**, hiện tên KTV phụ trách + thông báo cá nhân. | `[ ]` |
| **TC-DIS-03** | FR-DIS-02 | **RT** | **Phân công lại từ KTV1 sang KTV2 → KTV1 mất việc ngay, KTV2 nhận việc ngay** | W-KTV1 đang thấy sự cố ở `/tech`; W-KTV2 đang mở `/tech`; W-QL mở `/admin/incidents` hoặc `/admin/dispatch` | 1. Ở W-QL: phân công lại sự cố đó từ `ktv1` sang `ktv2`.<br>2. Quan sát W-KTV1 và W-KTV2 **(không F5)**. | **≤ 2 giây**: sự cố **biến mất khỏi danh sách của W-KTV1** (do `refresh` gặp `404` tự xoá khỏi store) và **xuất hiện ngay trên W-KTV2**. | `[ ]` |

---

### Nhóm 6: Vòng đời xử lý KTV, Check-in QR & Xác nhận Realtime

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-LIFE-01** | FR-LIFE-01, 04 | **RT** | **KTV nhận việc (`ASSIGNED → ACCEPTED`) cập nhật Realtime** | Sự cố `SC-0128` giao cho `ktv1`; W-SV2 (`minhanh_230001`) mở `/incidents/SC-0128`; W-QL mở `/admin/incidents` | 1. Ở W-KTV1: mở `/tech/SC-0128` → bấm **Nhận việc**.<br>2. Quan sát W-SV2 và W-QL **(không F5)**. | **≤ 2 giây**: trạng thái chuyển sang **KTV đã nhận** trên cả W-SV2 và W-QL, xuất hiện mốc timeline mới và tin nhắn hệ thống trong luồng chat. | `[ ]` |
| **TC-LIFE-02** | FR-LIFE-07 | FUNC | Check-in QR sai phòng bị chặn; QR đúng phòng/thiết bị hợp lệ | W-KTV1 ở `/tech/SC-0128` (phòng `P.302`) | 1. Bấm Bắt đầu xử lý → nhập/quét QR sai định dạng (`ABC`) và QR phòng khác (`P.203`).<br>2. Nhập/quét QR đúng phòng `P.302` hoặc thiết bị `TB-P302-01`. | 1. Bị chặn `422 QR_INVALID` / `WRONG_ROOM`, không đổi trạng thái.<br>2. Hợp lệ → chuyển sang **Đang xử lý (`IN_PROGRESS`)** kèm chứng cứ `presence` trong lịch sử. | `[ ]` |
| **TC-LIFE-03** | FR-LIFE-07 | **RT** | **KTV bắt đầu xử lý (`IN_PROGRESS`) hiển thị Realtime bên SV & QL** | W-SV2 mở `/incidents/SC-0128`; W-QL mở `/admin/incidents` | Sau bước 2 của TC-LIFE-02, quan sát W-SV2 và W-QL **(không F5)**. | **≤ 2 giây**: thanh tiến trình trên W-SV2 và W-QL nhảy sang bước **Đang xử lý**. | `[ ]` |
| **TC-LIFE-04** | FR-LIFE-08, FR-SLA-04 | **RT** | KTV tạm hoãn (`ON_HOLD`) dừng đồng hồ SLA & tiếp tục lại | W-KTV1 đang xử lý `SC-0128` | 1. Mở `/tech/SC-0128/complete`, chọn kết quả **Tạm hoãn** (nhập lý do thiếu linh kiện) → gửi.<br>2. Kiểm tra đồng hồ SLA đứng yên trên W-QL.<br>3. Quét lại QR `P.302` để **Tiếp tục xử lý**. | 1–2. Trạng thái đổi sang **Tạm hoãn** realtime ở SV & QL; đồng hồ SLA tạm dừng.<br>3. Tiếp tục thành công → hạn SLA được cộng đúng thời gian đã tạm hoãn. | `[ ]` |
| **TC-LIFE-05** | FR-LIFE-07 | **RT** | **KTV trả việc (`→ NEW`) quay về hàng đợi điều phối Realtime** | W-KTV1 giữ 1 sự cố mở; W-QL mở `/admin/dispatch` | 1. Ở W-KTV1: chọn **Trả việc**, thử bỏ trống lý do → sau đó nhập lý do đầy đủ và xác nhận.<br>2. Quan sát W-KTV1 và W-QL **(không F5)**. | Thiếu lý do bị chặn `422`; gửi thành công thì sự cố **biến mất khỏi W-KTV1** và **xuất hiện lại ngay ở hàng đợi `/admin/dispatch` bên W-QL** kèm thông báo *"KTV trả việc – cần phân công lại"*. | `[ ]` |
| **TC-LIFE-06** | FR-LIFE-08 | **RT** | **KTV báo hoàn thành kèm ảnh & vật tư → SV thấy ngay nút Xác nhận** | W-KTV1 ở `/tech/SC-0128/complete`; W-SV2 mở `/incidents/SC-0128` | 1. Chọn **Đã khắc phục**, thử gửi khi thiếu ảnh hoặc ghi chú < 5 ký tự.<br>2. Nhập ghi chú đầy đủ, vật tư, đính kèm ≥ 1 ảnh → gửi.<br>3. Quan sát W-SV2 và W-QL **(không F5)**. | 1. Bị chặn `422 REPORT_INCOMPLETE`.<br>2. Lưu `work_reports` thành công.<br>3. **≤ 2 giây**: W-SV2 chuyển sang **Chờ xác nhận**, hiện báo cáo kết quả + ảnh của KTV và 2 nút **Xác nhận đã sửa** / **Chưa khắc phục**. | `[ ]` |
| **TC-LIFE-07** | FR-LIFE-05, 06, 02, 03 | **RT** | **SV trả lại (`→ IN_PROGRESS`) / Xác nhận xong (`RESOLVED`) + Chấm sao Realtime & Khoá lạc quan** | W-SV2 mở `/incidents/SC-0128`; W-KTV1 mở `/tech/SC-0128` | 1. Ở W-SV2: thử bấm **Chưa khắc phục** (nhập lý do) → kiểm tra W-KTV1 quay lại `IN_PROGRESS` realtime.<br>2. KTV báo xong lại; W-SV2 bấm **Xác nhận đã sửa** và chấm **5 sao**.<br>3. *(Khoá lạc quan)* Dùng API gửi `PATCH /status` với `version` cũ. | 1. W-KTV1 lập tức chuyển lại **Đang xử lý** kèm lý do trả lại.<br>2. **≤ 2 giây**: trạng thái đổi **Đã hoàn thành** + hiển thị 5 sao trên W-KTV1 và W-QL.<br>3. Gửi `version` cũ trả `409` và client tự tải lại trạng thái mới nhất. | `[ ]` |

---

### Nhóm 7: SLA Engine & Chuyển cấp Realtime

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-SLA-01** | FR-SLA-01, 06, 07 | FUNC | Sửa thời hạn SLA, giờ làm việc và danh mục từ khoá | W-QL mở `/admin/sla` | 1. Đổi thời hạn mức `LOW` (trong khoảng 15 phút – 14 ngày) và bật/tắt công tắc **Chỉ tính giờ làm việc (07:00–21:00)** → Lưu.<br>2. Sửa từ khoá/tổ phụ trách của 1 danh mục → Lưu.<br>3. Tạo 1 sự cố mới để kiểm tra hạn SLA. | Lưu thành công, ghi `audit_logs`; sự cố mới áp dụng thời hạn mới (riêng `EMERGENCY` luôn tính 24/7 kể cả khi bật giờ làm việc). | `[ ]` |
| **TC-SLA-02** | FR-SLA-02, 03, 05, NFR-05 | **RT** | Nhắc 75% SLA & tự động chuyển `OVERDUE` + chuyển cấp bậc 1/bậc 2 | Đặt chính sách SLA thử nghiệm ngắn (vd 15 phút) hoặc kiểm tra bằng `pnpm test:api` | 1. Quan sát khi sự cố đạt 75% thời hạn.<br>2. Quan sát khi vượt quá hạn (và quá hạn thêm 2 giờ).<br>3. Tắt Redis thử chạy không Redis (vòng quét `SLA_SWEEP_MS`). | 1. Phát `incident.sla_warning` **đúng 1 lần** tới KTV & QL.<br>2. Tự chuyển sang `OVERDUE` + `escalationLevel = 1` realtime trên W-QL & W-KTV; quá +2h lên bậc 2 (`incident.escalated`).<br>3. Không có Redis vòng quét vẫn bắt đủ, không trùng. | `[ ]` |
| **TC-SLA-03** | FR-SLA-08 | **RT** | **Quản lý chuyển cấp thủ công cập nhật Realtime cho KTV** | W-QL mở chi tiết 1 sự cố đang mở ở `/admin/incidents`; W-KTV1 mở `/tech/[id]` | 1. Ở W-QL: nhập lý do chuyển cấp → bấm **Chuyển cấp** (bậc 0 → 1, rồi 1 → 2).<br>2. Thử bấm khi đã đạt bậc 2.<br>3. Quan sát W-KTV1 **(không F5)**. | 1. Tăng bậc, không đổi trạng thái, ghi `audit_logs`.<br>2. Bậc 2 bị chặn `MAX_ESCALATION`.<br>3. **≤ 2 giây**: W-KTV1 nhận thông báo *"Sự cố #... đã được chuyển cấp – ưu tiên xử lý"* và hiện huy hiệu bậc chuyển cấp mới. | `[ ]` |

---

### Nhóm 8: Chat sự cố & Đồng bộ bù khi mất kết nối (RQ2 / NFR-07)

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-CHAT-01** | FR-CHAT-01, 02 | **RT** | **Chat Realtime 3 chiều SV ↔ KTV ↔ Quản lý không cần F5** | W-SV2, W-KTV1, W-QL cùng mở luồng chat của `#SC-0128` | 1. W-SV2 gửi *"KTV đến nơi chưa ạ?"*.<br>2. W-KTV1 gửi *"Mình đang ở cầu thang tầng 3"*.<br>3. W-QL gửi *"Ưu tiên xong trước 15h nhé"*.<br>4. Thử ngắt mạng ở W-SV2 rồi gửi 1 tin nhắn. | 1–3. Tin nhắn xuất hiện tức thì (**≤ 1–2 giây**) trên cả 2 cửa sổ còn lại theo đúng thứ tự thời gian, không trùng.<br>4. Khi gửi lỗi mạng, hiện thông báo lỗi và **giữ nguyên nội dung đã gõ** trong ô nhập để gửi lại. | `[ ]` |
| **TC-CHAT-02** | FR-CHAT-03, 04 | **RT** | Đếm tin chưa đọc ở `/messages` & ẩn cuộc trò chuyện theo từng tài khoản | W-SV2 mở `/messages`; W-KTV1 mở `/incidents/SC-0128` | 1. Ở W-KTV1: gửi 2 tin nhắn mới.<br>2. Quan sát W-SV2 ở `/messages` **(không F5)**.<br>3. W-SV2 mở luồng chat đọc xong rồi quay lại `/messages`.<br>4. W-SV2 ẩn/xoá cuộc trò chuyện `#SC-0128` rồi kiểm tra bên W-KTV1. | 1–2. Luồng `#SC-0128` nhảy lên đầu và hiện badge **Chưa đọc** ngay lập tức.<br>3. Đọc xong badge biến mất.<br>4. Luồng ẩn chỉ biến mất trên tài khoản W-SV2 (bền qua F5), **không** xoá sự cố hay tin nhắn của W-KTV1 và W-QL. | `[ ]` |
| **TC-CHAT-03** | NFR-07, FR-ALERT-03 | **RT** | **Đồng bộ bù (`sync { afterId }`) sau khi mất kết nối mạng** | W-SV đang ở `/home`, W-QL ở `/admin/incidents` | 1. Tắt mạng (DevTools Offline) ở W-SV (trạng thái realtime chuyển `offline`).<br>2. Trong lúc W-SV offline: W-QL phân công sự cố, W-KTV1 nhắn 2 tin và đổi trạng thái.<br>3. Bật mạng lại cho W-SV **(không F5)**. | Socket tự kết nối lại (`ready`), gọi `sync { afterId }`, tự động tải bù toàn bộ sự kiện & tin nhắn bị lỡ lên màn hình và chuông thông báo mà không cần tải lại trang. | `[ ]` |

---

### Nhóm 9: Thông báo khu vực, Cảnh báo khẩn toàn màn hình & Web Push

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-ALERT-01** | FR-ALERT-01, 06 | **RT** | **Thông báo theo đối tượng (Lớp / Khoa / Khu vực / Cá nhân) gửi đúng người Realtime** | W-SV (`sv1`, lớp 23CNTT1), W-SV2 (`minhanh_230001`, lớp 23KT2), W-QL mở `/admin/alerts` | 1. Ở W-QL: chọn loại **Cá nhân** → chọn riêng `sv1` (hoặc chọn **Lớp** → `23KT2`), xem số người nhận dự kiến → chọn mức **Thông tin** → Gửi.<br>2. Quan sát W-SV và W-SV2 **(không F5)**. | Chỉ đúng người thuộc đối tượng chọn nhận thông báo realtime ở `/notifications` & banner; người không thuộc phạm vi **không** thấy thông báo đó kể cả sau khi F5. | `[ ]` |
| **TC-ALERT-02** | FR-ALERT-02, 03, 08 (D43, D44) | **RT** | **Phát cảnh báo khẩn (`EMERGENCY` hoặc mức `CRITICAL`) → tự bật & khoá toàn màn hình `/emergency`** | W-SV, W-GV, W-KTV1 đang ở `/home` hoặc `/tech`; W-QL mở `/admin/alerts` | 1. Ở W-QL: chọn loại **Khẩn cấp** (hoặc chọn **Toàn trường** + mức **Nghiêm trọng – sơ tán**), thử gửi khi chưa xác nhận → sau đó bấm **Tôi xác nhận & phát cảnh báo**.<br>2. Quan sát W-SV, W-GV, W-KTV1 và W-QL **(không F5)**. | 1. Thiếu xác nhận không gửi được (`400`).<br>2. **≤ 2 giây**: cả W-SV, W-GV và W-KTV1 **tự động chuyển sang màn đỏ toàn màn hình `/emergency`**, không có nút thu nhỏ; W-QL không bị khoá. | `[ ]` |
| **TC-ALERT-03** | FR-ALERT-08 | **RT** | Kiểm tra cơ chế khoá điều hướng khi chưa báo "Tôi đã an toàn" | W-SV đang bị khoá ở `/emergency` từ TC-ALERT-02 | 1. Nhấn nút Back của trình duyệt hoặc gõ tay `/home`, `/incidents`.<br>2. Bấm mở **Sơ đồ lối thoát (`/map`)**.<br>3. Từ `/map`, bấm vào liên kết Báo sự cố.<br>4. Quay lại `/emergency`, bấm **Tôi cần hỗ trợ**. | 1 & 3. Tự động ép quay lại `/emergency`.<br>2. Xem được `/map` bình thường.<br>4. Ghi trạng thái `HELP`, **chưa mở khoá** (nút *"Tôi đã an toàn"* vẫn hiển thị để bấm sau khi được hỗ trợ). | `[ ]` |
| **TC-ALERT-04** | FR-ALERT-04, 05 | **RT** | **Quản lý theo dõi số Đã xem / An toàn / Cần hỗ trợ Realtime & mở khoá** | W-QL đang mở khung theo dõi cảnh báo ở `/admin/alerts` | 1. W-SV bấm **Tôi cần hỗ trợ**.<br>2. W-KTV1 bấm **Tôi đã an toàn**.<br>3. Quan sát bộ đếm trên W-QL **(không F5)**.<br>4. Kiểm tra W-KTV1 đã mở khoá về `/tech` được chưa.<br>5. W-QL bấm **Kết thúc cảnh báo** → quan sát W-SV và W-GV **(không F5)**. | 1–3. Bộ đếm *Đã xem / Cần hỗ trợ / An toàn* trên W-QL tự cập nhật trong **≤ 2 giây** nhờ `alert.ack` kích hoạt `query-bridge` (kèm polling dự phòng 2 s).<br>4. W-KTV1 mở khoá ngay sau khi bấm An toàn.<br>5. **≤ 2 giây** sau khi QL kết thúc (`alert.resolved`), W-SV và W-GV tự mở khoá trở về dùng app bình thường. | `[ ]` |
| **TC-ALERT-05** | FR-ALERT-07 | **RT** | Thông báo đẩy Web Push cấp hệ điều hành khi ẩn/đóng tab | Đã cấu hình khoá VAPID cố định trong `apps/api/.env`; W-SV chạy trên `localhost` hoặc HTTPS, đã cấp quyền Thông báo | 1. Ở W-SV: bật thông báo đẩy (từ popup sau đăng nhập hoặc `/profile`), thu nhỏ/đóng tab.<br>2. Ở W-QL: phát cảnh báo khẩn hoặc phân công việc.<br>3. Bấm vào thông báo hệ điều hành hiện lên. | Hiện thông báo OS ngay cả khi thu nhỏ/đóng tab (cảnh báo khẩn giữ hiển thị `requireInteraction`); bấm vào mở thẳng đúng trang (`/emergency`, `/tech/[id]`, hoặc `/admin/alerts` nếu là Quản lý). | `[ ]` |

---

### Nhóm 10: Quản trị, Dashboard, Hiệu quả vận hành & Nhật ký

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-ADM-01** | FR-ADM-01, 06, FR-AI-05 | **RT + POLL** | Dashboard tổng quan cập nhật sự cố & chỉ số thống kê | W-QL mở `/admin`; W-SV tạo 1 sự cố mới | 1. Quan sát khối hàng đợi/sự cố mới nhất trên `/admin` **(không F5)**.<br>2. Đổi bộ lọc kỳ `7 ngày` / `30 ngày` / `Học kỳ`.<br>3. Chờ 30 s xem 4 thẻ KPI `/stats` & tỷ lệ sử dụng tài nguyên. | Danh sách sự cố nhảy tức thì từ store; số liệu `/stats` cập nhật theo bộ lọc và tự làm mới mỗi 30 s; có tỷ lệ sử dụng phòng/studio tính từ bảng `bookings` và gợi ý AI từ `/ai/insights`. | `[ ]` |
| **TC-ADM-02** | FR-ADM-07 | **POLL** | Màn Hiệu quả vận hành (KPI 120 ngày) | DB đã seed kèm lịch sử (`SEED_HISTORY=1`); W-QL mở `/admin/operations` | Đổi qua lại `7 ngày` / `30 ngày` / `Học kỳ` và đối chiếu các chỉ số. | Hiển thị đủ: thời gian theo giai đoạn (trung vị, p90) + chỗ nghẽn, đạt SLA theo mức ưu tiên, tỷ lệ sửa đạt lần đầu, độ lệch tải KTV (CV), thiết bị hỏng lặp lại, tỷ lệ tái phát 30 ngày so với kỳ trước. | `[ ]` |
| **TC-ADM-03** | FR-ADM-02, 03, 04, NFR-12 | **POLL** | Nhật ký hệ thống, chuỗi Domain Event & xuất CSV tiếng Việt | W-QL mở `/admin/audit` và `/admin/incidents` | 1. Sau khi tạo & phân công 1 sự cố, đứng yên tại `/admin/audit` tối đa 10 s.<br>2. Tìm kiếm theo mã sự cố `#SC-xxxx` và xem chuỗi Domain Event.<br>3. Bấm **Xuất CSV** ở `/admin/incidents` và `/admin/audit`, mở bằng Excel. | 1. Dòng audit mới và chuỗi `outbox_events` (`createdAt`, `publishedAt`) tự hiện sau **≤ 10 giây** (`refetchInterval: 10000`).<br>2–3. Tìm đúng dữ liệu; file CSV có UTF-8 BOM hiển thị chuẩn tiếng Việt có dấu và chặn công thức Excel độc hại. | `[ ]` |

---

### Nhóm 11: Phân hệ mở rộng 1 – Điểm danh QR (`FR-OUT-01`)

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-ATT-01** | FR-OUT-01 | **RT** | **Giảng viên mở phiên / đổi GPS / kết thúc phiên điểm danh → Sinh viên & Quản lý thấy Realtime** | W-GV mở `/attendance/session`; W-SV mở `/attendance`; W-QL mở `/admin/attendance` | 1. W-GV tạo phiên điểm danh mới (môn học, phòng `P.308`, bật/tắt GPS) → quan sát W-SV & W-QL **(không F5)**.<br>2. Chờ 30 giây kiểm tra mã QR xoay vòng.<br>3. W-GV bật/tắt GPS trực tiếp trong phiên. | 1 & 3. Sự kiện `attendance.session_updated` (`broadcast: true`) đẩy về **≤ 2 giây**, W-SV và W-QL thấy trạng thái phiên cập nhật ngay không cần F5.<br>2. Mã QR có token HMAC tự đổi mỗi 30 giây. | `[ ]` |
| **TC-ATT-02** | FR-OUT-01 | **RT** | **Sinh viên điểm danh → sĩ số bên Giảng viên & Quản lý tự cập nhật tức thì** | W-GV đang mở `/attendance/session`; W-SV mở `/attendance`; W-QL mở `/admin/attendance` | 1. Ở W-SV: nhập/quét mã của phiên đang mở (thử trước 1 mã cũ đã hết hạn 30 s, sau đó dùng mã hợp lệ).<br>2. Quan sát màn hình sĩ số bên W-GV và W-QL **(không F5)**. | 1. Mã hết hạn bị từ chối; mã hợp lệ báo điểm danh thành công, lịch sử chuyên cần bên W-SV cập nhật ngay.<br>2. Trong **≤ 2 giây**, sự kiện `attendance.checked_in` (`audienceIds: [lecturerId, studentId]`) đẩy về làm W-GV và W-QL tự tăng sĩ số có mặt và hiện tên `sv1` mà không cần F5. | `[ ]` |
| **TC-ATT-03** | FR-OUT-01 | **RT** | Kết thúc phiên điểm danh Realtime & chặn điểm danh trễ | W-GV mở `/attendance/session`; W-SV2 mở `/attendance` | 1. W-GV bấm **Kết thúc phiên** → quan sát W-SV2 **(không F5)**.<br>2. W-SV2 thử điểm danh vào phiên vừa kết thúc. | Phiên cập nhật trạng thái kết thúc tức thì (`attendance.session_updated`); W-SV2 bị từ chối điểm danh. | `[ ]` |

---

### Nhóm 12: Phân hệ mở rộng 2 – Sự kiện (`FR-OUT-02`)

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-EVT-01** | FR-OUT-02 | **RT** | **Tạo sự kiện mới từ Quản lý/Giảng viên → hiện tức thì phía Sinh viên** | W-QL mở `/admin/events` (hoặc W-GV ở `/teaching`); W-SV mở `/events` | 1. W-QL tạo 1 sự kiện mới (hoặc sức chứa nhỏ để test waitlist).<br>2. Quan sát W-SV đang mở `/events` **(không F5)**. | **≤ 2 giây**: sự kiện `event.created` (`broadcast: true`) kích hoạt làm mới `["events"]` → sự kiện mới tự xuất hiện trên W-SV không cần F5. | `[ ]` |
| **TC-EVT-02** | FR-OUT-02 | **RT** | **Đăng ký sự kiện, danh sách chờ (`WAITLIST`) & tự thăng hạng Realtime khi có người huỷ** | Sự kiện còn 1 suất cuối; W-SV và W-SV2 mở `/events/[slug]`; W-QL mở `/admin/events` | 1. W-SV bấm **Đăng ký** (chiếm suất cuối) → quan sát sĩ số trên W-SV2 & W-QL **(không F5)**.<br>2. W-SV2 bấm **Đăng ký** (vào `WAITLIST`).<br>3. W-SV bấm **Huỷ đăng ký** → quan sát W-SV2 **(không F5)**. | 1. W-SV2 & W-QL thấy sĩ số tăng tức thì (`event.registered`).<br>2. W-SV2 vào `WAITLIST`.<br>3. **≤ 2 giây**: `event.unregistered` + `event.waitlist_promoted` (`audienceIds: [u-sv2]`) đẩy về → W-SV2 tự đổi trạng thái sang `REGISTERED` và nhận thông báo chuông không cần F5. | `[ ]` |
| **TC-EVT-03** | FR-OUT-02 | **RT** | Check-in vé sự kiện Realtime & xuất CSV danh sách tham gia | W-QL mở `/admin/events`; W-SV mở `/events/[slug]` | 1. W-QL check-in cho người đã đăng ký ở sự kiện `EV-0001` → quan sát W-SV **(không F5)**.<br>2. W-QL bấm xuất CSV danh sách đăng ký. | **≤ 2 giây**: `event.checked_in` cập nhật trạng thái `CHECKED_IN` trên W-SV; file CSV tải về đầy đủ họ tên, đơn vị, trạng thái. | `[ ]` |

---

### Nhóm 13: Phân hệ mở rộng 3 – Đặt phòng & Mượn thiết bị (`FR-OUT-03`)

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-BKG-01** | FR-OUT-03 | **RT** | **Đặt phòng trống → đơn mới xuất hiện tức thì trên màn Duyệt của Quản lý** | W-SV mở `/booking`; W-QL mở `/admin/bookings` | 1. Ở W-SV: chọn phòng trống + khung giờ hợp lệ (vd `P.205`, 09:00–11:00) → bấm Đặt phòng.<br>2. Quan sát W-QL đang mở `/admin/bookings` **(không F5)**. | 1. W-SV thấy đơn `PENDING` ngay.<br>2. **≤ 2 giây**: `booking.created` đẩy về W-QL → đơn mới tự xuất hiện trong hàng chờ duyệt & lịch phòng + chuông thông báo Quản lý (*"Yêu cầu đặt phòng mới #BK-..."*). | `[ ]` |
| **TC-BKG-02** | FR-OUT-03 | FUNC | Chống trùng lịch bằng transaction & khoá phòng/thiết bị đang có sự cố | W-SV2 mở `/booking` | 1. Thử đặt trùng khung giờ `P. Studio` 08:00–11:00 (đã có `BK-0001` được duyệt).<br>2. Thử đặt phòng/thiết bị đang bị sự cố nghiêm trọng (vd `TB-P302-01` hoặc phòng đang khoá). | Server chặn trùng lịch (409) và hiển thị cảnh báo/khoá không cho đặt phòng/thiết bị đang gặp sự cố. | `[ ]` |
| **TC-BKG-03** | FR-OUT-03 | **RT** | **Quản lý duyệt / từ chối hoặc SV huỷ đơn → cập nhật Realtime giữa 2 bên (giữ riêng tư)** | W-QL mở `/admin/bookings`; W-SV mở `/booking`; W-GV mở `/booking` | 1. W-QL bấm **Duyệt** (hoặc **Từ chối**) đơn của W-SV → quan sát W-SV **(không F5)**.<br>2. W-SV tạo thêm 1 đơn `PENDING` khác rồi bấm **Huỷ** → quan sát W-QL **(không F5)**. | 1. **≤ 2 giây**: W-SV tự đổi trạng thái sang `APPROVED`/`REJECTED` kèm thông báo chuông; W-GV không nhận sự kiện riêng tư của W-SV.<br>2. **≤ 2 giây**: `booking.cancelled` cập nhật trạng thái huỷ ngay trên `/admin/bookings` của W-QL. | `[ ]` |
| **TC-BKG-04** | FR-OUT-03 | FUNC | Giảng viên tạo phiếu mượn thiết bị giảng dạy (`/teaching/borrow`) | W-GV mở `/teaching/borrow` | Tạo phiếu mượn thiết bị (phòng, giờ nhận/trả, danh sách thiết bị) → lưu → kiểm tra audit log `/admin/audit`. | `POST /campus/loans` lưu bền vào `device_loans`, ghi `audit_logs` và `outbox_events` (`campus.loan_created`) trong cùng transaction. | `[ ]` |

---

### Nhóm 14: Phân hệ mở rộng 4, 5, 6 – Bảo trì, Đồ thất lạc & Trợ lý AI (`FR-OUT-04..06`)

| Mã TC | Mã SRS | Loại | Kịch bản kiểm thử | Điều kiện & Tài khoản | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-MNT-01** | FR-OUT-06 | **RT** | **Tạo kế hoạch / lịch bảo trì định kỳ ở Quản lý → hiện tức thì bên KTV** | W-QL mở `/admin/maintenance`; W-KTV1 mở `/tech/maintenance`; W-SV mở `/home` | 1. Ở W-QL: tạo thêm 1 công việc bảo trì mới trong tuần hiện tại (hoặc nhận đề xuất bảo trì từ thống kê sự cố).<br>2. Quan sát W-KTV1 **(không F5)**. | **≤ 2 giây**: `maintenance.scheduled` (`audienceRoles: ["TECHNICIAN"]`) đẩy tới KTV → đầu việc mới xuất hiện ngay trên `/tech/maintenance` kèm thông báo chuông cho KTV (W-SV không bị spam). | `[ ]` |
| **TC-MNT-02** | FR-OUT-06 | **RT** | **KTV đánh dấu hoàn thành bảo trì → tiến độ bên Quản lý tăng tức thì** | W-KTV1 ở `/tech/maintenance`; W-QL ở `/admin/maintenance` | 1. W-KTV1 bấm hoàn thành 1 đầu việc bảo trì đang `SCHEDULED`.<br>2. Quan sát W-QL **(không F5)**. | **≤ 2 giây**: `maintenance.updated` đẩy về W-QL → đầu việc đổi sang `DONE` và thanh `% tiến độ` của kế hoạch tăng ngay không cần F5. | `[ ]` |
| **TC-LF-01** | FR-OUT-05 | **RT** | **Đăng tin Đồ thất lạc (Tìm đồ / Nhặt được) kèm ảnh thật → hiện tức thì ở mọi cửa sổ** | W-SV mở `/lost-found`; W-QL mở `/admin/lost-found`; W-SV2 mở `/lost-found` | 1. Ở W-SV: đăng tin tìm đồ hoặc nhặt được có đính kèm ảnh thật.<br>2. Quan sát W-QL và W-SV2 **(không F5)**. | Tải ảnh qua `/uploads` thành công; **≤ 2 giây** sau khi lưu, `lost_found.created` (`broadcast: true`) đẩy tin mới kèm ảnh hiển thị ngay trên cả W-QL và W-SV2. | `[ ]` |
| **TC-LF-02** | FR-OUT-05 | **RT** | **Quản lý xác nhận đã bàn giao / trả lại đồ → cập nhật Realtime phía Sinh viên** | W-QL mở `/admin/lost-found`; W-SV mở `/lost-found` | 1. W-QL chọn 1 tin đang `KEEPING`/`SEEKING` → bấm **Đã trả / Đã tìm thấy**.<br>2. Quan sát W-SV **(không F5)**. | **≤ 2 giây**: `lost_found.resolved` (`broadcast: true`) tự chuyển trạng thái món đồ sang `RETURNED` trên màn hình W-SV mà không cần F5. | `[ ]` |
| **TC-AST-01** | FR-OUT-04 | FUNC | Trợ lý AI tra cứu dữ liệu thật từ DB (và dự phòng khi không có Gemini) | W-SV mở `/assistant` | Lần lượt hỏi 4 câu:<br>1. *"Sự cố của tôi đến đâu rồi?"*<br>2. *"Hôm nay có phòng nào trống?"*<br>3. *"Sắp tới có sự kiện gì?"*<br>4. *"Có ai nhặt được đồ thất lạc không?"* | Trả lời khớp **đúng dữ liệu đang có trong PostgreSQL** (mã `#SC-xxxx`, phòng trống, sự kiện, số đồ thất lạc) kèm nút link nhanh điều hướng đúng màn hình; hoạt động cả khi tắt `GEMINI_API_KEY` (fallback `RULE_DB`). | `[ ]` |
| **TC-AST-02** | FR-OUT-04 | **RT** | **Trợ lý AI đặt phòng trực tiếp qua hội thoại → hiện tức thì ở Quản lý duyệt phòng** | W-SV mở `/assistant`; W-QL mở `/admin/bookings` | 1. Ở W-SV: gõ *"Đặt P.205 từ 14h đến 15h hôm nay"*.<br>2. Quan sát W-QL đang mở `/admin/bookings` **(không F5)**. | Trợ lý tạo đơn đặt phòng thật vào bảng `bookings` và trả xác nhận; **≤ 2 giây**, đơn mới tự xuất hiện trên `/admin/bookings` của W-QL nhờ `booking.created`. | `[ ]` |

---

## 4. Checklist 10 bước kiểm tra nhanh Realtime (5 phút trước buổi demo)

Đánh dấu nhanh 10 luồng **Realtime cốt lõi** trước khi lên trình bày:

1. `[ ]` **Báo sự cố mới** (`W-SV` gửi → hiện < 2 s ở `W-QL` `/admin/dispatch` và đổi màu `/map`).
2. `[ ]` **Gộp báo cáo trùng** (`W-SV2` báo trùng phòng/loại → không tạo bản mới, tăng đếm trùng realtime ở `W-QL`).
3. `[ ]` **AI phân loại & duyệt** (sự cố tự cập nhật gợi ý AI; `W-QL` đổi mức ưu tiên → hạn SLA đổi realtime ở `W-SV`).
4. `[ ]` **Phân công KTV** (`W-QL` giao `ktv1` → hiện < 2 s ở `W-KTV1` `/tech` và đổi trạng thái ở `W-SV`).
5. `[ ]` **KTV nhận việc + Check-in QR + Báo xong** (`W-KTV1` thao tác → timeline ở `W-SV` và `W-QL` chạy theo từng bước không F5).
6. `[ ]` **SV xác nhận & chấm sao** (`W-SV` bấm xác nhận 5 sao → `W-KTV1` và `W-QL` chuyển `RESOLVED` ngay).
7. `[ ]` **Chat 3 chiều** (`W-SV` ↔ `W-KTV1` ↔ `W-QL` nhận tin ngay, badge chưa đọc ở `/messages` tự tăng).
8. `[ ]` **Cảnh báo khẩn khoá toàn màn hình** (`W-QL` phát khẩn → `W-SV`/`W-KTV1` tự bật `/emergency` và bị khoá; bấm *An toàn* → bộ đếm ở `/admin/alerts` nhảy sau ≤ 2 s; kết thúc cảnh báo → tự mở khoá).
9. `[ ]` **Offline → Online (RQ1)** (`W-SV` bật Offline gửi báo cáo → bật Online lại tự gửi 1 lần, hiện realtime bên `W-QL`).
10. `[ ]` **Khoá tài khoản tức thì** (`W-QL` khoá tài khoản test → trình duyệt kia bị đăng xuất ngay < 2 s).

---

## 5. Kiến trúc cầu nối Realtime cho 6 phân hệ mở rộng (đã triển khai – D46)

- **Backend ([`apps/api/src/realtime/realtime.module.ts`](../apps/api/src/realtime/realtime.module.ts)):** `audienceOf` và `EventsGateway#sync` hỗ trợ `payload.audienceRoles` (vd. `["TECHNICIAN"]` cho bảo trì định kỳ, `["LECTURER"]` cho mượn thiết bị), `payload.audienceIds` (người đặt phòng, GV & SV điểm danh, người được thăng hạng sự kiện) và `broadcast: true` (sự kiện công khai, phiên điểm danh, đồ thất lạc).
- **Frontend ([`apps/web/src/lib/query-bridge.ts`](../apps/web/src/lib/query-bridge.ts), [`providers.tsx`](../apps/web/src/app/providers.tsx), [`remote.ts`](../apps/web/src/lib/remote.ts)):** `Providers` đăng ký `QueryClient` vào cầu nối; mỗi sự kiện Socket.IO live hoặc sự kiện bù khi kết nối lại (`sync`) tự động gọi `invalidateQueries` đúng các tiền tố cache (`booking.*`, `event.*`, `attendance.*`, `lost_found.*`, `maintenance.*`, `campus.*`, `alert.*`, `sla.*`, `category.*`, `user.*`, `equipment.*`, `incident.*`) để các màn đang mở tự làm mới trong **< 2 giây** không cần F5.
