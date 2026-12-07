<!-- =========================================================================
     BÁO CÁO ĐỒ ÁN TỐT NGHIỆP — DAU SMART CAMPUS
     Quy chuẩn trình bày:
       - Khổ A4, Mirror margins (Inside 3 cm, Outside 2 cm, Top/Bottom 2,5 cm)
       - Times New Roman 13 pt, giãn dòng 1,3, thụt đầu dòng 1 cm, After 6 pt
       - Chương: CHƯƠNG I, CHƯƠNG II… (số La Mã, trang mới)
       - Mục trong chương: bắt đầu lại từ 1., 1.1., 1.1.1.
       - Caption Ảnh và Bảng: đặt BÊN DƯỚI, in nghiêng, số chương Ả Rập
       - Trích dẫn: [1], [2]… liên kết nội bộ tới TÀI LIỆU THAM KHẢO cuối báo cáo
     ========================================================================= -->

<div align="center">

**BỘ GIÁO DỤC VÀ ĐÀO TẠO**
**TRƯỜNG ĐẠI HỌC KIẾN TRÚC ĐÀ NẴNG**
**KHOA CÔNG NGHỆ THÔNG TIN**

<br/>

![Logo Trường Đại học Kiến trúc Đà Nẵng](../apps/web/public/dau-logo.png)

<br/>

**BÁO CÁO ĐỒ ÁN TỐT NGHIỆP ĐẠI HỌC**
**NGÀNH CÔNG NGHỆ THÔNG TIN**

<br/>

# XÂY DỰNG HỆ THỐNG QUẢN LÝ VÀ ĐIỀU PHỐI SỰ CỐ CƠ SỞ VẬT CHẤT THỜI GIAN THỰC CHO TRƯỜNG ĐẠI HỌC KIẾN TRÚC ĐÀ NẴNG (DAU SMART CAMPUS)

<br/>

| | |
| --- | --- |
| **Giảng viên hướng dẫn** | `[CẦN XÁC NHẬN THÔNG TIN: Học hàm, học vị và họ tên GVHD]` |
| **Sinh viên thực hiện** | `[CẦN XÁC NHẬN THÔNG TIN: Họ và tên sinh viên]` |
| **Mã số sinh viên** | `[CẦN XÁC NHẬN THÔNG TIN: Mã số sinh viên]` |
| **Lớp** | `[CẦN XÁC NHẬN THÔNG TIN: Tên lớp]` |

<br/>

**Đà Nẵng, tháng 12 năm 2026**

</div>

---

## TÓM TẮT ĐỀ TÀI

Việc báo hỏng và xử lý sự cố cơ sở vật chất trong trường đại học có thể bị chậm và thiếu nhất quán khi thông tin đi qua nhiều kênh, kết nối mạng không ổn định và việc phân công kỹ thuật viên phụ thuộc vào kinh nghiệm của người trực. Đồ án xây dựng **DAU Smart Campus**, hệ thống hỗ trợ tiếp nhận, điều phối và theo dõi sự cố cơ sở vật chất cho Trường Đại học Kiến trúc Đà Nẵng.

Người dùng có thể quét mã QR để báo sự cố theo phòng hoặc thiết bị, theo dõi tiến độ và trao đổi với bộ phận xử lý; kỹ thuật viên nhận việc và báo kết quả, còn quản lý giám sát hạn xử lý và phát cảnh báo khẩn theo phạm vi cần thiết. Hệ thống hỗ trợ lưu báo cáo khi ngoại tuyến, gửi lại mà không tạo bản ghi trùng và đồng bộ sự kiện theo thời gian thực. Ngoài phân hệ sự cố, hệ thống có thêm sáu phân hệ mở rộng cho khuôn viên số (đặt phòng, sự kiện, điểm danh QR, đồ thất lạc, bảo trì định kỳ, trợ lý AI) và đã được triển khai thử nghiệm: API trên máy chủ VPS bằng Docker, giao diện web trên Vercel. Phân loại tự động chỉ đưa ra đề xuất để quản lý kiểm duyệt; việc phân công kỹ thuật viên dựa trên điểm tổng hợp từ chuyên môn, tải việc, khoảng cách và tốc độ xử lý.

Kiểm thử tự động và ba bộ thực nghiệm trên môi trường phát triển cho thấy cơ chế ngoại tuyến và chống trùng đáp ứng các kịch bản đã đo; kênh cảnh báo thời gian thực có độ trễ thấp; thuật toán điều phối chấm điểm cải thiện thời gian xử lý so với các cách phân công đối chứng trong mô phỏng. Những kết quả này chưa thay thế đánh giá trên môi trường vận hành thực tế của nhà trường.

**Từ khóa:** Sự cố cơ sở vật chất, ứng dụng web ngoại tuyến, thời gian thực, độ tin cậy dữ liệu, điều phối kỹ thuật viên, thời hạn xử lý.

---

## LỜI NÓI ĐẦU VÀ LỜI CẢM ƠN

Trong bối cảnh chuyển đổi số giáo dục đại học, chất lượng cơ sở vật chất phòng học, phòng thực hành và hạ tầng kỹ thuật ảnh hưởng trực tiếp đến tiến độ giảng dạy, học tập và an toàn trong khuôn viên nhà trường. Đồ án tốt nghiệp này là quá trình vận dụng tổng hợp các kiến thức nền tảng về phân tích thiết kế hệ thống, cơ sở dữ liệu, hệ phân tán, kiến trúc phần mềm hướng sự kiện và phát triển ứng dụng web hiện đại để giải quyết một bài toán vận hành thực tế tại Trường Đại học Kiến trúc Đà Nẵng.

Em xin gửi lời cảm ơn chân thành đến TS. Nguyễn Văn Hưng đã tận tình hướng dẫn, định hướng phạm vi nghiên cứu, góp ý chuyên môn và rà soát chặt chẽ trong suốt quá trình thực hiện đề tài. Em cũng xin cảm ơn quý thầy cô Khoa Công nghệ Thông tin, Trường Đại học Kiến trúc Đà Nẵng đã truyền đạt nền tảng kiến thức trong suốt khóa học, tạo điều kiện thuận lợi để hoàn thành đồ án.

Mặc dù em đã nỗ lực hoàn thiện hệ thống, kiểm thử tự động và thực nghiệm đánh giá trung thực, báo cáo khó tránh khỏi những hạn chế nhất định do phạm vi thực hiện cá nhân và điều kiện triển khai thực tế. Em rất mong nhận được ý kiến đóng góp quý báu của quý thầy cô hội đồng để tiếp tục hoàn thiện đề tài.

---

## LỜI CAM ĐOAN

Em xin cam đoan báo cáo đồ án tốt nghiệp *"Xây dựng hệ thống quản lý và điều phối sự cố cơ sở vật chất thời gian thực cho Trường Đại học Kiến trúc Đà Nẵng (DAU Smart Campus)"* là công trình nghiên cứu và phát triển do chính em thực hiện dưới sự hướng dẫn của TS. Nguyễn Văn Hưng.

Mọi đoạn mã nguồn, lược đồ cơ sở dữ liệu, kết quả kiểm thử và số liệu thực nghiệm trình bày trong báo cáo đều được trích xuất trung thực từ hệ thống thực tế đã xây dựng và thực thi; các tài liệu, công nghệ và giải pháp tham khảo đều được trích dẫn đầy đủ, rõ ràng trong danh mục tài liệu tham khảo. Những phần nằm ngoài phạm vi, chưa hiện thực hoặc mới chỉ đo trên môi trường phát triển đều được phân định trung thực trong báo cáo.

<div align="right">

*Đà Nẵng, ngày ... tháng 12 năm 2026*
**Sinh viên thực hiện**
*(Ký và ghi rõ họ tên)*

</div>

---

## MỤC LỤC

*(Khi xuất sang định dạng Word `.docx`, mục lục này được sinh tự động bằng trường `Table of Contents` theo các cấp `Heading 1` – `Heading 4`.)*

- **TÓM TẮT ĐỀ TÀI**
- **LỜI NÓI ĐẦU VÀ LỜI CẢM ƠN**
- **LỜI CAM ĐOAN**
- **DANH MỤC HÌNH ẢNH VÀ SƠ ĐỒ**
- **DANH MỤC BẢNG BIỂU**
- **DANH MỤC TỪ VIẾT TẮT VÀ THUẬT NGỮ**
- **CHƯƠNG I: TỔNG QUAN ĐỀ TÀI**
  - 1. Đặt vấn đề và lý do chọn đề tài
  - 2. Mục tiêu đề tài và các câu hỏi nghiên cứu
    - 2.1. Mục tiêu tổng quát và mục tiêu cụ thể
    - 2.2. Các câu hỏi nghiên cứu
  - 3. Đối tượng, phạm vi và ràng buộc của đề tài
    - 3.1. Đối tượng nghiên cứu và đối tượng sử dụng
    - 3.2. Phạm vi chức năng trong đồ án và phạm vi loại trừ
    - 3.3. Ràng buộc và giả định thiết kế
  - 4. Các giải pháp phần mềm liên quan
  - 5. Phương pháp nghiên cứu và bố cục báo cáo
- **CHƯƠNG II: CƠ SỞ LÝ THUYẾT VÀ CÔNG NGHỆ SỬ DỤNG**
  - 1. Kiến trúc hướng sự kiện và cơ chế bảo đảm độ tin cậy
    - 1.1. Mẫu thiết kế Transactional Outbox và cơ chế chuyển tiếp sự kiện
    - 1.2. Tính lũy đẳng (`Idempotency-Key`) và kiểm soát đồng thời
    - 1.3. Hàng đợi tác vụ trễ và cơ chế đối soát định kỳ
  - 2. Truyền thông thời gian thực và ứng dụng web ngoại tuyến
    - 2.1. WebSocket, Socket.IO và cơ chế đồng bộ bù sự kiện
    - 2.2. PWA, Service Worker, IndexedDB và Background Sync
  - 3. Điều phối đa tiêu chí, quản lý hạn xử lý và phân loại tự động có dự phòng
    - 3.1. Điều phối chấm điểm có trọng số đa tiêu chí
    - 3.2. Thời hạn xử lý sự cố, tạm dừng đồng hồ và chuyển cấp
    - 3.3. Phân loại văn bản bằng LLM kết hợp luật dự phòng
  - 4. Lựa chọn ngăn xếp công nghệ và công cụ phát triển
    - 4.1. Tầng giao diện người dùng (Frontend)
    - 4.2. Tầng dịch vụ backend và dữ liệu
    - 4.3. Công cụ kiểm thử, mô hình hóa và tích hợp liên tục
- **CHƯƠNG III: KHẢO SÁT VÀ PHÂN TÍCH HỆ THỐNG**
  - 1. Khảo sát hiện trạng
    - 1.1. Giới thiệu môi trường áp dụng hệ thống
    - 1.2. Quy trình nghiệp vụ hiện tại và những vấn đề tồn tại
    - 1.3. Đề xuất giải pháp và phạm vi hệ thống
  - 2. Phân tích yêu cầu hệ thống
    - 2.1. Quy tắc nghiệp vụ (Business Rules)
    - 2.2. Đặc tả yêu cầu chức năng (Functional Requirements)
    - 2.3. Đặc tả yêu cầu phi chức năng (Non-Functional Requirements)
    - 2.4. Các ràng buộc của hệ thống
  - 3. Xác định tác nhân và mô hình hóa Use Case
    - 3.1. Xác định các tác nhân
    - 3.2. Sơ đồ Use Case tổng quát
    - 3.3. Sơ đồ Use Case phân rã theo phân hệ
    - 3.4. Đặc tả chi tiết các Use Case
  - 4. Phân tích chức năng và luồng dữ liệu
    - 4.1. Danh sách chức năng và sơ đồ phân rã chức năng (BFD)
    - 4.2. Đặc tả chức năng chi tiết theo mô hình IPO (Input – Process – Output)
    - 4.3. Ma trận phân quyền và ma trận Đối tượng – Chức năng (CRUD)
  - 5. Mô hình hóa quy trình nghiệp vụ
    - 5.1. Sơ đồ hoạt động (Activity Diagram)
    - 5.2. Sơ đồ trạng thái (State Diagram)
  - 6. Tổng kết chương
- **CHƯƠNG IV: THIẾT KẾ HỆ THỐNG**
  - 1. Thiết kế kiến trúc hệ thống
    - 1.1. Kiến trúc tổng thể
    - 1.2. Kiến trúc tầng giao diện (Frontend / Client)
    - 1.3. Kiến trúc tầng xử lý nghiệp vụ (Backend / Server)
    - 1.4. Sơ đồ thành phần (Component Diagram)
  - 2. Thiết kế tương tác giữa các thành phần (Sequence Diagram)
    - 2.1. Sơ đồ tuần tự chức năng đăng nhập và quản lý phiên
    - 2.2. Sơ đồ tuần tự các chức năng nghiệp vụ chính
    - 2.3. Sơ đồ tuần tự các chức năng quản trị
  - 3. Thiết kế mô hình lớp
    - 3.1. Xác định các lớp đối tượng và mối quan hệ giữa các lớp
    - 3.2. Sơ đồ lớp mức phân tích và mức thiết kế (Class Diagram)
  - 4. Thiết kế cơ sở dữ liệu
    - 4.1. Xác định các thực thể và mô hình thực thể liên kết (ERD)
    - 4.2. Mô hình dữ liệu quan hệ và chuẩn hóa cơ sở dữ liệu
    - 4.3. Đặc tả chi tiết các bảng dữ liệu và các ràng buộc toàn vẹn
  - 5. Thiết kế giao tiếp dịch vụ (API) và bảo mật
    - 5.1. Quy chuẩn thiết kế API, danh sách API và cấu trúc Request/Response
    - 5.2. Cơ chế xác thực và phân quyền theo vai trò (RBAC)
  - 6. Thiết kế giao diện người dùng (UI/UX)
    - 6.1. Nguyên tắc thiết kế và sơ đồ điều hướng màn hình
    - 6.2. Wireframe giao diện phân hệ Người báo và Kỹ thuật viên
    - 6.3. Wireframe giao diện phân hệ Quản lý / Điều phối
  - 7. Thiết kế triển khai hệ thống
    - 7.1. Sơ đồ triển khai (Deployment Diagram)
    - 7.2. Yêu cầu môi trường triển khai
  - 8. Tổng kết chương
- **CHƯƠNG V: XÂY DỰNG VÀ KIỂM THỬ HỆ THỐNG**
  - 1. Môi trường phát triển và cấu trúc mã nguồn dự án
  - 2. Hiện thực hệ thống
    - 2.1. Xây dựng cơ sở dữ liệu
    - 2.2. Xây dựng tầng xử lý nghiệp vụ (Backend)
    - 2.3. Xây dựng giao diện người dùng (Frontend)
  - 3. Kết quả xây dựng các chức năng (Giao diện thực tế)
    - 3.1. Giao diện đăng nhập và quản lý tài khoản
    - 3.2. Giao diện chức năng dành cho Người báo và Kỹ thuật viên
    - 3.3. Giao diện chức năng dành cho Quản lý / Điều phối
  - 4. Kiểm thử hệ thống
    - 4.1. Mục tiêu và phương pháp kiểm thử
    - 4.2. Bảng kịch bản kiểm thử (Test Case)
    - 4.3. Kết quả và đánh giá kiểm thử
  - 5. Triển khai và đánh giá kết quả thực nghiệm
    - 5.1. Hiện trạng triển khai
    - 5.2. Thực nghiệm đánh giá độ tin cậy — RQ1 (`bench/rq1`)
    - 5.3. Thực nghiệm đánh giá độ trễ thời gian thực — RQ2 (`bench/rq2`)
    - 5.4. Thực nghiệm đánh giá thuật toán điều phối — RQ3 (`bench/rq3`)
  - 6. Tổng kết chương
- **CHƯƠNG VI: KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN**
  - 1. Tổng kết kết quả đạt được theo các câu hỏi nghiên cứu
  - 2. Ưu điểm và đóng góp chính của đồ án
  - 3. Hạn chế tồn tại
  - 4. Hướng phát triển tiếp theo
- **TÀI LIỆU THAM KHẢO**
- **PHỤ LỤC**
  - PHỤ LỤC A: MA TRẬN TRUY VẾT TOÀN TRÌNH
  - PHỤ LỤC B: DANH SÁCH 45 ROUTE ỨNG DỤNG WEB (`apps/web`)
  - PHỤ LỤC C: SỐ LIỆU CHI TIẾT THỰC NGHIỆM RQ3
  - PHỤ LỤC D: TỪ ĐIỂN DỮ LIỆU 16 BẢNG

---

## DANH MỤC HÌNH ẢNH VÀ SƠ ĐỒ

*(Trong Word `.docx` sinh tự động qua `Insert Table of Figures` theo bộ đếm `Anh`.)*

- **Ảnh 2.1:** Cơ chế Transactional Outbox, Idempotency-Key và đồng bộ bù sự kiện
- **Ảnh 3.1:** Sơ đồ ngữ cảnh mức 0 của hệ thống DAU Smart Campus
- **Ảnh 3.2:** Sơ đồ Use Case tổng quát hệ thống DAU Smart Campus
- **Ảnh 3.3:** Sơ đồ Use Case phân hệ M1 — Xác thực, Tài khoản và Phân quyền
- **Ảnh 3.4:** Sơ đồ Use Case phân hệ M2 — QR, Báo sự cố và Phân loại AI
- **Ảnh 3.5:** Sơ đồ Use Case phân hệ M3 — Điều phối và Xử lý vòng đời sự cố
- **Ảnh 3.6:** Sơ đồ Use Case phân hệ M4 — Giám sát hạn xử lý và Chuyển cấp
- **Ảnh 3.7:** Sơ đồ Use Case phân hệ M5 — Trao đổi, Cảnh báo khẩn và Quản trị
- **Ảnh 3.8:** Sơ đồ phân rã chức năng tổng quan (BFD) theo 6 phân hệ
- **Ảnh 3.9:** Sơ đồ hoạt động — Đăng nhập, giới hạn tần suất và phiên Socket.IO
- **Ảnh 3.10:** Sơ đồ hoạt động — Báo sự cố qua QR, hàng đợi offline và gộp trùng
- **Ảnh 3.11:** Sơ đồ hoạt động — Phân loại AI bất đồng bộ và duyệt phân loại
- **Ảnh 3.12:** Sơ đồ hoạt động — Điều phối chấm điểm đa tiêu chí và phân công KTV
- **Ảnh 3.13:** Sơ đồ hoạt động — KTV nhận việc, quét QR có mặt và báo kết quả
- **Ảnh 3.14:** Sơ đồ hoạt động — Người báo nghiệm thu xác nhận, trả lại và chấm sao
- **Ảnh 3.15:** Sơ đồ hoạt động — Giám sát hạn xử lý hai lớp, quá hạn và chuyển cấp
- **Ảnh 3.16:** Sơ đồ hoạt động — Phát cảnh báo khẩn và xác nhận an toàn
- **Ảnh 3.17:** Sơ đồ trạng thái vòng đời sự cố (8 trạng thái)
- **Ảnh 3.18:** Sơ đồ trạng thái phiên làm việc và kết nối Socket.IO phía Client
- **Ảnh 3.19:** Sơ đồ trạng thái hàng đợi ngoại tuyến IndexedDB và sự kiện Outbox
- **Ảnh 4.1:** Kiến trúc phía Web hai chế độ vận hành (Demo và API)
- **Ảnh 4.2:** Sơ đồ thành phần (Component Diagram) của hệ thống
- **Ảnh 4.3:** Sơ đồ tuần tự — Đăng nhập
- **Ảnh 4.4:** Sơ đồ tuần tự — Thiết lập phiên thời gian thực
- **Ảnh 4.5:** Sơ đồ tuần tự — Khóa tài khoản tức thời
- **Ảnh 4.6:** Sơ đồ tuần tự — Báo sự cố từ mã QR
- **Ảnh 4.7:** Sơ đồ tuần tự — Phân loại sự cố tự động
- **Ảnh 4.8:** Sơ đồ tuần tự — Duyệt phân loại AI
- **Ảnh 4.9:** Sơ đồ tuần tự — Sửa phân loại AI
- **Ảnh 4.10:** Sơ đồ tuần tự — Chấm điểm ứng viên kỹ thuật viên
- **Ảnh 4.11:** Sơ đồ tuần tự — Phân công kỹ thuật viên
- **Ảnh 4.12:** Sơ đồ tuần tự — Kỹ thuật viên nhận việc
- **Ảnh 4.13:** Sơ đồ tuần tự — Quét QR và bắt đầu xử lý
- **Ảnh 4.14:** Sơ đồ tuần tự — Báo kết quả xử lý
- **Ảnh 4.15:** Sơ đồ tuần tự — Xác nhận hoàn thành
- **Ảnh 4.16:** Sơ đồ tuần tự — Trả lại để tiếp tục xử lý
- **Ảnh 4.17:** Sơ đồ tuần tự — Chấm sao sau khi hoàn thành
- **Ảnh 4.18:** Sơ đồ tuần tự — Giám sát hạn và chuyển cấp tự động
- **Ảnh 4.19:** Sơ đồ tuần tự — Chuyển cấp thủ công
- **Ảnh 4.20:** Sơ đồ tuần tự — Phát cảnh báo khẩn
- **Ảnh 4.21:** Sơ đồ tuần tự — Phản hồi an toàn
- **Ảnh 4.22:** Sơ đồ tuần tự — Đồng bộ bù sau mất kết nối
- **Ảnh 4.23:** Sơ đồ lớp mức phân tích — Các thực thể nghiệp vụ cốt lõi
- **Ảnh 4.24:** Sơ đồ lớp mức thiết kế — Gói Domain thuần
- **Ảnh 4.25:** Sơ đồ lớp mức thiết kế — Gói Backend Services và Realtime
- **Ảnh 4.26:** Sơ đồ lớp mức thiết kế — Gói Web Client
- **Ảnh 4.27:** Sơ đồ quan hệ thực thể (ERD) 16 bảng PostgreSQL chuẩn Crow's Foot
- **Ảnh 4.28:** Sơ đồ quan hệ thực thể (ERD) phân hệ mở rộng và thông báo đẩy
- **Ảnh 4.29:** Sơ đồ điều hướng màn hình theo vai trò
- **Ảnh 4.30:** Wireframe phân hệ Người báo — Trang chủ, Báo sự cố, Theo dõi
- **Ảnh 4.31:** Wireframe phân hệ KTV — Việc của tôi, Chi tiết phiếu, Báo kết quả
- **Ảnh 4.32:** Wireframe cổng Quản lý — Tổng quan vận hành
- **Ảnh 4.33:** Wireframe cổng Quản lý — Điều phối nhân viên
- **Ảnh 4.34:** Sơ đồ triển khai (Deployment Diagram) Vercel và VPS
- **Ảnh 5.1:** Màn hình Đăng nhập trên thiết bị di động
- **Ảnh 5.2:** Màn hình Tài khoản và phân quyền của cổng Quản trị
- **Ảnh 5.3:** Màn hình Trang chủ Sinh viên / Giảng viên trên thiết bị di động
- **Ảnh 5.4:** Màn hình Sơ đồ mặt bằng 8 tầng tô màu theo trạng thái sự cố
- **Ảnh 5.5:** Màn hình Báo sự cố gắn sẵn thông tin phòng/thiết bị từ mã QR
- **Ảnh 5.6:** Màn hình Theo dõi và trao đổi theo sự cố
- **Ảnh 5.7:** Màn hình Cảnh báo khẩn toàn màn và phản hồi an toàn
- **Ảnh 5.8:** Màn hình Việc của tôi của Kỹ thuật viên
- **Ảnh 5.9:** Màn hình chi tiết phiếu công việc của Kỹ thuật viên tại hiện trường
- **Ảnh 5.10:** Màn hình Báo kết quả xử lý của Kỹ thuật viên
- **Ảnh 5.11:** Màn hình Dashboard thống kê và giám sát tổng quan cổng Quản trị
- **Ảnh 5.12:** Màn hình Điều phối sự cố kèm bảng điểm ứng viên kỹ thuật viên
- **Ảnh 5.13:** Màn hình Phát thông báo theo khu vực và Cảnh báo khẩn có xác nhận
- **Ảnh 5.14:** Màn hình Quản lý cơ sở vật chất, thiết bị và xuất mã QR
- **Ảnh 5.15:** Màn hình Quản lý sự cố của cổng Quản trị
- **Ảnh 5.16:** Màn hình Cấu hình hạn xử lý và danh mục sự cố
- **Ảnh 5.17:** Màn hình Nhật ký hệ thống
- **Ảnh 5.18:** Phân vị độ trễ đầu-cuối p50/p95/p99 theo số kết nối đồng thời (RQ2)
- **Ảnh 5.19:** Thời gian hoàn thành trung bình của 4 chiến lược điều phối (RQ3)

---

## DANH MỤC BẢNG BIỂU

*(Trong Word `.docx` sinh tự động qua `Insert Table of Figures` theo bộ đếm `Bang`.)*

- **Bảng 0.1:** Danh mục từ viết tắt và thuật ngữ sử dụng trong báo cáo
- **Bảng 1.1:** Các câu hỏi nghiên cứu định hướng kiến trúc và thực nghiệm
- **Bảng 1.2:** Phân định phạm vi chức năng trong đồ án và phạm vi loại trừ
- **Bảng 1.3:** Đối chiếu ba giải pháp quản lý sự cố và cơ sở vật chất liên quan
- **Bảng 2.1:** So sánh các chiến lược phân công sự cố với phương pháp chấm điểm
- **Bảng 2.2:** Tổng hợp ngăn xếp công nghệ, phiên bản thực tế và lý do lựa chọn
- **Bảng 3.1:** Thống kê 135 phòng và khu chức năng của tòa nhà chính theo tầng
- **Bảng 3.2:** Bảy danh mục sự cố, tổ phụ trách và ưu tiên mặc định
- **Bảng 3.3:** Kịch bản tham chiếu về quy trình tiếp nhận và xử lý sự cố theo phương thức thủ công
- **Bảng 3.4:** Nguyên nhân, hệ quả của các vấn đề tồn tại và yêu cầu đặt ra
- **Bảng 3.5:** Ánh xạ vấn đề – giải pháp – thành phần của hệ thống đề xuất
- **Bảng 3.6:** Danh sách 12 quy tắc nghiệp vụ cốt lõi của hệ thống
- **Bảng 3.7:** Yêu cầu chức năng nhóm Xác thực, Phòng/Thiết bị và Báo sự cố
- **Bảng 3.8:** Yêu cầu chức năng nhóm Phân loại AI, Vòng đời, Điều phối và hạn xử lý
- **Bảng 3.9:** Yêu cầu chức năng nhóm Trao đổi, Cảnh báo, Quản trị và Phân hệ mở rộng
- **Bảng 3.10:** Bảng đặc tả 17 yêu cầu phi chức năng và hiện trạng kiểm chứng
- **Bảng 3.11:** Các ràng buộc cốt lõi của đề tài
- **Bảng 3.12:** Danh sách tác nhân, vai trò và trách nhiệm chính trong hệ thống
- **Bảng 3.13:** Đặc tả Use Case UC-01 — Đăng nhập và thiết lập phiên thời gian thực
- **Bảng 3.14:** Đặc tả Use Case UC-10b — Tài khoản, cấu hình hạn xử lý và nhật ký
- **Bảng 3.15:** Đặc tả Use Case UC-03 — Báo sự cố bằng mã QR
- **Bảng 3.16:** Đặc tả Use Case UC-08 — Phân loại AI và duyệt phân loại
- **Bảng 3.17:** Đặc tả Use Case UC-07 — Điều phối chấm điểm và phân công KTV
- **Bảng 3.18:** Đặc tả Use Case UC-06 — KTV nhận việc, quét QR có mặt và báo kết quả
- **Bảng 3.19:** Đặc tả Use Case UC-04 — Theo dõi, trao đổi, nghiệm thu và chấm sao
- **Bảng 3.20:** Đặc tả Use Case UC-11 — Giám sát hạn xử lý hai lớp và chuyển cấp
- **Bảng 3.21:** Đặc tả Use Case UC-09 & UC-05 — Cảnh báo khẩn và phản hồi an toàn
- **Bảng 3.22:** Đặc tả Use Case UC-10a — Quản lý thiết bị và in nhãn QR
- **Bảng 3.23:** Tóm tắt ca sử dụng của sáu phân hệ mở rộng
- **Bảng 3.24:** Sáu phân hệ chức năng và ánh xạ sang ca sử dụng
- **Bảng 3.25:** Danh sách 28 chức năng lá theo 6 phân hệ
- **Bảng 3.26:** Đặc tả IPO các chức năng của người báo và kỹ thuật viên
- **Bảng 3.27:** Đặc tả IPO các chức năng của quản lý và tác nhân tự động
- **Bảng 3.28:** Ma trận phân quyền theo vai trò và quan hệ với sự cố
- **Bảng 3.29:** Ma trận CRUD giữa 26 bảng cơ sở dữ liệu và các ca sử dụng
- **Bảng 4.1:** Năm nguyên tắc kiến trúc cốt lõi của DAU Smart Campus
- **Bảng 4.2:** Tổng hợp tám rủi ro độ tin cậy và cơ chế xử lý trong kiến trúc
- **Bảng 4.3:** Bốn thành phần của thuật toán điều phối chấm điểm có trọng số
- **Bảng 4.4:** Ba mốc thời gian giám sát của Bộ giám sát hạn xử lý
- **Bảng 4.5:** Danh sách thực thể nghiệp vụ và hạ tầng của hệ thống
- **Bảng 4.6:** Danh mục 20 kiểu liệt kê (enum) trong lược đồ cơ sở dữ liệu
- **Bảng 4.7:** Đặc tả chi tiết bảng `incidents`
- **Bảng 4.8:** Từ điển dữ liệu các cột trọng tâm của hệ thống
- **Bảng 4.9:** Mười tám chỉ mục phục vụ truy vấn tần suất cao
- **Bảng 4.10:** Tiến hóa lược đồ cơ sở dữ liệu qua 14 tệp migration
- **Bảng 4.11:** Quy ước mã trạng thái HTTP và mã lỗi nghiệp vụ của REST API
- **Bảng 4.12:** Tổng hợp danh sách REST API endpoint theo phân hệ
- **Bảng 4.13:** Danh mục 31 sự kiện miền phát qua Transactional Outbox và Socket.IO
- **Bảng 4.14:** Ngữ cảnh gửi Web Push theo sự kiện và vai trò người nhận
- **Bảng 4.15:** Tổng hợp kiến trúc bảo mật nhiều lớp của hệ thống
- **Bảng 4.16:** Yêu cầu môi trường triển khai
- **Bảng 4.17:** Biến môi trường cấu hình hệ thống
- **Bảng 5.1:** Môi trường phát triển và kiểm thử
- **Bảng 5.2:** Các mức kiểm thử, công cụ và phương pháp
- **Bảng 5.3:** Kịch bản kiểm thử chức năng
- **Bảng 5.4:** Kịch bản kiểm thử API và độ tin cậy
- **Bảng 5.5:** Kịch bản kiểm thử phân quyền và bảo mật
- **Bảng 5.6:** Tổng hợp bộ kiểm thử đơn vị và tích hợp backend (Vitest)
- **Bảng 5.7:** Kết quả kiểm thử E2E trên trình duyệt và hiển thị đa thiết bị
- **Bảng 5.8:** Kết quả thực nghiệm đánh giá độ tin cậy RQ1 (`bench/rq1`)
- **Bảng 5.9:** Độ trễ đầu-cuối phát cảnh báo khẩn ở 3 mức tải (RQ2)
- **Bảng 5.10:** Thời gian hoàn thành, tỷ lệ đúng hạn xử lý và hàng đợi tối đa (RQ3, mô hình chính)
- **Bảng 5.11:** Mức giảm thời gian hoàn thành theo cặp ở mô hình chính và độ nhạy (RQ3)
- **Bảng 6.1:** Tổng kết mức độ đáp ứng ba câu hỏi nghiên cứu RQ1–RQ3
- **Bảng A.1:** Ma trận truy vết câu hỏi nghiên cứu – yêu cầu – thiết kế – kiểm chứng
- **Bảng B.1:** Tổng hợp các route của ứng dụng web Next.js 16 (`apps/web`)
- **Bảng C.1:** Các chỉ số phụ của mô phỏng điều phối RQ3 (mô hình chính)
- **Bảng D.1:** Từ điển dữ liệu bảng `users`
- **Bảng D.2:** Từ điển dữ liệu bảng `staff`
- **Bảng D.3:** Từ điển dữ liệu bảng `rooms`
- **Bảng D.4:** Từ điển dữ liệu bảng `equipment`
- **Bảng D.5:** Từ điển dữ liệu bảng `categories`
- **Bảng D.6:** Từ điển dữ liệu bảng `sla_policies`
- **Bảng D.7:** Từ điển dữ liệu bảng `app_settings`
- **Bảng D.8:** Từ điển dữ liệu bảng `incidents`
- **Bảng D.9:** Từ điển dữ liệu bảng `incident_status_events`
- **Bảng D.10:** Từ điển dữ liệu bảng `work_reports`
- **Bảng D.11:** Từ điển dữ liệu bảng `messages`
- **Bảng D.12:** Từ điển dữ liệu bảng `idempotency_keys`
- **Bảng D.13:** Từ điển dữ liệu bảng `outbox_events`
- **Bảng D.14:** Từ điển dữ liệu bảng `alerts`
- **Bảng D.15:** Từ điển dữ liệu bảng `alert_acks`
- **Bảng D.16:** Từ điển dữ liệu bảng `audit_logs`
- **Bảng D.17:** Từ điển dữ liệu bảng `bookings`
- **Bảng D.18:** Từ điển dữ liệu bảng `maintenance_plans`
- **Bảng D.19:** Từ điển dữ liệu bảng `maintenance_tasks`
- **Bảng D.20:** Từ điển dữ liệu bảng `events`
- **Bảng D.21:** Từ điển dữ liệu bảng `event_registrations`
- **Bảng D.22:** Từ điển dữ liệu bảng `attendance_sessions`
- **Bảng D.23:** Từ điển dữ liệu bảng `attendance_records`
- **Bảng D.24:** Từ điển dữ liệu bảng `lost_found_items`
- **Bảng D.25:** Từ điển dữ liệu bảng `device_loans`
- **Bảng D.26:** Từ điển dữ liệu bảng `push_subscriptions`

---

## DANH MỤC TỪ VIẾT TẮT VÀ THUẬT NGỮ

| Từ viết tắt / Thuật ngữ | Diễn giải |
| --- | --- |
| ABAC | Attribute-Based Access Control — kiểm soát truy cập dựa trên thuộc tính/quan hệ (ví dụ người báo, người theo dõi hoặc kỹ thuật viên được giao sự cố). |
| ACID | Atomicity, Consistency, Isolation, Durability — bốn tính chất bảo đảm toàn vẹn giao dịch của cơ sở dữ liệu quan hệ. |
| AI | Artificial Intelligence — trí tuệ nhân tạo; trong đề tài dùng để đề xuất phân loại sự cố và mức ưu tiên. |
| API | Application Programming Interface — giao diện lập trình ứng dụng. |
| AV | Audio-Visual — nhóm thiết bị nghe nhìn phòng học (máy chiếu, âm thanh, micro). |
| BFD | Business Function Diagram — sơ đồ phân rã chức năng nghiệp vụ. |
| CI | Continuous Integration — tích hợp liên tục (tự động kiểm tra kiểu, kiểm thử và biên dịch trên GitHub Actions). |
| CI/CD | Continuous Integration / Continuous Deployment — tích hợp và triển khai liên tục (`ci.yml` kiểm tra, `deploy-api.yml` đóng gói và triển khai API). |
| CMMS | Computerized Maintenance Management System — hệ thống quản lý bảo trì có sự hỗ trợ của máy tính. |
| CRUD | Create, Read, Update, Delete — bốn thao tác dữ liệu cơ bản: tạo, đọc, cập nhật, xóa. |
| CSDL | Cơ sở dữ liệu. |
| CSVC | Cơ sở vật chất. |
| CV | Coefficient of Variation — hệ số biến thiên (độ lệch chuẩn chia cho trung bình), dùng để đo độ lệch tải giữa các kỹ thuật viên trong RQ3. |
| DAU | Da Nang Architecture University — Trường Đại học Kiến trúc Đà Nẵng. |
| Docker / Docker Compose | Công cụ đóng gói ứng dụng thành container và khai báo nhiều container chạy cùng nhau (API, PostgreSQL, Redis). |
| E2E | End-to-End — kiểm thử đầu-cuối toàn bộ luồng nghiệp vụ. |
| ERD | Entity Relationship Diagram — sơ đồ thực thể và quan hệ. |
| FR | Functional Requirement — yêu cầu chức năng (đánh mã `FR-<NHÓM>-<SỐ>`). |
| GV | Giảng viên. |
| Haversine | Công thức tính khoảng cách đường tròn lớn giữa hai tọa độ trên mặt cầu Trái Đất; dùng xác minh sinh viên ở trong bán kính quanh phòng khi điểm danh. |
| HMAC | Hash-based Message Authentication Code — mã xác thực thông điệp dựa trên hàm băm; dùng ký mã QR điểm danh theo cửa sổ 30 giây. |
| HVAC | Heating, Ventilation, and Air Conditioning — hệ thống điều hòa không khí và thông gió. |
| Idempotency-Key | Khóa lũy đẳng do client sinh cho mỗi yêu cầu ghi tạo tài nguyên; gửi lặp cùng khóa không tạo bản ghi trùng. |
| ITSM | IT Service Management — quản lý dịch vụ công nghệ thông tin. |
| JSON / JSONB | JavaScript Object Notation / Binary JSON — định dạng trao đổi dữ liệu và kiểu lưu trữ cấu trúc linh hoạt trong PostgreSQL. |
| JWT | JSON Web Token — mã thông báo xác thực phiên làm việc ký bằng khóa bí mật. |
| KTV | Kỹ thuật viên phụ trách xử lý sự cố tại hiện trường. |
| LLM | Large Language Model — mô hình ngôn ngữ lớn (đề tài tích hợp Gemini API). |
| NFR | Non-Functional Requirement — yêu cầu phi chức năng (đánh mã `NFR-<SỐ>`). |
| ORM | Object-Relational Mapping — tầng ánh xạ đối tượng và cơ sở dữ liệu quan hệ (đề tài dùng Drizzle ORM). |
| Outbox | Bảng sự kiện miền được ghi trong cùng một giao dịch CSDL với dữ liệu nghiệp vụ để bảo đảm phát sự kiện tin cậy. |
| PCCC | Phòng cháy chữa cháy. |
| PWA | Progressive Web App — ứng dụng web tiến bộ hỗ trợ cài đặt trên thiết bị di động, lưu đệm tài nguyên và làm việc ngoại tuyến. |
| QL | Quản lý / Điều phối viên (Phòng Quản trị). |
| QR | Quick Response Code — mã phản hồi nhanh dán tại phòng học và thiết bị. |
| RBAC | Role-Based Access Control — kiểm soát truy cập theo vai trò (`STUDENT`, `LECTURER`, `TECHNICIAN`, `MANAGER`). |
| REST | Representational State Transfer — kiến trúc thiết kế dịch vụ web theo tài nguyên HTTP. |
| RQ | Research Question — câu hỏi nghiên cứu định hướng thực nghiệm (RQ1, RQ2, RQ3). |
| SSO | Single Sign-On — đăng nhập một lần dùng chung tài khoản tập trung của nhà trường. |
| SV | Sinh viên. |
| TĐK-0 | Tiền điều kiện chung áp dụng cho các Use Case yêu cầu phiên đăng nhập hợp lệ. |
| UC | Use Case — ca sử dụng. |
| UML | Unified Modeling Language — ngôn ngữ mô hình hóa thống nhất. |
| VAPID | Voluntary Application Server Identification — cặp khóa máy chủ dùng để ký và xác thực yêu cầu gửi Web Push. |
| VPS | Virtual Private Server — máy chủ ảo nơi chạy API, PostgreSQL và Redis. |
| Web Push | Chuẩn thông báo đẩy của trình duyệt, cho phép máy chủ gửi thông báo tới thiết bị đã đăng ký ngay cả khi ứng dụng web đã đóng. |

*Bảng 0.1: Danh mục từ viết tắt và thuật ngữ sử dụng trong báo cáo*

---

<div style="page-break-before: always;"></div>

# CHƯƠNG I: TỔNG QUAN ĐỀ TÀI

## 1. Đặt vấn đề và lý do chọn đề tài

Tại các cơ sở giáo dục đại học quy mô nhiều tầng và nhiều phòng chức năng như Trường Đại học Kiến trúc Đà Nẵng (DAU) — với cấu trúc mặt bằng gồm 8 tầng và 135 phòng học, phòng thực hành, không gian làm việc và khu vệ sinh — hoạt động giảng dạy phụ thuộc trực tiếp vào tình trạng sẵn sàng của hệ thống cơ sở vật chất (máy chiếu, âm thanh, hệ thống điện, điều hòa không khí, cấp thoát nước, mạng nội bộ và thiết bị an toàn). Trong vận hành thực tế, khi một thiết bị gặp sự cố ngay trong giờ giảng hoặc xuất hiện nguy cơ mất an toàn (chập điện, rò rỉ nước, báo cháy), tốc độ tiếp nhận, điều phối đúng kỹ thuật viên và cảnh báo kịp thời cho người đang có mặt trong khu vực đóng vai trò quyết định.

Tuy nhiên, quy trình báo hỏng và điều phối theo phương thức truyền thống (gọi điện thoại, nhắn tin qua các nhóm trò chuyện rời rạc, hoặc ghi sổ trực giấy) tồn tại năm bất cập kỹ thuật và vận hành rõ rệt:

1. **Thông tin đầu vào thiếu chuẩn hóa và chậm xác định vị trí:** Người báo phải nhập thủ công phòng và thiết bị; nhiều người báo cùng một sự cố có thể tạo công việc trùng.
2. **Rủi ro mất hoặc nhân đôi dữ liệu khi mạng chập chờn:** Kết nối yếu có thể làm mất phản hồi, khiến người dùng gửi lại và tạo báo cáo trùng nếu hệ thống thiếu cơ chế lưu tạm và chống trùng.
3. **Điều phối cảm tính và thiếu giám sát hạn xử lý:** Phân công thủ công khó xét đồng thời chuyên môn, tải việc, vị trí và tốc độ xử lý; sự cố cũng dễ bị bỏ quá hạn nếu không có cơ chế theo dõi.
4. **Thiếu minh bạch trong quá trình xử lý:** Người báo khó theo dõi tiến độ; bộ phận quản trị thiếu xác nhận hiện trường và nhật ký thay đổi trạng thái.
5. **Chưa có kênh cảnh báo khẩn có kiểm soát:** Cần phát cảnh báo nhanh theo khu vực, có người có thẩm quyền xác nhận và thu nhận phản hồi an toàn.

Từ những vấn đề trên, đề tài **"Xây dựng hệ thống quản lý và điều phối sự cố cơ sở vật chất thời gian thực cho Trường Đại học Kiến trúc Đà Nẵng (DAU Smart Campus)"** được thực hiện nhằm giải quyết đồng bộ từ khâu quét mã QR báo sự cố (hỗ trợ ngoại tuyến), phân loại tự động có kiểm duyệt, điều phối chấm điểm đa tiêu chí, giám sát hạn xử lý tự động cho đến trao đổi thời gian thực và cảnh báo khẩn cấp, đặt trọng tâm vào **độ tin cậy dữ liệu** và **hiệu quả điều phối**.

## 2. Mục tiêu đề tài và các câu hỏi nghiên cứu

### 2.1. Mục tiêu tổng quát và mục tiêu cụ thể

**Mục tiêu tổng quát:** Phân tích, thiết kế, xây dựng và đánh giá thực nghiệm một hệ thống quản lý và điều phối sự cố cơ sở vật chất thời gian thực có độ tin cậy cao, hoạt động ổn định cả trong điều kiện mạng chập chờn, phục vụ đầy đủ các vai trò tại Trường Đại học Kiến trúc Đà Nẵng.

**Mục tiêu cụ thể:**
- **Về nghiệp vụ:** Số hóa báo sự cố bằng QR, phân loại, điều phối, xử lý, nghiệm thu và cảnh báo khẩn; hỗ trợ quản lý phòng, thiết bị và các vai trò sử dụng chính.
- **Về kiến trúc và độ tin cậy:** Bảo đảm báo cáo và sự kiện không mất, không trùng khi mạng gián đoạn; hỗ trợ đồng bộ bù, truyền thông thời gian thực và giám sát hạn xử lý chịu lỗi.
- **Về thuật toán và tự động hóa:** Xây dựng, đánh giá thuật toán điều phối đa tiêu chí và cơ chế phân loại tự động có luật dự phòng, cho phép quản lý kiểm duyệt.
- **Về kiểm chứng thực nghiệm:** Kiểm thử các chức năng trọng yếu và thực hiện ba bộ thực nghiệm định lượng RQ1–RQ3.

### 2.2. Các câu hỏi nghiên cứu

Khác với một ứng dụng quản lý CRUD thông thường, kiến trúc và các yêu cầu phi chức năng của đề tài được định hướng trực tiếp bởi ba câu hỏi nghiên cứu tổng hợp trong Bảng 1.1.

| Mã | Câu hỏi nghiên cứu | Yêu cầu phi chức năng liên quan | Phương pháp kiểm chứng |
| --- | --- | --- | --- |
| **RQ1** | Kiến trúc hướng sự kiện kết hợp *Transactional Outbox*, `Idempotency-Key` và hàng đợi ngoại tuyến có bảo đảm **không mất, không trùng** báo cáo và sự kiện khi mạng chập chờn, phản hồi bị cắt hoặc tiến trình API dừng đột ngột không? | `NFR-01` đến `NFR-05` | Kiểm thử tích hợp API (`api.e2e.test.ts`), E2E (`e2e-realtime.mjs`) và bộ thực nghiệm `bench/rq1` |
| **RQ2** | Độ trễ đầu-cuối từ lúc phát cảnh báo khẩn qua API đến lúc người dùng nhận được qua Socket.IO (đi qua *Transactional Outbox*) đạt mức nào khi số kết nối đồng thời tăng từ 50 lên 200 và 500? | `NFR-06`, `NFR-07` | Bộ đo thực nghiệm `bench/rq2` (50 / 200 / 500 client × 30 mẫu) |
| **RQ3** | Thuật toán điều phối chấm điểm có trọng số có rút ngắn thời gian xử lý trung bình, nâng tỷ lệ đúng hạn xử lý và giữ hàng đợi mỗi kỹ thuật viên ngắn hơn các chiến lược phân công tuần tự hay không? | `FR-DIS-01` đến `04`, `NFR-08` | Kiểm thử đơn vị `domain.test.ts` và mô phỏng sự kiện rời rạc `bench/rq3` (1 440 lượt) |

*Bảng 1.1: Các câu hỏi nghiên cứu định hướng kiến trúc và thực nghiệm*

## 3. Đối tượng, phạm vi và ràng buộc của đề tài

### 3.1. Đối tượng nghiên cứu và đối tượng sử dụng

- **Đối tượng nghiên cứu:** Kiến trúc phần mềm hướng sự kiện đảm bảo độ tin cậy giao dịch (*Transactional Outbox*, `Idempotency-Key`, kiểm soát đồng thời), đồng bộ ngoại tuyến trên nền tảng PWA, truyền thông thời gian thực qua Socket.IO, bộ lập lịch hạn xử lý chịu lỗi và bài toán điều phối công việc đa tiêu chí.
- **Đối tượng sử dụng:** Bốn nhóm người dùng thực tế trong khuôn viên DAU gồm **Sinh viên** (`STUDENT`), **Giảng viên** (`LECTURER`), **Kỹ thuật viên** (`TECHNICIAN`) và **Quản lý / Điều phối viên Phòng Quản trị** (`MANAGER`), cùng hai tác nhân tự động là **Bộ giám sát hạn xử lý** và **Dịch vụ AI**.

### 3.2. Phạm vi chức năng trong đồ án và phạm vi loại trừ

Do đề tài do một sinh viên thực hiện trong thời hạn dưới 3 tháng, phạm vi được chia thành phân hệ lõi (quản lý và điều phối sự cố, nơi tập trung chiều sâu về thời gian thực, độ tin cậy và điều phối) và sáu phân hệ mở rộng phục vụ khuôn viên số. Ban đầu các phân hệ mở rộng chỉ dừng ở giao diện trình diễn; ở giai đoạn cuối, theo quyết định của chủ dự án (D34), chúng được nối backend thật nhưng dùng lại hạ tầng của phân hệ lõi (xác thực, `Idempotency-Key`, *Transactional Outbox*) và không thuộc đối tượng của ba câu hỏi nghiên cứu. Sự phân định này được tổng hợp trong Bảng 1.2.

| Nhóm phạm vi | Các chức năng / phân hệ | Trạng thái triển khai |
| --- | --- | --- |
| **Trong phạm vi lõi** | Xác thực JWT & phân quyền RBAC/ABAC; quét QR phòng/thiết bị và sơ đồ 8 tầng (135 phòng cố định); quản lý thiết bị và in nhãn QR A4; báo sự cố (hỗ trợ ngoại tuyến IndexedDB, `Idempotency-Key`, gộp trùng 120 phút, tải ảnh hiện trường); AI phân loại (Gemini) + luật dự phòng + duyệt/sửa phân loại; vòng đời sự cố 8 trạng thái + quét QR có mặt + báo kết quả kèm ảnh + chấm sao; điều phối chấm điểm có trọng số; Bộ giám sát hạn xử lý 2 lớp + chuyển cấp tự động/thủ công + giờ làm việc; chat theo sự cố và màn hình Tin nhắn; thông báo theo khu vực/khoa/lớp/cá nhân, cảnh báo khẩn xác nhận an toàn và thông báo đẩy Web Push; Dashboard thống kê (kèm tỷ lệ sử dụng tài nguyên), cấu hình hạn xử lý/danh mục, quản lý tài khoản và nhật ký hệ thống (`audit_logs` + chuỗi sự kiện outbox). | Đã hiện thực đầy đủ ở cả `apps/api` và `apps/web`, có kiểm thử tự động |
| **Phân hệ mở rộng (D34)** | Đặt phòng/thiết bị có duyệt và chống trùng lịch (`/booking`, `/admin/bookings`); Sự kiện có danh sách chờ, check-in, xuất CSV (`/events`, `/admin/events`); Điểm danh bằng QR xoay vòng 30 giây kèm xác minh GPS (`/attendance`, `/admin/attendance`); Đồ thất lạc (`/lost-found`, `/admin/lost-found`); Bảo trì định kỳ có đề xuất từ thống kê sự cố (`/admin/maintenance`, `/tech/maintenance`); Trợ lý AI tra cứu dữ liệu khuôn viên (`/assistant`); Tiện ích giảng dạy và mượn thiết bị (`/teaching`); trang Tiện ích tổng hợp (`/utilities`). | Nối backend thật (`apps/api`), có kiểm thử tích hợp (`out-of-scope.e2e.test.ts`); không thuộc phạm vi đánh giá RQ1–RQ3 |
| **Chưa hiện thực / loại bỏ** | Tự động phân công không cần quản lý duyệt (`FR-DIS-05`, chưa làm). Đăng nhập tập trung SSO của trường (`FR-AUTH-07`) bị loại bỏ theo quyết định chủ dự án, hệ thống dùng email + mật khẩu và JWT. | Ghi nhận là hướng phát triển / đã loại khỏi phạm vi |
| **Hoàn toàn loại trừ** | Nghiệp vụ học vụ và tài chính sinh viên: học phí, đăng ký tín chỉ, bảng điểm, thời khóa biểu. | Không thực hiện |

*Bảng 1.2: Phân định phạm vi chức năng trong đồ án và phạm vi loại trừ*

### 3.3. Ràng buộc và giả định thiết kế

Đề tài chịu bảy ràng buộc cốt lõi về nguồn lực thực hiện, ngăn xếp công nghệ, giao diện, ngôn ngữ, dữ liệu phòng, tính công khai của mã nguồn và vai trò của AI, cùng bốn giả định vận hành về nhãn QR, tài khoản, thiết bị đầu cuối và dữ liệu mô phỏng. Vì các ràng buộc này tác động trực tiếp tới đặc tả yêu cầu, nội dung chi tiết được trình bày tập trung tại Chương III, mục 2.4 (Bảng 3.11).

## 4. Các giải pháp phần mềm liên quan

Để làm rõ khoảng trống cần giải quyết của bài toán, đề tài đối chiếu ba nền tảng quản lý dịch vụ và bảo trì cơ sở vật chất phổ biến dựa trên tài liệu kỹ thuật chính thức của từng nhà sản xuất (không thực hiện thử nghiệm triển khai ba hệ thống thương mại này): **GLPI** [[1]](#ref-001), **Jira Service Management (JSM)** [[2]](#ref-002) và **MaintainX** [[3]](#ref-003). Kết quả đối chiếu được tổng hợp trong Bảng 1.3.

| Tiêu chí | GLPI [[1]](#ref-001) | Jira Service Management [[2]](#ref-002) | MaintainX [[3]](#ref-003) | DAU Smart Campus (Đề xuất) |
| --- | --- | --- | --- | --- |
| **Định hướng cốt lõi** | ITSM / Helpdesk và quản lý tài sản CNTT mã nguồn mở theo quy trình ITIL. | Quản lý dịch vụ CNTT (ITSM) đám mây theo hàng đợi (Queues) và tự động hóa. | CMMS ưu tiên di động (mobile-first) cho lệnh bảo trì và kỹ thuật viên hiện trường. | Quản lý & điều phối sự cố CSVC thời gian thực đặc thù cho trường đại học nhiều tầng. |
| **Báo sự cố bằng QR theo phòng & thiết bị** | Không tích hợp sẵn theo mặt bằng phòng học; cần mở rộng bằng plugin. | Không thiết kế mặc định cho định vị phòng/tầng vật lý qua QR. | Hỗ trợ tạo, in và quét QR cho tài sản/vị trí để tạo lệnh công việc nhanh. | Tích hợp sẵn QR cho 135 phòng cố định + thiết bị, gắn trực tiếp sơ đồ 8 tầng. |
| **Hoạt động ngoại tuyến (Offline) & chống trùng** | Phụ thuộc kết nối web trực tuyến; không có hàng đợi offline PWA mặc định. | Trình duyệt cổng yêu cầu phụ thuộc kết nối mạng. | Có chế độ Offline trên ứng dụng di động native (iOS/Android), đồng bộ lại khi có mạng. | PWA không cần cài app store: IndexedDB + Service Worker + `Idempotency-Key` + gộp báo cáo trùng 120 phút. |
| **Điều phối kỹ thuật viên** | Gán theo nhóm kỹ thuật hoặc quy tắc tĩnh (business rules). | Hàng đợi lọc bằng JQL và quy tắc tự động hóa theo điều kiện. | Phân công thủ công hoặc theo nhóm/địa điểm. | **Chấm điểm đa tiêu chí có trọng số** (chuyên môn, tải hiện tại, khoảng cách tầng, tốc độ) kèm giải thích minh bạch. |
| **Quản lý hạn xử lý & Chuyển cấp** | Có hạn xử lý/cam kết nội bộ và tự động chuyển cấp theo thời gian phản hồi/xử lý. | cơ chế theo dõi thời hạn xử lý đầy đủ (đồng hồ bắt đầu/tạm dừng/dừng, lịch làm việc, cảnh báo màu). | Tập trung vào thời hạn lệnh công việc và bảo trì định kỳ. | Bộ giám sát hạn xử lý 2 lớp (BullMQ + vòng quét đối soát), tạm dừng khi `ON_HOLD`, giờ làm việc, chuyển cấp tự động & thủ công. |
| **AI phân loại & Cảnh báo khẩn khuôn viên** | Không có sẵn phân loại LLM kèm luật dự phòng và cảnh báo khẩn theo khu vực tòa nhà. | Có trợ lý AI ở gói trả phí; không hướng tới cảnh báo an toàn khuôn viên trường. | Tập trung quy trình bảo trì nhà máy; không có kênh báo an toàn sinh viên/giảng viên. | Gemini AI + luật dự phòng tự động; cảnh báo khẩn bắt buộc xác nhận + theo dõi an toàn realtime qua Socket.IO. |

*Bảng 1.3: Đối chiếu ba giải pháp quản lý sự cố và cơ sở vật chất liên quan*

Từ Bảng 1.3 có thể thấy GLPI và Jira Service Management mạnh về quy trình ticket và hạn xử lý, còn MaintainX hỗ trợ tốt QR và thao tác hiện trường. DAU Smart Campus tập trung kết hợp báo sự cố ngoại tuyến, chống trùng, điều phối theo điều kiện phòng học nhiều tầng và cảnh báo khẩn trong một ứng dụng web dùng chung. Đây là khoảng trống mà đề tài lựa chọn giải quyết.

Bối cảnh tiếp nhận và xử lý sự cố cơ sở vật chất cùng các vấn đề đặt ra được phân tích tại Chương III, mục 1; quy trình vận hành thực tế vẫn cần được xác minh với Phòng Quản trị.

## 5. Phương pháp nghiên cứu và bố cục báo cáo

Đề tài kết hợp bốn phương pháp nghiên cứu và kỹ thuật phần mềm xuyên suốt quá trình thực hiện:
- **Khảo sát tài liệu và phân tích hướng đối tượng:** Đối chiếu giải pháp liên quan, chuẩn hóa yêu cầu và mô hình hóa nghiệp vụ bằng UML, BFD và ERD.
- **Thiết kế hướng độ tin cậy:** Tách logic nghiệp vụ quan trọng thành các hàm thuần, kết hợp cơ chế lưu và phát sự kiện có thể phục hồi để thuận tiện kiểm chứng.
- **Hiện thực lặp kèm tích hợp liên tục (CI):** Phát triển theo phân hệ, kiểm tra kiểu, lint, biên dịch và chạy kiểm thử tự động thường xuyên.
- **Thực nghiệm định lượng và mô phỏng:** Đo độ tin cậy, độ trễ realtime và hiệu quả điều phối bằng ba kịch bản RQ1–RQ3 có thể tái lập.

**Bố cục báo cáo gồm 6 chương:**
- **Chương I — Tổng quan đề tài:** Trình bày bối cảnh, lý do chọn đề tài, mục tiêu, ba câu hỏi nghiên cứu RQ1–RQ3, phạm vi, ràng buộc và đối chiếu các giải pháp liên quan.
- **Chương II — Cơ sở lý thuyết và công nghệ sử dụng:** Hệ thống hóa nền tảng kỹ thuật về kiến trúc hướng sự kiện, *Transactional Outbox*, `Idempotency-Key`, PWA ngoại tuyến, Socket.IO, điều phối đa tiêu chí, hạn xử lý, phân loại AI có dự phòng và lý do lựa chọn ngăn xếp công nghệ.
- **Chương III — Khảo sát và phân tích hệ thống:** Khảo sát môi trường áp dụng và quy trình hiện tại, phân tích quy tắc nghiệp vụ, yêu cầu chức năng, phi chức năng và ràng buộc; xác định tác nhân, mô hình hóa Use Case, phân rã chức năng (BFD), đặc tả IPO, ma trận phân quyền – CRUD, sơ đồ hoạt động và sơ đồ trạng thái.
- **Chương IV — Thiết kế hệ thống:** Thiết kế kiến trúc tổng thể, tầng giao diện, tầng nghiệp vụ và sơ đồ thành phần; sơ đồ tuần tự; mô hình lớp; cơ sở dữ liệu 26 bảng (ERD phân hệ sự cố và phân hệ mở rộng, mô hình quan hệ, chuẩn hóa, ràng buộc toàn vẹn); API và bảo mật RBAC; giao diện (sơ đồ điều hướng, wireframe) và thiết kế triển khai.
- **Chương V — Xây dựng và kiểm thử hệ thống:** Môi trường phát triển và cấu trúc mã nguồn, hiện thực cơ sở dữ liệu – backend – frontend, giao diện thực tế theo vai trò, kịch bản và kết quả kiểm thử, hiện trạng triển khai và kết quả ba thực nghiệm RQ1–RQ3.
- **Chương VI — Kết luận và hướng phát triển:** Đối chiếu mức độ đạt mục tiêu theo từng câu hỏi nghiên cứu, tổng kết đóng góp, chỉ rõ các hạn chế hiện tại và đề xuất hướng phát triển tiếp theo.

---

<div style="page-break-before: always;"></div>

# CHƯƠNG II: CƠ SỞ LÝ THUYẾT VÀ CÔNG NGHỆ SỬ DỤNG

Chương này trình bày các nền tảng lý thuyết và lựa chọn công nghệ được áp dụng trực tiếp vào thiết kế và hiện thực hệ thống DAU Smart Campus. Các nội dung được chọn lọc bám sát ba câu hỏi nghiên cứu RQ1–RQ3, không trình bày dàn trải các khái niệm không sử dụng trong mã nguồn.

## 1. Kiến trúc hướng sự kiện và cơ chế bảo đảm độ tin cậy

Trong hệ thống quản lý sự cố thời gian thực, một thao tác ghi vừa phải lưu dữ liệu bền vững, vừa cần phát thông báo. Nếu hai việc diễn ra riêng rẽ, tiến trình có thể dừng sau khi lưu nhưng trước khi phát, hoặc phát sự kiện cho giao dịch sau đó bị hủy. Đây là bài toán ghi kép (*dual-write*) mà kiến trúc cần giải quyết [[4]](#ref-004).

### 1.1. Mẫu thiết kế Transactional Outbox và cơ chế chuyển tiếp sự kiện

Mẫu thiết kế **Transactional Outbox** giải quyết bài toán ghi kép (*dual-write*) bằng cách tận dụng tính nguyên tử ACID của chính cơ sở dữ liệu quan hệ [[4]](#ref-004). Thay vì gọi trực tiếp hệ thống nhắn tin hay WebSocket trong logic nghiệp vụ, dịch vụ chỉ chèn thêm một bản ghi mô tả sự kiện miền vào bảng `outbox_events` (và bản ghi kiểm toán vào `audit_logs`) trong **cùng một giao dịch CSDL** với thao tác thay đổi dữ liệu nghiệp vụ. Nhờ đó, toàn bộ trạng thái nghiệp vụ, sự kiện miền và nhật ký kiểm toán hoặc cùng được cam kết (`COMMIT`), hoặc cùng bị hủy bỏ (`ROLLBACK`).

Một tiến trình nền (*Message Relay*) đọc các sự kiện đã cam kết, phát tới kênh đích rồi đánh dấu đã xử lý. Nếu tiến trình dừng trước khi đánh dấu, sự kiện có thể được phát lại; vì vậy mô hình có ngữ nghĩa chuyển phát **ít nhất một lần**, còn bên nhận phải xử lý được sự kiện lặp.

Khi mở rộng hệ thống theo chiều ngang với nhiều bản sao (instance) `OutboxRelay` chạy đồng thời, nguy cơ hai relay cùng đọc và phát trùng một sự kiện được loại bỏ bằng mệnh đề khóa hàng `SELECT ... FOR UPDATE SKIP LOCKED` của PostgreSQL [[5]](#ref-005). Mệnh đề này cho phép mỗi giao dịch relay khóa độc quyền một lô bản ghi chưa phát và tự động bỏ qua những bản ghi đang bị relay khác khóa mà không cần chờ đợi, vừa ngăn trùng lặp vừa duy trì thông lượng cao.

### 1.2. Tính lũy đẳng (`Idempotency-Key`) và kiểm soát đồng thời

Khi phản hồi của yêu cầu tạo sự cố bị mất sau lúc máy chủ đã lưu dữ liệu, trình duyệt có thể gửi lại. Nếu không nhận diện được yêu cầu lặp, máy chủ sẽ tạo nhiều báo cáo cho cùng một thao tác.

Chuẩn dự thảo IETF về trường tiêu đề **`Idempotency-Key`** định nghĩa cơ chế để client đính kèm một định danh duy nhất (thường là UUID v4) cho mỗi yêu cầu ghi không lũy đẳng [[6]](#ref-006). Ở phía máy chủ, khóa này được lưu trong bảng `idempotency_keys` với ràng buộc duy nhất (`PRIMARY KEY`) và được kiểm tra **bên trong cùng giao dịch tạo tài nguyên**:
- Nếu khóa chưa tồn tại: máy chủ chèn khóa, tạo tài nguyên mới, ghi outbox/audit và trả về mã `201 Created`.
- Nếu khóa đã tồn tại cho cùng người dùng và cùng phạm vi thao tác (`scope`): máy chủ không tạo thêm bản ghi mà trả về chính tài nguyên đã tạo trước đó kèm mã `200 OK` và cờ `duplicate: true`.
- Nếu cùng khóa bị tái sử dụng cho người dùng hoặc phạm vi khác: máy chủ từ chối bằng mã `409 Conflict`.
- Nếu nhiều yêu cầu mang cùng một khóa đến **đồng thời** (race condition): ràng buộc duy nhất của PostgreSQL buộc các giao dịch đến sau phải chờ giao dịch đầu tiên kết thúc rồi rơi vào nhánh trả về kết quả cũ, bảo đảm tuyệt đối chỉ có đúng 1 bản ghi được tạo.

Khi nhiều người cùng cập nhật một sự cố, cần phối hợp khóa hàng trong giao dịch với kiểm tra phiên bản dữ liệu. Yêu cầu dựa trên phiên bản cũ phải bị từ chối để tránh ghi đè thay đổi của người khác.

Tổng thể sự phối hợp giữa hàng đợi ngoại tuyến, `Idempotency-Key`, *Transactional Outbox* và đồng bộ bù `sync` được khái quát trong Ảnh 2.1.

![Ảnh 2.1: Cơ chế Transactional Outbox, Idempotency-Key và đồng bộ bù sự kiện](diagrams/svg/dia-23-outbox-concept.svg)

*Ảnh 2.1: Cơ chế Transactional Outbox, Idempotency-Key và đồng bộ bù sự kiện*

### 1.3. Hàng đợi tác vụ trễ và cơ chế đối soát định kỳ

Các mốc hạn xử lý cần được thực thi kể cả khi tiến trình ứng dụng khởi động lại; bộ hẹn giờ chỉ lưu trong bộ nhớ không đáp ứng được yêu cầu này.

Hệ thống hàng đợi tác vụ trên nền Redis như **BullMQ** hỗ trợ **tác vụ trễ (delayed jobs)** bằng cấu trúc tập hợp có thứ tự (*sorted set*) lưu dấu thời gian kích hoạt, đi kèm cơ chế thử lại có giãn cách mũ (*exponential backoff*) và chống đặt trùng job qua `jobId` định danh [[7]](#ref-007). Tuy nhiên, Redis trong nhiều cấu hình vẫn có thể mất dữ liệu hàng đợi hoặc bị gián đoạn tạm thời. Do đó, kiến trúc chịu lỗi sử dụng **mô hình hai lớp**: lớp thứ nhất dùng BullMQ delayed job cho độ chính xác cao; lớp thứ hai là **vòng quét đối soát định kỳ (reconciliation sweep)** truy vấn trực tiếp bảng `incidents` trong PostgreSQL (nguồn chân lý duy nhất) để phát hiện mọi sự cố đã quá mốc nhưng chưa được xử lý. Để cả hai lớp cùng chạy mà không gây tác dụng phụ kép, hàm thực thi bước hạn xử lý phải đảm bảo tính **lũy đẳng theo trạng thái hiện tại**: khóa dòng sự cố và tính lại bước đến hạn trước khi ghi.

## 2. Truyền thông thời gian thực và ứng dụng web ngoại tuyến

### 2.1. WebSocket, Socket.IO và cơ chế đồng bộ bù sự kiện

Cơ chế HTTP hỏi thăm định kỳ làm tăng độ trễ và số yêu cầu khi cần đẩy sự kiện tới nhiều người dùng. WebSocket duy trì kết nối hai chiều, phù hợp với thông báo và trao đổi theo sự cố.

Trên nền WebSocket, thư viện **Socket.IO** cung cấp các trừu tượng thiết yếu cho ứng dụng nghiệp vụ [[8]](#ref-008):
- **Xác thực bắt tay (Handshake Auth):** Gửi JWT ngay khi khởi tạo kết nối để máy chủ kiểm tra danh tính và trạng thái hoạt động tài khoản trước khi cấp quyền nhận sự kiện.
- **Định tuyến theo phòng (Rooms):** Mỗi kết nối tự động gia nhập phòng định danh cá nhân `user:<id>` và phòng theo vai trò `role:<role>`, cho phép máy chủ gửi chính xác sự kiện tới người báo, người theo dõi báo cáo trùng, kỹ thuật viên được giao hoặc phát quảng bá (`broadcast`) tới toàn trường khi có cảnh báo khẩn [[8]](#ref-008).
- **Tự động kết nối lại và đồng bộ bù (`sync`):** Khi thiết bị di động đổi mạng Wi-Fi sang 4G hoặc tắt màn hình tạm thời, kết nối Socket.IO có thể bị gián đoạn và bỏ lỡ sự kiện trong khoảng mất mạng [[9]](#ref-009). Thay vì phụ thuộc hoàn toàn vào bộ nhớ đệm tạm thời của lớp truyền tải, hệ thống lưu khóa `id` tăng dần của sự kiện outbox cuối cùng đã nhận (`lastEventId`) tại client. Ngay khi kết nối lại, client gửi yêu cầu có xác nhận (`emitWithAck("sync", { afterId })`) để máy chủ đọc bù tối đa 500 sự kiện có `id > afterId` thuộc phạm vi người dùng được phép xem trực tiếp từ bảng `outbox_events`.

### 2.2. PWA, Service Worker, IndexedDB và Background Sync

Progressive Web App (PWA) cho phép truy cập ứng dụng từ trình duyệt qua mã QR và cài lên màn hình chính khi cần, giảm yêu cầu cài ứng dụng riêng cho nhiều nhóm người dùng.

- **Service Worker API:** Là một tập lệnh chạy nền độc lập với luồng giao diện chính, đóng vai trò proxy mạng có thể lập trình giữa trang web và máy chủ [[10]](#ref-010). Trong DAU Smart Campus, Service Worker áp dụng chiến lược *cache-first* cho tài nguyên tĩnh (`_next/static`) và *network-first* có dự phòng cache cho điều hướng trang, giúp người dùng vẫn mở được giao diện và trang hàng đợi `/offline` ngay cả khi thiết bị mất mạng hoàn toàn.
- **IndexedDB API:** Là cơ sở dữ liệu hướng đối tượng bất đồng bộ tích hợp sẵn trong trình duyệt, có dung lượng lớn hơn nhiều so với `localStorage` và truy cập được từ cả trang web lẫn Service Worker [[11]](#ref-011). Mọi báo cáo sự cố tạo lúc mất mạng đều được lưu bền vững vào kho đối tượng (`queue`, `sent`, `meta`) kèm `Idempotency-Key`, bảo toàn ngay cả khi người dùng tải lại hoặc đóng trình duyệt.
- **Background Synchronization API:** Cho phép trang web đăng ký một thẻ đồng bộ (`report-queue`) với Service Worker để trình duyệt tự động kích hoạt quá trình đẩy các báo cáo tồn đọng trong IndexedDB lên máy chủ ngay khi phát hiện kết nối mạng khôi phục [[12]](#ref-012). Kết hợp với cơ chế đẩy lại khi người dùng mở lại trang (cho các trình duyệt như Safari iOS chưa hỗ trợ đầy đủ Background Sync), chuỗi *IndexedDB + Service Worker + Idempotency-Key* hình thành bảo đảm đầu-cuối cho câu hỏi nghiên cứu RQ1.

## 3. Điều phối đa tiêu chí, quản lý hạn xử lý và phân loại tự động có dự phòng

### 3.1. Điều phối chấm điểm có trọng số đa tiêu chí

Trong bài toán phân công sự cố cơ sở vật chất cho đội kỹ thuật viên đa kỹ năng (AV, điện, điện lạnh, CNTT, nước, cơ sở vật chất, an toàn), các chiến lược đơn giản thường dẫn tới hai thái cực bất lợi như đối chiếu trong Bảng 2.1.

| Chiến lược phân công | Nguyên lý | Ưu điểm | Hạn chế chính |
| --- | --- | --- | --- |
| **Xoay vòng (Round-robin)** | Giao lần lượt từng người trong ca theo thứ tự vòng tròn. | Cài đặt đơn giản, số lượng việc được chia đều về mặt hình thức. | Không xét chuyên môn và vị trí tầng; giao trái nghề làm thời gian xử lý kéo dài gấp nhiều lần. |
| **Người rảnh nhất (Least-loaded)** | Giao cho kỹ thuật viên có số việc đang mở ít nhất. | Giảm thời gian chờ khởi đầu khi toàn đội có tay nghề đồng đều. | Bỏ qua độ phù hợp chuyên môn và quãng đường di chuyển giữa các tầng. |
| **Xoay vòng theo tổ (Skill-group RR)** | Lọc kỹ thuật viên thuộc tổ đúng danh mục rồi xoay vòng. | Bảo đảm đúng chuyên môn ở đa số tình huống. | Không phản ứng khi một người trong tổ đang quá tải, ở tầng xa, hoặc khi tổ phụ trách danh mục hiếm bị trống người. |
| **Chấm điểm đa tiêu chí có trọng số (Đề xuất)** | Tính tổng có trọng số từ 4 yếu tố chuẩn hóa về `[0, 1]`: chuyên môn, dư địa tải, khoảng cách tầng và tốc độ lịch sử. | Cân bằng trực tiếp giữa độ khớp chuyên môn, độ ngắn hàng đợi, thời gian di chuyển và năng lực xử lý; điểm số minh bạch để quản lý kiểm duyệt. | Việc có xu hướng dồn về kỹ thuật viên đúng nghề nên hệ số biến thiên (CV) tổng phút làm việc giữa các tổ có thể cao hơn xoay vòng thuần túy. |

*Bảng 2.1: So sánh các chiến lược phân công sự cố với phương pháp chấm điểm*

Công thức tổng quát của bài toán điều phối đa tiêu chí sử dụng mô hình tổng tuyến tính có trọng số (*Weighted Sum Model*):

$$S(k, e) = \sum_{i=1}^{4} w_i \cdot f_i(k, e), \quad \text{với } w_i \ge 0,\ \sum_{i=1}^{4} w_i = 1,\ f_i(k, e) thuộc [0, 1]$$

trong đó $k$ là ứng viên kỹ thuật viên đang trong ca trực, $e$ là sự cố cần điều phối, và bốn hàm thành phần $f_1, f_2, f_3, f_4$ lần lượt phản ánh mức độ chuyên môn ($w_1 = 0,35$), dư địa tải $1 - \text{Tải}$ ($w_2 = 0,25$), độ gần theo số tầng chênh lệch ($w_3 = 0,20$) và chỉ số tốc độ xử lý lịch sử ($w_4 = 0,20$). Chi tiết định nghĩa từng thành phần và đánh giá định lượng được trình bày tại Chương IV và Chương V.

### 3.2. Thời hạn xử lý sự cố, tạm dừng đồng hồ và chuyển cấp

Khái niệm **Thời hạn xử lý sự cố** trong quản trị vận hành quy định thời hạn tối đa để khắc phục sự cố ứng với từng mức độ nghiêm trọng (trong hệ thống mặc định: Khẩn cấp `EMERGENCY` 30 phút, Cao `HIGH` 4 giờ, Trung bình `MEDIUM` 24 giờ, Thấp `LOW` 72 giờ). Để hạn xử lý phản ánh đúng năng lực xử lý thực tế mà không phạt oan đội ngũ kỹ thuật, mô hình hạn xử lý trong đề tài tích hợp ba cơ chế quan trọng:
1. **Tạm dừng đồng hồ (*Tạm dừng hạn xử lý*):** Khi sự cố chuyển sang trạng thái chờ vật tư/linh kiện (`ON_HOLD`) hoặc đang chờ người báo nghiệm thu (`AWAITING_CONFIRMATION`), đồng hồ hạn xử lý ngừng chạy; khi tiếp tục xử lý, hạn mới được cộng bù đúng khoảng thời gian đã tạm dừng.
2. **Chế độ giờ làm việc (*Business Hours*):** Với các sự cố không khẩn cấp, hệ thống cho phép cấu hình chỉ tính thời gian trong khung giờ vận hành (07:00–21:00 theo giờ Việt Nam, loại trừ Chủ nhật và ngày lễ), riêng mức `EMERGENCY` luôn tính 24/7 để bảo đảm an toàn.
3. **Chuyển cấp theo bậc (*Escalation*):** Tự động cảnh báo ở mốc 75 % thời hạn, đánh dấu `OVERDUE` và chuyển cấp bậc 1 (Trưởng tổ) khi quá hạn, chuyển cấp bậc 2 (Phòng Quản trị) sau 2 giờ quá hạn, đồng thời cho phép quản lý chủ động chuyển cấp sớm khi cần.

### 3.3. Phân loại văn bản bằng LLM kết hợp luật dự phòng

Mô tả sự cố bằng tiếng Việt có thể mơ hồ: cùng nhắc tới máy chiếu nhưng dấu hiệu khói, mùi khét đòi hỏi ưu tiên khác với hình ảnh bị mờ. Mô hình ngôn ngữ lớn (LLM) hỗ trợ nhận diện ngữ cảnh, còn kết quả vẫn cần kiểm tra cấu trúc và cho phép con người duyệt.

Dịch vụ LLM có thể chậm, lỗi hoặc trả sai cấu trúc. Vì vậy, phân loại cần chạy bất đồng bộ và có luật dự phòng để luồng tiếp nhận sự cố không phụ thuộc vào dịch vụ bên ngoài:
- Tại thời điểm tạo sự cố (`POST /incidents`), hệ thống phân loại ngay lập tức bằng **bộ luật từ khóa xác định** (tốn chưa tới 1 ms, đồng thời tự động nâng mức ưu tiên nếu phát hiện ngữ cảnh *"đang học / lớp đang / đang diễn ra"*) để không chặn luồng tiếp nhận.
- Ngay sau đó, một tác vụ nền gọi Gemini API với ngưỡng thời gian chờ chặt chẽ (`AI_TIMEOUT_MS`, mặc định 3 giây) và xác thực kết quả bằng lược đồ Zod. Nếu LLM trả lời hợp lệ và quản lý chưa duyệt thủ công, hệ thống cập nhật đề xuất mới kèm sự kiện `incident.classified`; nếu quá thời gian, gặp lỗi mạng hoặc sai lược đồ, hệ thống giữ nguyên kết quả luật dự phòng (`ai_source = RULE_FALLBACK`) và ghi rõ lý do vào nhật ký kiểm toán. Tuân thủ ràng buộc `C-07`, mọi kết quả AI chỉ dừng ở mức **đề xuất** và luôn cho phép quản lý chấp nhận hoặc hiệu chỉnh.

## 4. Lựa chọn ngăn xếp công nghệ và công cụ phát triển

Việc lựa chọn công nghệ của DAU Smart Campus được quyết định dựa trên tính phù hợp trực tiếp với bài toán thời gian thực, độ tin cậy giao dịch, khả năng vận hành ngoại tuyến và ràng buộc một người thực hiện trong thời hạn ngắn (`C-01`, `C-02`).

### 4.1. Tầng giao diện người dùng (Frontend)

Ứng dụng web (`apps/web`) được xây dựng trên **Next.js 16** (App Router với `cacheComponents` và `partialPrefetching`) kết hợp **React 19** và React Compiler [[13]](#ref-013), cho phép gộp chung cả giao diện di động PWA cho sinh viên/giảng viên/kỹ thuật viên lẫn cổng quản trị desktop cho Phòng Quản trị trong một mã nguồn duy nhất. Trạng thái ứng dụng dùng chung giữa chế độ dữ liệu giả lập (demo) và chế độ API thật được quản lý tập trung bằng **Zustand 5**, kết hợp **TanStack Query 5** cho các truy vấn bảng quản trị và **React Hook Form + Zod 4** cho kiểm tra biểu mẫu nhất quán với backend. Tầng giao diện sử dụng **Tailwind CSS 4** theo hệ thống Design Tokens cố định, thư viện biểu tượng `lucide-react`, thư viện quét mã QR `html5-qrcode`, sinh mã QR `uqr` và lưu trữ ngoại tuyến qua `idb` kết hợp Service Worker viết tay (`public/sw.js`).

### 4.2. Tầng dịch vụ backend và dữ liệu

Dịch vụ backend (`apps/api`) sử dụng **NestJS 12** (ESM, hỗ trợ Standard Schema validation trực tiếp với Zod 4) [[14]](#ref-014) nhờ kiến trúc mô-đun rõ ràng, cơ chế tiêm phụ thuộc (*Dependency Injection*) thuận tiện cho kiểm thử và tích hợp sẵn WebSocket Gateway với **Socket.IO 4**. Tầng truy cập dữ liệu sử dụng **Drizzle ORM** kết nối tới **PostgreSQL 16** [[15]](#ref-015): khác với các ORM sinh lớp trừu tượng nặng hoặc phụ thuộc nhị phân khó kiểm soát SQL, Drizzle giữ cú pháp gần SQL thuần, cho phép khai báo trực tiếp giao dịch phức tạp, `SELECT ... FOR UPDATE SKIP LOCKED`, khóa hàng theo phòng và quản lý tiến hóa lược đồ bằng các tệp migration SQL tường minh sinh bởi `drizzle-kit`. Hạ tầng hàng đợi tác vụ trễ và giới hạn tần suất sử dụng **Redis 7** kết hợp **BullMQ 6** và `ioredis`.

### 4.3. Công cụ kiểm thử, mô hình hóa và tích hợp liên tục

Dự án dùng Vitest cho kiểm thử đơn vị và tích hợp, Playwright cho E2E trình duyệt và GitHub Actions cho kiểm tra tự động. Vai trò, phiên bản và lý do chọn từng công cụ được tổng hợp trong Bảng 2.2.

| Tầng / Nhóm | Công nghệ & phiên bản thực tế | Vai trò trong hệ thống | Lý do lựa chọn chính |
| --- | --- | --- | --- |
| **Web Framework** | Next.js `16.5.0`, React `19.3.1`, TypeScript `5` | Ứng dụng PWA cho SV/GV/KTV và cổng Web Admin (45 route) | Một mã nguồn chung cho di động và desktop; App Router tối ưu tải trang; React Compiler giảm chi phí tối ưu hóa thủ công [[13]](#ref-013). |
| **Trạng thái & Form** | Zustand `5.1.0`, TanStack Query `5.108.4`, React Hook Form `7.92.0`, Zod `4.6.7` | Bộ nhớ đệm trạng thái thống nhất hai chế độ; xác thực biểu mẫu | Tách bạch UI khỏi nguồn dữ liệu (demo/API); dùng chung lược đồ Zod giữa Web và API. |
| **Giao diện & QR** | Tailwind CSS `4.3.3`, `lucide-react`, `recharts`, `html5-qrcode`, `uqr` | Hệ thống token giao diện, biểu đồ thống kê, quét & sinh QR in nhãn | Dễ khóa hệ thống màu ngữ nghĩa; `html5-qrcode` hỗ trợ cả camera trực tiếp lẫn tải ảnh QR. |
| **Offline PWA** | `idb` `8.0.4`, Service Worker viết tay (`public/sw.js`) | Hàng đợi ngoại tuyến IndexedDB, lưu đệm tài nguyên, Background Sync | Kiểm soát chính xác quy trình gửi lại kèm `Idempotency-Key` và tương tác `postMessage` với giao diện [[10]](#ref-010), [[11]](#ref-011). |
| **Backend API** | NestJS `12.6.3` (ESM), `@nestjs/jwt`, `bcryptjs`, Zod `4.6.7` | REST API, bảo mật RBAC/ABAC, mô-đun nghiệp vụ và WebSocket Gateway | Kiến trúc phân mô-đun rõ ràng; Standard Schema tích hợp trực tiếp Zod 4 [[14]](#ref-014). |
| **CSDL & ORM** | PostgreSQL `16`, Drizzle ORM `0.45.4`, `drizzle-kit` `0.31.11`, `pg` | Lưu trữ 26 bảng (17 bảng phân hệ sự cố, kể cả `push_subscriptions`, và 9 bảng phân hệ mở rộng), giao dịch ACID, `FOR UPDATE SKIP LOCKED`, JSONB | Kiểm soát SQL sát thực tế, không phụ thuộc engine nhị phân ngoài; migration SQL minh bạch [[5]](#ref-005), [[15]](#ref-015). |
| **Realtime & Queue** | Socket.IO `4.8.4`, Redis `7`, BullMQ `6.7.12`, `ioredis` `6.1.1` | Đẩy sự kiện theo phòng, bù sự kiện `sync`, delayed job hạn xử lý, rate-limit | Độ trễ thấp, hỗ trợ phòng/ack tin cậy; BullMQ cung cấp delayed job bền vững trên Redis [[7]](#ref-007), [[8]](#ref-008). |
| **AI phân loại & trợ lý** | Gemini API (gọi qua HTTP, timeout 3 s cho phân loại, 4 s cho trợ lý) + luật dự phòng nội bộ | Đề xuất danh mục, mức ưu tiên, ghi chú điều phối và gợi ý KTV; trả lời tra cứu khuôn viên kèm ngữ cảnh từ CSDL | Phản hồi có cấu trúc JSON, chi phí thấp, tách khỏi luồng ghi chính và rơi về luật an toàn khi lỗi. |
| **Thông báo đẩy** | `web-push` `4.0.0` (VAPID, RFC 8291/8292) | Gửi thông báo hệ điều hành khi PWA đã đóng (D34) | Chuẩn Web Push mở, không cần dịch vụ trả phí; tự tắt an toàn khi thiếu khóa VAPID. |
| **Kiểm thử & CI/CD** | Vitest `5.1.2`, Supertest `7.3.2`, Playwright `1.65.2`, GitHub Actions | 132 test API, 5 kịch bản E2E, kiểm tra responsive, benchmark RQ1–RQ3; workflow `deploy-api.yml` đóng gói ảnh Docker và triển khai lên VPS | Xác minh trực tiếp trên PostgreSQL/Redis thật và trình duyệt Chromium thật. |
| **Triển khai** | Docker (`Dockerfile.api`, `docker-compose.prod.yml`), Nginx, Vercel | API + PostgreSQL + Redis chạy bằng Docker Compose trên VPS (cổng nội bộ 4100); thiết kế đặt sau Nginx (HTTPS, WebSocket) và ứng dụng web chạy trên Vercel | Tách giao diện tĩnh/edge khỏi máy chủ API có trạng thái; triển khai lại tự động khi đẩy mã lên nhánh chính. |

*Bảng 2.2: Tổng hợp ngăn xếp công nghệ, phiên bản thực tế và lý do lựa chọn*

---

<div style="page-break-before: always;"></div>

# CHƯƠNG III: KHẢO SÁT VÀ PHÂN TÍCH HỆ THỐNG

Chương này mô tả môi trường áp dụng và mô hình hóa quy trình xử lý sự cố cơ sở vật chất làm cơ sở phân tích yêu cầu hệ thống (quy tắc nghiệp vụ, yêu cầu chức năng, yêu cầu phi chức năng và ràng buộc), xác định tác nhân và mô hình hóa ca sử dụng, phân tích chức năng theo sơ đồ phân rã (BFD) và mô hình IPO, xây dựng ma trận phân quyền và ma trận CRUD, sau cùng mô hình hóa quy trình nghiệp vụ bằng sơ đồ hoạt động và sơ đồ trạng thái. Mã yêu cầu được trình bày tại mục 2 của chương này; mức độ hiện thực và kết quả kiểm thử được đối chiếu ở Chương V.

## 1. Khảo sát hiện trạng

### 1.1. Giới thiệu môi trường áp dụng hệ thống

Hệ thống được xây dựng cho tòa nhà chính của Trường Đại học Kiến trúc Đà Nẵng (DAU). Mặt bằng tòa nhà được số hóa từ bản vẽ thật thành **135 phòng và khu chức năng** trải trên **8 tầng** và bốn khối kiến trúc: Khối nhà số 1 (56 phòng), Khối nhà số 2 (54 phòng), Khối nhà số 3 (17 phòng) và Khối nhà nối (8 phòng). Danh sách phòng được dùng thống nhất ở giao diện mặt bằng và cơ sở dữ liệu, có kiểm thử tự động đối chiếu từng mã phòng. Phân bố phòng theo tầng và loại công năng được thống kê trong Bảng 3.1.

| Tầng | Số phòng | Thành phần chính |
| :-: | :-: | --- |
| 1 | 23 | 11 phòng chức năng (phòng ban, y tế, thiết bị), 1 hội trường (P.101), 3 phòng thí nghiệm, 3 xưởng thực hành, 3 phòng khách, 2 nhà vệ sinh |
| 2 | 16 | 8 phòng học lý thuyết, 1 phòng họp, 1 studio thiết kế, 1 văn phòng khoa – bộ môn, 3 phòng chức năng, 2 nhà vệ sinh |
| 3 | 22 | 17 phòng học lý thuyết, 2 văn phòng khoa – bộ môn, 1 phòng chức năng, 2 nhà vệ sinh |
| 4 | 17 | 12 phòng học lý thuyết, 2 văn phòng khoa – bộ môn, 1 phòng chức năng, 2 nhà vệ sinh |
| 5 | 19 | 12 phòng học lý thuyết, 5 văn phòng khoa – bộ môn, 2 nhà vệ sinh |
| 6 | 17 | 14 phòng học lý thuyết, 1 văn phòng khoa – bộ môn, 2 nhà vệ sinh |
| 7 | 13 | 11 phòng học lý thuyết, 2 nhà vệ sinh |
| 8 | 8 | 4 phòng thực hành, 1 phòng máy tính, 1 thư viện, 1 phòng học lý thuyết, 1 nhà vệ sinh |
| **Tổng** | **135** | 75 phòng học lý thuyết, 16 phòng chức năng, 15 nhà vệ sinh, 11 văn phòng khoa – bộ môn, 4 phòng thực hành, 3 phòng thí nghiệm, 3 xưởng, 3 phòng khách, 1 hội trường, 1 phòng họp, 1 studio, 1 phòng máy tính, 1 thư viện |

*Bảng 3.1: Thống kê 135 phòng và khu chức năng của tòa nhà chính theo tầng*

Đối tượng cần quản lý là trang thiết bị và hạ tầng kỹ thuật gắn với từng phòng: máy chiếu, âm thanh, điện chiếu sáng, điều hòa, cấp thoát nước, mạng và máy tính, thiết bị an toàn – phòng cháy chữa cháy, nội thất và vệ sinh. Hệ thống gom các sự cố này thành bảy danh mục, mỗi danh mục gắn với một tổ phụ trách và một mức ưu tiên mặc định (Bảng 3.2). Đây là cấu hình khởi tạo trong dữ liệu mẫu và có thể điều chỉnh trên màn hình cấu hình của quản lý.

| Mã danh mục | Tên danh mục | Tổ phụ trách | Ưu tiên mặc định | Từ khóa luật dự phòng (trích) |
| --- | --- | --- | :-: | --- |
| `ELECTRIC` | Điện | Tổ điện | `HIGH` | chập, cháy, tia lửa, mất điện, ổ cắm |
| `WATER` | Nước | Tổ điện nước | `MEDIUM` | rò, tràn, tắc, vòi, ống |
| `AV` | Âm thanh – hình ảnh | KTV AV | `MEDIUM` | máy chiếu, loa, micro, màn hình |
| `HVAC` | Điện lạnh | Tổ điện lạnh | `MEDIUM` | điều hoà, quạt, nóng, kêu to |
| `IT` | Mạng & CNTT | Tổ CNTT | `MEDIUM` | wifi, mạng, máy tính, máy in |
| `SAFETY` | An toàn | Đội PCCC | `EMERGENCY` | khói, cháy, mùi khét, sập, điện giật |
| `FACILITY` | Nội thất & vệ sinh | Tổ hậu cần | `LOW` | bàn, ghế, cửa, rác, bẩn |

*Bảng 3.2: Bảy danh mục sự cố, tổ phụ trách và ưu tiên mặc định*

Người dùng của hệ thống gồm sinh viên và giảng viên (người phát hiện, báo sự cố), kỹ thuật viên thuộc các tổ chuyên môn (người xử lý tại hiện trường) và cán bộ Phòng Quản trị giữ vai trò tiếp nhận, điều phối, giám sát. Đặc thù môi trường là người dùng di chuyển liên tục giữa các tầng, nhiều phòng học có sóng Wi-Fi/di động yếu, và nhiều người có thể cùng phát hiện một hỏng hóc trong lớp học đông người.

Theo trải nghiệm trực tiếp của sinh viên thực hiện đồ án, ứng dụng hiện được nhà trường sử dụng không gửi thông báo đến sinh viên khi giảng viên cập nhật trạng thái nghỉ học trong ngày. Giảng viên phải thông báo thêm qua nhóm Zalo riêng hoặc Google Classroom; có trường hợp sinh viên chỉ biết buổi học nghỉ sau khi đã đến trường. Quan sát này minh họa sự phân tán kênh thông tin học vụ, nhưng thông báo thay đổi lịch học nằm ngoài phạm vi chức năng của hệ thống quản lý sự cố cơ sở vật chất trong đồ án.

`[CẦN XÁC NHẬN THÔNG TIN: Quy mô người dùng thực tế (số sinh viên, giảng viên, kỹ thuật viên) và cơ cấu tổ kỹ thuật hiện hành của Phòng Quản trị DAU để bổ sung vào mục này]`

### 1.2. Quy trình nghiệp vụ hiện tại và những vấn đề tồn tại

Để phân tích yêu cầu, Bảng 3.3 mô hình hóa một quy trình tiếp nhận và xử lý sự cố cơ sở vật chất theo phương thức thủ công làm kịch bản tham chiếu. Các bước cụ thể tại Phòng Quản trị DAU cần được xác minh bằng khảo sát thực tế.

| Bước | Tác nhân | Hoạt động | Phương tiện hiện dùng |
| :-: | --- | --- | --- |
| 1 | Sinh viên / giảng viên | Phát hiện hỏng hóc, báo cho bảo vệ, giáo vụ khoa hoặc nhắn vào nhóm trò chuyện nội bộ | Lời nói, điện thoại, nhóm chat |
| 2 | Cán bộ Phòng Quản trị | Ghi nhận thông tin (phòng, thiết bị, mức độ) do người báo tự mô tả | Ghi chép tay, tin nhắn |
| 3 | Cán bộ Phòng Quản trị | Chọn kỹ thuật viên theo kinh nghiệm và gọi điện / nhắn tin giao việc | Điện thoại, tin nhắn |
| 4 | Kỹ thuật viên | Di chuyển tới phòng, khắc phục, báo lại bằng lời hoặc tin nhắn | Trao đổi trực tiếp |
| 5 | Người báo / cán bộ quản lý | Nghiệm thu miệng; không có lịch sử số hóa gắn với phòng hoặc thiết bị | Không có |

*Bảng 3.3: Kịch bản tham chiếu về quy trình tiếp nhận và xử lý sự cố theo phương thức thủ công*

Phân tích quy trình trên cho thấy năm nhóm vấn đề đã nêu ở Chương I đều xuất phát từ những nguyên nhân cụ thể và dẫn tới các yêu cầu tương ứng cho hệ thống mới, như tổng hợp trong Bảng 3.4.

| Vấn đề | Nguyên nhân gốc | Hệ quả vận hành | Yêu cầu đặt ra |
| --- | --- | --- | --- |
| Thông tin đầu vào thiếu chuẩn hóa, trùng lặp | Người báo tự mô tả vị trí; nhiều người báo cùng một hỏng hóc qua nhiều kênh | Mất thời gian xác minh, giao trùng việc | Báo qua QR tự điền phòng/thiết bị; gộp báo cáo trùng (`FR-ROOM-01`, `FR-REP-01`, `FR-REP-07`) |
| Mất hoặc nhân đôi báo cáo khi mạng chập chờn | Gửi trực tiếp, không có hàng đợi và khóa chống trùng | Báo cáo thất lạc hoặc bị tạo nhiều lần | Hàng đợi ngoại tuyến, `Idempotency-Key`, outbox (`FR-REP-02`, `FR-REP-03`, `NFR-01`..`NFR-03`) |
| Điều phối cảm tính, không giám sát thời hạn | Không có dữ liệu tải việc, chuyên môn, vị trí KTV; không có bộ đếm hạn xử lý | Giao sai người, sự cố kéo dài không ai nhắc | Điều phối chấm điểm, hạn xử lý tự động và chuyển cấp (`FR-DIS-01`..`03`, `FR-SLA-01`..`08`) |
| Thiếu minh bạch tiến độ và chứng cứ hiện trường | Không có vòng đời trạng thái và nhật ký | Người báo không biết tiến độ; khó kiểm tra KTV có mặt | Vòng đời 8 trạng thái, QR xác nhận có mặt, báo kết quả, nhật ký kiểm toán (`FR-LIFE-*`, `FR-ADM-03`) |
| Chưa có kênh cảnh báo khẩn có kiểm soát | Thông báo qua nhiều kênh rời rạc, không thu phản hồi | Chậm, không biết ai đã an toàn | Cảnh báo khẩn có xác nhận, theo dõi an toàn realtime (`FR-ALERT-01`..`06`, `NFR-06`) |

*Bảng 3.4: Nguyên nhân, hệ quả của các vấn đề tồn tại và yêu cầu đặt ra*

`[CẦN XÁC NHẬN THÔNG TIN: Phương pháp và thời điểm khảo sát thực tế tại Phòng Quản trị DAU (phỏng vấn, quan sát, bảng hỏi) nếu có, để bổ sung minh chứng cho Bảng 3.3]`

### 1.3. Đề xuất giải pháp và phạm vi hệ thống

Từ kết quả phân tích, đề tài đề xuất xây dựng một nền tảng web tiến bộ (PWA) dùng chung cho mọi vai trò, kết nối tới một dịch vụ backend hướng sự kiện. Bảng 3.5 ánh xạ từng nhóm vấn đề sang giải pháp và thành phần tương ứng của hệ thống.

| Nhóm vấn đề | Giải pháp đề xuất | Thành phần hiện thực |
| --- | --- | --- |
| Đầu vào thiếu chuẩn hóa | Nhãn QR cho 135 phòng và thiết bị; sơ đồ 8 tầng; gộp báo cáo trùng trong 120 phút dưới khóa dòng phòng | `/scan`, `/rooms/[slug]`, `/map`, `domain/dedupe.ts` |
| Mất / trùng dữ liệu | Hàng đợi IndexedDB + Service Worker; `Idempotency-Key`; *Transactional Outbox*; bù sự kiện `sync` | `lib/offline-queue.ts`, `public/sw.js`, `OutboxRelay`, `EventsGateway` |
| Điều phối cảm tính | Chấm điểm 4 tiêu chí có trọng số, quản lý quyết định cuối; AI đề xuất phân loại có luật dự phòng | `domain/dispatch.ts`, `/admin/dispatch`, mô-đun `ai` |
| Không giám sát thời hạn | Bộ giám sát hạn xử lý hai lớp (BullMQ + vòng quét), tạm dừng khi chờ vật tư, chuyển cấp tự động/thủ công | `domain/sla.ts`, mô-đun `sla`, `/admin/sla` |
| Thiếu minh bạch | Vòng đời 8 trạng thái, QR xác nhận có mặt, báo kết quả, chat theo sự cố, nhật ký kiểm toán | `domain/lifecycle.ts`, `/tech/[id]`, `/incidents/[id]`, `/admin/audit` |
| Cảnh báo khẩn | Thông báo theo đối tượng; cảnh báo khẩn bắt buộc xác nhận; thống kê SEEN/SAFE/HELP | mô-đun `alerts`, `/admin/alerts`, `/emergency` |

*Bảng 3.5: Ánh xạ vấn đề – giải pháp – thành phần của hệ thống đề xuất*

Phạm vi chức năng trong đồ án, các chức năng chưa hiện thực và các màn hình chỉ trình diễn đã được phân định tại Bảng 1.2 (Chương I). Ranh giới hệ thống và các luồng thông tin với bên ngoài được làm rõ bằng sơ đồ ngữ cảnh dưới đây.

Sơ đồ ngữ cảnh mức 0 xem toàn bộ hệ thống DAU Smart Campus là một tiến trình trung tâm duy nhất, làm rõ ranh giới hệ thống và các luồng thông tin hai chiều với bốn nhóm người dùng (gộp Sinh viên/Giảng viên cùng luồng báo sự cố), hai tác nhân tự động (`Dịch vụ AI`, `Bộ giám sát hạn xử lý`) và hạ tầng nhãn QR vật lý như minh họa trong Ảnh 3.1.

![Ảnh 3.1: Sơ đồ ngữ cảnh mức 0 của hệ thống DAU Smart Campus](diagrams/svg/dia-01-context.svg)

*Ảnh 3.1: Sơ đồ ngữ cảnh mức 0 của hệ thống DAU Smart Campus*

## 2. Phân tích yêu cầu hệ thống

### 2.1. Quy tắc nghiệp vụ (Business Rules)

Để bảo đảm tính nhất quán giữa đặc tả, giao diện, tầng dịch vụ và ràng buộc cơ sở dữ liệu, hệ thống chuẩn hóa 12 quy tắc nghiệp vụ cốt lõi trình bày trong Bảng 3.6.

| Mã quy tắc | Phát biểu quy tắc nghiệp vụ | Điểm thực thi trong hệ thống |
| --- | --- | --- |
| `BR-01` | **Kiểm tra trạng thái tài khoản tức thời:** Mọi yêu cầu REST và bắt tay Socket.IO đều đọc lại `users.active` và `role` theo khóa chính; khóa tài khoản có hiệu lực ngay lập tức (ngắt socket và buộc đăng xuất), không chờ JWT hết hạn. | `AuthGuard`, `EventsGateway`, `OutboxRelay` |
| `BR-02` | **Không tự khóa và không khóa KTV còn việc mở:** Quản trị viên không được tự khóa tài khoản của chính mình (`409 SELF_LOCK`) và không được khóa KTV đang có sự cố mở (`409 OPEN_TASKS`). | `AdminModule` (`PATCH /users/:id`) |
| `BR-03` | **Bảo mật tồn tại tài nguyên:** Người dùng không phải quản lý, người báo đầu, người theo dõi hoặc KTV được giao sự cố khi truy vấn chi tiết sự cố nhận mã `404 Not Found` (không trả 403). | `IncidentsService#getVisible` |
| `BR-04` | **Nguyên tử hóa ghi dữ liệu – sự kiện – kiểm toán:** Mọi thao tác làm thay đổi dữ liệu nghiệp vụ phải ghi đồng thời bảng nghiệp vụ, `outbox_events` và `audit_logs` trong cùng một giao dịch PostgreSQL; tuyệt đối không phát Socket.IO trực tiếp từ service. | Mọi service ghi + `emit(tx, ...)` |
| `BR-05` | **Lũy đẳng tạo tài nguyên:** Mọi `POST` tạo sự cố, cảnh báo, thiết bị và tài nguyên của phân hệ mở rộng (lịch đặt, sự kiện, tin đồ thất lạc, công việc bảo trì) bắt buộc mang `Idempotency-Key` (8–64 ký tự); gửi lại cùng khóa không tạo bản ghi mới. | Bảng `idempotency_keys` |
| `BR-06` | **Gộp báo cáo trùng trong cửa sổ 120 phút:** Hai báo cáo cùng phòng, còn mở (`NEW`..`ON_HOLD`, `OVERDUE`), cùng thiết bị (nếu cả hai có mã) hoặc cùng danh mục theo luật trong 120 phút được gộp vào sự cố đầu tiên dưới khóa dòng phòng; người báo sau thành `follower` (xem/chat được nhưng không được xác nhận `RESOLVED` hay chấm sao). | `domain/dedupe.ts`, `IncidentsService#create` |
| `BR-07` | **AI chỉ đề xuất, người có quyền quyết định:** Kết quả phân loại AI không được ghi đè phân loại mà quản lý đã duyệt (`classification_reviewed_at IS NOT NULL`); khi LLM lỗi/quá 3 giây phải tự rơi về luật dự phòng. | `src/ai/classify.ts`, `IncidentsService` |
| `BR-08` | **Xác nhận hiện trường bằng QR:** KTV chuyển sự cố sang `IN_PROGRESS` bắt buộc gửi mã QR hợp lệ của đúng phòng hoặc thiết bị thuộc phòng đó (`422 PRESENCE_REQUIRED / QR_INVALID / WRONG_ROOM`). Quản lý tiếp tục hộ được miễn bước này. | `domain/presence.ts`, `PATCH /status` |
| `BR-09` | **Báo cáo kết quả bắt buộc:** KTV báo đã khắc phục cần ghi chú ≥ 5 ký tự và ≥ 1 ảnh; tạm hoãn hoặc trả việc cần lý do ≥ 5 ký tự (`422 REPORT_INCOMPLETE`). | `domain/work.ts`, bảng `work_reports` |
| `BR-10` | **Bảo toàn lịch sử phòng và mã thiết bị:** 135 phòng cố định theo sơ đồ thật không bị xóa; mã thiết bị dạng `TB-<SLUG>-NN` sinh dưới khóa dòng phòng và giữ nguyên khi chuyển phòng để nhãn QR đã dán không mất hiệu lực. | `rooms.data.ts`, `EquipmentService` |
| `BR-11` | **Bậc chuyển cấp hạn xử lý đơn điệu và chế độ 24/7 khẩn cấp:** Chuyển cấp thủ công tăng tối đa tới bậc 2; Bộ giám sát hạn xử lý không hạ bậc đã chuyển; sự cố `EMERGENCY` luôn tính hạn xử lý 24/7 kể cả khi bật chế độ giờ làm việc. | `domain/sla.ts`, `SlaService` |
| `BR-12` | **Xác nhận bắt buộc cảnh báo khẩn và bảo toàn trạng thái an toàn:** Phát cảnh báo `EMERGENCY` bắt buộc `confirm: true`; phản hồi `SEEN` không được ghi đè `SAFE` hoặc `HELP` trong bảng `alert_acks`. | `AlertsModule` (`POST /alerts`, `/ack`) |

*Bảng 3.6: Danh sách 12 quy tắc nghiệp vụ cốt lõi của hệ thống*

### 2.2. Đặc tả yêu cầu chức năng (Functional Requirements)

Tổng cộng 63 yêu cầu chức năng của phân hệ lõi (chia thành 10 nhóm nghiệp vụ) và 6 yêu cầu của phân hệ mở rộng (`FR-OUT`) được mã hóa duy nhất theo chuẩn `FR-<NHÓM>-<SỐ>`, ưu tiên theo MoSCoW (**M**: bắt buộc bảo vệ, **S**: nên có, **C**: mở rộng) và truy vết sang mã ca sử dụng (`UC`).

#### 2.2.1. Nhóm Xác thực, Phòng/Thiết bị và Báo sự cố (`FR-AUTH`, `FR-ROOM`, `FR-REP`)

Các yêu cầu liên quan tới định danh người dùng, quản lý 135 phòng cố định/thiết bị gắn nhãn QR và luồng báo sự cố chịu lỗi mạng được tổng hợp trong Bảng 3.7.

| Mã YC | Tên và mô tả yêu cầu chức năng | Ưu tiên | Trạng thái | Truy vết UC |
| --- | --- | :-: | :-: | --- |
| `FR-AUTH-01` | Đăng nhập bằng email và mật khẩu, cấp JWT (mặc định 8 giờ); phản hồi 401 thời gian hằng số (`DUMMY_HASH`) không lộ sự tồn tại email. | M | Đã xong | `UC-01` |
| `FR-AUTH-02` | Mọi endpoint mặc định yêu cầu xác thực qua `AuthGuard` toàn cục; endpoint công khai đánh dấu `@Public`. | M | Đã xong | `UC-01` |
| `FR-AUTH-03` | Phân quyền theo vai trò (`@Roles`) và quan hệ sự cố; ẩn sự cố của người khác bằng mã 404. | M | Đã xong | Mọi UC |
| `FR-AUTH-04` | Web tự khôi phục phiên; hết hạn token hoặc bị ngắt socket do khóa tài khoản lập tức xóa phiên và quay về đăng nhập. | M | Đã xong | `UC-01` |
| `FR-AUTH-05` | Liệt kê danh sách tài khoản trong cổng Quản trị, tuyệt đối không trả `password_hash`. | S | Đã xong | `UC-10b` |
| `FR-AUTH-06` | Thêm tài khoản mới (trả mật khẩu tạm một lần, KTV kèm hồ sơ điều phối) và khóa/mở khóa có hiệu lực ngay ở yêu cầu/socket kế tiếp; ma trận quyền hiển thị chỉ đọc. | C | Đã xong | `UC-10b` |
| `FR-AUTH-07` | Đăng nhập tập trung SSO bằng tài khoản nhà trường. | C | Loại bỏ | — *(chủ dự án quyết định dùng email + mật khẩu JWT)* |
| `FR-ROOM-01` | Quét mã QR bằng camera trực tiếp hoặc chọn ảnh QR; hỗ trợ đường dẫn ngắn `/r/<slug>`, `/e/<mã>` và tra cứu thiết bị qua API. | M | Đã xong | `UC-02` |
| `FR-ROOM-02` | Trang phòng công khai hiển thị thông tin phòng, danh sách thiết bị và các sự cố đang mở cho đủ 135 phòng. | M | Đã xong | `UC-02` |
| `FR-ROOM-03` | Sơ đồ mặt bằng tòa nhà 8 tầng số hóa từ bản vẽ thật, tô màu phòng có sự cố theo `GET /rooms/status`, hiển thị đúng mã `WC <tầng>.<thứ tự>`. | S | Đã xong | `UC-02` |
| `FR-ROOM-04` | Danh sách 135 phòng cố định; quản lý thiết bị (thêm, đổi tên, chuyển phòng, đổi trạng thái) kèm số lần hỏng 90 ngày và gợi ý thay thế tính từ sự cố thật. | S | Đã xong | `UC-10a` |
| `FR-ROOM-05` | Tải mã QR PNG cho từng phòng/thiết bị và in nhãn QR hàng loạt theo khổ A4 (lưới 3 × 5 nhãn, lọc theo tầng và loại). | S | Đã xong | `UC-10a` |
| `FR-REP-01` | Báo sự cố từ trang phòng/thiết bị với mô tả bắt buộc, danh mục gợi ý và số lượng ảnh; tự động điền sẵn phòng/thiết bị từ QR. | M | Đã xong | `UC-03` |
| `FR-REP-02` | Mọi yêu cầu tạo sự cố bắt buộc kèm header `Idempotency-Key`; gửi lặp trả `200 + duplicate: true`; tái sử dụng khác phạm vi/người dùng trả 409. | M | Đã xong | `UC-03` |
| `FR-REP-03` | Khi mất mạng, báo cáo lưu vào hàng đợi IndexedDB và tự động gửi lại qua Background Sync hoặc khi mở lại ứng dụng mà không mất, không trùng. | M | Đã xong | `UC-03` |
| `FR-REP-04` | Màn hình Hàng đợi ngoại tuyến (`/offline`) theo dõi các báo cáo đang chờ gửi và đã gửi thành công. | S | Đã xong | `UC-03` |
| `FR-REP-05` | Cấp mã sự cố tăng dần dạng `SC-0128` bằng chuỗi `nextval(seq)` trong giao dịch tạo. | M | Đã xong | `UC-03` |
| `FR-REP-06` | Phòng không tồn tại hoặc thiết bị không thuộc phòng báo lỗi `422 Unprocessable Entity`. | M | Đã xong | `UC-03` |
| `FR-REP-07` | Gộp báo cáo trùng (cùng phòng, cùng thiết bị hoặc cùng danh mục trong 120 phút khi sự cố còn mở); tăng `duplicates`, thêm người báo vào `follower_ids`. | S | Đã xong | `UC-03` |
| `FR-REP-08` | Tải ảnh hiện trường thật khi báo sự cố và khi KTV báo kết quả (`POST /uploads`, tối đa 5 MB, kiểm tra chữ ký tệp PNG/JPEG/WebP); lưu đường dẫn ở cột `photo_urls`. | C | Đã xong | `UC-03`, `UC-06` |

*Bảng 3.7: Yêu cầu chức năng nhóm Xác thực, Phòng/Thiết bị và Báo sự cố*

#### 2.2.2. Nhóm Phân loại AI, Vòng đời sự cố, Điều phối và hạn xử lý (`FR-AI`, `FR-LIFE`, `FR-DIS`, `FR-SLA`)

Các yêu cầu nghiệp vụ cốt lõi xử lý tự động hóa phân loại, điều phối chấm điểm, vòng đời 8 trạng thái và giám sát cam kết mức dịch vụ được tổng hợp trong Bảng 3.8.

| Mã YC | Tên và mô tả yêu cầu chức năng | Ưu tiên | Trạng thái | Truy vết UC |
| --- | --- | :-: | :-: | --- |
| `FR-AI-01` | Đề xuất danh mục, mức ưu tiên, độ tin cậy, ghi chú điều phối và gợi ý KTV bất đồng bộ qua Gemini API (`incident.classified`). | M | Đã xong | `UC-08` |
| `FR-AI-02` | LLM lỗi, quá 3 giây (`AI_TIMEOUT_MS`) hoặc sai schema Zod → tự rơi về luật từ khóa (`RULE_FALLBACK`) và ghi lý do vào `audit_logs`. | M | Đã xong | `UC-08` |
| `FR-AI-03` | Phát hiện ngữ cảnh *"đang học / lớp đang / đang diễn ra"* tự nâng ưu tiên `MEDIUM`/`LOW` lên `HIGH`. | S | Đã xong | `UC-08` |
| `FR-AI-04` | Quản lý chấp nhận hoặc sửa tay phân loại AI (`MANUAL`); tự động tính lại hạn xử lý khi đổi ưu tiên, cảnh báo 409 nếu hạn mới ở quá khứ. | S | Đã xong | `UC-08` |
| `FR-AI-05` | Thống kê gợi ý tối ưu trên Dashboard (thiết bị hỏng lặp lại, khu vực nhiều sự cố) và phân tích ở màn cảnh báo khẩn (`GET /ai/insights`). | C | Đã xong | `UC-10b` |
| `FR-LIFE-01` | Vòng đời 8 trạng thái `NEW → ASSIGNED → ACCEPTED → IN_PROGRESS (↔ ON_HOLD) → AWAITING_CONFIRMATION → RESOLVED`, kèm `OVERDUE`. | M | Đã xong | `UC-06` |
| `FR-LIFE-02` | Chuyển trạng thái sai thứ tự trả `409 Conflict`; đúng thứ tự nhưng sai tác nhân trả `403 Forbidden`. | M | Đã xong | `UC-06` |
| `FR-LIFE-03` | Khóa lạc quan theo `version` kết hợp `SELECT ... FOR UPDATE`; xung đột cập nhật đồng thời trả 409 để giao diện tải lại. | M | Đã xong | `UC-06` |
| `FR-LIFE-04` | Mọi chuyển trạng thái ghi nguyên tử `incident_status_events`, tin nhắn hệ thống, `outbox_events` và `audit_logs` trong cùng transaction. | M | Đã xong | `UC-06` |
| `FR-LIFE-05` | Người báo đầu xác nhận hoàn thành (`→ RESOLVED`) hoặc trả lại tiếp tục xử lý (`→ IN_PROGRESS`). | M | Đã xong | `UC-04` |
| `FR-LIFE-06` | Người báo đầu chấm điểm hài lòng 1–5 sao khi sự cố đã `RESOLVED` (cho phép cập nhật lại). | S | Đã xong | `UC-04` |
| `FR-LIFE-07` | KTV bắt đầu/tiếp tục xử lý (`→ IN_PROGRESS`) bắt buộc quét QR đúng phòng/thiết bị (`presence.qr`); cho phép trả việc về `NEW` kèm lý do. | S | Đã xong | `UC-06` |
| `FR-LIFE-08` | KTV báo kết quả (`work_reports`) kèm ghi chú ≥ 5 ký tự, vật tư, phút làm, ảnh (đã khắc phục cần ≥ 1 ảnh); người báo và quản lý xem được. | S | Đã xong | `UC-06` |
| `FR-DIS-01` | Chấm điểm ứng viên KTV trong ca theo công thức 4 thành phần: $0,35\cdot\text{CM} + 0,25\cdot(1-\text{Tải}) + 0,20\cdot\text{KC} + 0,20\cdot\text{TĐ}$. | M | Đã xong | `UC-07` |
| `FR-DIS-02` | Quản lý phân công hoặc phân công lại từ `NEW`, `ASSIGNED`, `ACCEPTED`, `OVERDUE`; lưu điểm điều phối vào lịch sử và tin hệ thống. | M | Đã xong | `UC-07` |
| `FR-DIS-03` | Màn hình Điều phối hiển thị hàng chờ chưa phân công (gồm cả `OVERDUE`), bảng điểm 4 ứng viên đầu và tải việc KTV từ server. | M | Đã xong | `UC-07` |
| `FR-DIS-04` | Mọi thay đổi trọng số công thức điều phối phải ghi nhật ký quyết định và được chủ dự án phê duyệt vì ảnh hưởng RQ3. | M | Đã xong | `UC-07` |
| `FR-DIS-05` | Tự động phân công không cần quản lý xác nhận khi độ tin cậy cao. | C | Chưa làm | — |
| `FR-SLA-01` | Tính hạn xử lý lúc tạo sự cố từ bảng `sla_policies` (mặc định: 30 phút / 4 giờ / 24 giờ / 72 giờ). | M | Đã xong | `UC-11` |
| `FR-SLA-02` | Tự động nhắc KTV và điều phối một lần duy nhất khi đạt mốc 75 % thời hạn xử lý. | M | Đã xong | `UC-11` |
| `FR-SLA-03` | Quá hạn tự động đặt `OVERDUE` và chuyển cấp bậc 1 (Trưởng tổ); quá hạn thêm 2 giờ chuyển cấp bậc 2 (Phòng Quản trị). | M | Đã xong | `UC-11` |
| `FR-SLA-04` | Tạm hoãn (`ON_HOLD`) dừng đồng hồ hạn xử lý; tiếp tục cộng bù đúng thời gian đã dừng; `AWAITING_CONFIRMATION` không chạy đồng hồ. | M | Đã xong | `UC-11` |
| `FR-SLA-05` | Mọi bước hạn xử lý thực thi lũy đẳng (khóa dòng và kiểm tra lại `dueStep` trước khi ghi). | M | Đã xong | `UC-11` |
| `FR-SLA-06` | Quản lý cấu hình thời hạn xử lý theo mức ưu tiên (15 phút – 14 ngày), áp dụng cho sự cố mới và ghi nhật ký. | S | Đã xong | `UC-10b` |
| `FR-SLA-07` | Tùy chọn chế độ chỉ tính giờ làm việc (07:00–21:00 UTC+7, trừ Chủ nhật và ngày lễ); riêng `EMERGENCY` luôn tính 24/7. | C | Đã xong | `UC-10b` |
| `FR-SLA-08` | Quản lý chuyển cấp thủ công lên bậc kế tiếp (bắt buộc lý do, chống nhảy bậc khi bấm lặp); bộ giám sát tự động không hạ bậc đã chuyển. | S | Đã xong | `UC-11` |

*Bảng 3.8: Yêu cầu chức năng nhóm Phân loại AI, Vòng đời, Điều phối và hạn xử lý*

#### 2.2.3. Nhóm Trao đổi, Thông báo/Cảnh báo khẩn, Quản trị và Phân hệ mở rộng (`FR-CHAT`, `FR-ALERT`, `FR-ADM`, `FR-OUT`)

Nhóm yêu cầu về giao tiếp thời gian thực, cảnh báo an toàn khuôn viên, quản trị giám sát và sáu phân hệ mở rộng được tổng hợp trong Bảng 3.9.

| Mã YC | Tên và mô tả yêu cầu chức năng | Ưu tiên | Trạng thái | Truy vết UC |
| --- | --- | :-: | :-: | --- |
| `FR-CHAT-01` | Mỗi sự cố có một luồng trao đổi giữa người báo, người theo dõi, KTV và quản lý, xen kẽ tin nhắn hệ thống cho mọi thay đổi. | M | Đã xong | `UC-04` |
| `FR-CHAT-02` | Đẩy tin nhắn mới và thay đổi trạng thái theo thời gian thực qua Socket.IO không cần tải lại trang. | M | Đã xong | `UC-04` |
| `FR-CHAT-03` | Sinh thông báo cá nhân từ chuỗi sự kiện miền và giữ trạng thái bền vững qua lần tải lại trang. | S | Đã xong | `UC-05` |
| `FR-CHAT-04` | Màn hình Tin nhắn (`/messages`) liệt kê các luồng hội thoại theo sự cố liên quan và đếm số tin chưa đọc trên thiết bị. | S | Đã xong | `UC-04` |
| `FR-ALERT-01` | Quản lý gửi thông báo theo phạm vi (toàn trường, khoa, lớp, khu vực, cá nhân) và mức độ; bắt buộc `Idempotency-Key`. | M | Đã xong | `UC-09` |
| `FR-ALERT-02` | Cảnh báo khẩn (`EMERGENCY`) bắt buộc người phát xác nhận (`confirm: true`) và lưu định danh `confirmed_by`. | M | Đã xong | `UC-09` |
| `FR-ALERT-03` | Đẩy tức thời qua Socket.IO tới người dùng đang kết nối; người mất kết nối nhận bù đầy đủ qua lệnh `sync`. | M | Đã xong | `UC-05`, `UC-09` |
| `FR-ALERT-04` | Người nhận phản hồi `SEEN`, `SAFE` (đã an toàn) hoặc `HELP` (cần hỗ trợ); `SEEN` không được ghi đè `SAFE`/`HELP`. | M | Đã xong | `UC-05` |
| `FR-ALERT-05` | Quản lý theo dõi thống kê đã gửi / đã xem / an toàn / cần hỗ trợ gần thời gian thực và kết thúc cảnh báo. | M | Đã xong | `UC-09` |
| `FR-ALERT-06` | Lọc đúng danh sách người nhận theo khu vực (hoạt động 12 giờ + KTV phụ trách tầng), khoa, lớp hoặc cá nhân; xem trước số người nhận. | S | Đã xong | `UC-09` |
| `FR-ALERT-07` | Đẩy thông báo hệ điều hành (Web Push, khóa VAPID) khi người dùng đã đóng ứng dụng cho 13 loại sự kiện theo vai trò: thông báo, cảnh báo khẩn, sự cố khẩn cấp mới, phân công, sắp quá hạn, quá hạn, chuyển cấp, đổi trạng thái, báo cáo trùng, nâng ưu tiên, tin nhắn chat và đặt phòng; người dùng bật/tắt trong Hồ sơ, KTV và quản lý bật/tắt ngay trên thanh công cụ. | C | Đã xong | `UC-05` |
| `FR-ADM-01` | Dashboard theo 7 ngày / 30 ngày / học kỳ: tổng sự cố, tỷ lệ xử lý, thời gian xử lý trung bình, điểm hài lòng, so kỳ trước và biểu đồ khu vực. | M | Đã xong | `UC-10b` |
| `FR-ADM-02` | Danh sách sự cố quản trị lọc theo trạng thái, ưu tiên, khu vực; xuất CSV UTF-8 có BOM và chống chèn công thức Excel. | M | Đã xong | `UC-10b` |
| `FR-ADM-03` | Nhật ký kiểm toán (`audit_logs`) ghi mọi thay đổi dữ liệu (ai, lúc nào, đối tượng, `diff`), tìm kiếm phía server và xuất CSV. | M | Đã xong | `UC-10b` |
| `FR-ADM-04` | Xem chuỗi sự kiện miền (`outbox_events`) của một sự cố cụ thể trong cổng quản trị. | S | Đã xong | `UC-10b` |
| `FR-ADM-05` | Quản lý danh mục sự cố kèm số lượng 30 ngày; cập nhật tổ phụ trách, ưu tiên mặc định và từ khóa luật dự phòng (giữ mã danh mục cố định). | S | Đã xong | `UC-10b` |
| `FR-ADM-06` | Dashboard hiển thị tỷ lệ sử dụng tài nguyên (phòng, thiết bị) tính từ lịch đặt đã duyệt. | C | Đã xong | `UC-10b` |
| `FR-OUT-01` | Điểm danh QR: giảng viên mở phiên, mã QR đổi mỗi 30 giây (HMAC), tùy chọn xác minh vị trí GPS (khoảng cách Haversine tới tọa độ phòng, mặc định trong bán kính 50 m); sinh viên quét để điểm danh; tổng hợp chuyên cần. | C | Đã xong | `UC-E3` |
| `FR-OUT-02` | Sự kiện: giảng viên/quản lý tạo sự kiện; người dùng đăng ký, hủy; vượt sức chứa vào danh sách chờ và tự thăng hạng khi có chỗ; check-in; xuất CSV. | C | Đã xong | `UC-E2` |
| `FR-OUT-03` | Đặt phòng/thiết bị: gửi yêu cầu, quản lý duyệt/từ chối; chặn trùng khung giờ đã duyệt và chặn phòng/thiết bị đang có sự cố mở. | C | Đã xong | `UC-E1` |
| `FR-OUT-04` | Trợ lý AI: trả lời câu hỏi về phòng trống, sự kiện, đồ thất lạc dựa trên dữ liệu thật; có luật dự phòng khi không có Gemini. | C | Đã xong | `UC-E6` |
| `FR-OUT-05` | Đồ thất lạc: đăng tin nhặt được / tìm đồ, xác nhận đã trả. | C | Đã xong | `UC-E4` |
| `FR-OUT-06` | Bảo trì định kỳ: lịch tuần, kế hoạch theo chu kỳ nhóm thiết bị, KTV cập nhật tiến độ; đề xuất công việc từ thiết bị/phòng hỏng lặp lại trong 90 ngày. | C | Đã xong | `UC-E5` |

*Bảng 3.9: Yêu cầu chức năng nhóm Trao đổi, Cảnh báo, Quản trị và Phân hệ mở rộng*

### 2.3. Đặc tả yêu cầu phi chức năng (Non-Functional Requirements)

Mười bảy yêu cầu phi chức năng (`NFR-01` → `NFR-17`) được lượng hóa rõ ngưỡng đo và phương thức kiểm chứng trong Bảng 3.10. Theo quyết định thống nhất cho báo cáo đồ án, yêu cầu `NFR-08` được phát biểu rõ theo mục tiêu **rút ngắn thời gian xử lý trung bình và giữ hàng đợi mỗi kỹ thuật viên ngắn** (đồng thời Chương V vẫn phân tích trung thực chỉ số hệ số biến thiên tải CV).

| Mã | Nhóm | Mô tả yêu cầu đo được | Trạng thái | Phương thức kiểm chứng |
| --- | --- | --- | :-: | --- |
| `NFR-01` | Độ tin cậy (RQ1) | 0 báo cáo bị mất và 0 bị trùng khi gửi lúc ngoại tuyến rồi trực tuyến lại, với $N \ge 100$ báo cáo (kể cả cắt phản hồi sau commit). | Đạt | `bench/rq1` (100 báo cáo, cắt 24 phản hồi: 0 mất, 0 trùng) |
| `NFR-02` | Độ tin cậy (RQ1) | $M \ge 20$ yêu cầu song song mang cùng `Idempotency-Key` chỉ tạo đúng 1 bản ghi. | Đạt | `api.e2e.test.ts` & `bench/rq1` |
| `NFR-03` | Độ tin cậy (RQ1) | Dữ liệu nghiệp vụ, `outbox_events` và `audit_logs` cùng một transaction; dừng cưỡng bức API sau commit thì sự kiện tự phát lại khi khởi động lại. | Đạt | `bench/rq1` (phát lại sau ~2,4 s, client nhận bù qua `sync`) |
| `NFR-04` | Độ tin cậy (RQ1) | Nhiều bản sao `OutboxRelay` chạy song song không phát trùng nhờ `FOR UPDATE SKIP LOCKED`. | Đạt thiết kế | Rà soát `realtime.module.ts` *(chưa đo thực nghiệm 2 relay song song)* |
| `NFR-05` | Độ tin cậy (RQ1) | Mốc hạn xử lý không bị sót khi Redis mất job hoặc API tắt đúng mốc; vòng quét đối soát bắt trễ tối đa 1 chu kỳ (`SLA_SWEEP_MS`, mặc định 60 s). | Đạt | `api.e2e.test.ts` (kịch bản sweep) |
| `NFR-06` | Hiệu năng (RQ2) | Độ trễ phát cảnh báo tới client phân vị p95 $\le 1\text{ s}$ với 200 kết nối đồng thời trên máy chủ 2 vCPU. | Đạt một phần | `bench/rq2` (máy dev loopback: p95 = 114 ms với 200 client, 117 ms với 500 client, 0 mất; *chưa đo trên VPS 2 vCPU*) |
| `NFR-07` | Hiệu năng (RQ2) | Client mất kết nối nhận bù đủ sự kiện qua lệnh `sync` (tối đa 500 sự kiện mỗi lần gọi). | Đạt | `api.e2e.test.ts`, `bench/rq1` |
| `NFR-08` | Điều phối (RQ3) | So với phân công tuần tự, điều phối chấm điểm rút ngắn thời gian xử lý trung bình và giữ hàng đợi mỗi KTV ngắn hơn trên cùng bộ dữ liệu mô phỏng. | Đạt | `bench/rq3` (1 440 lượt: giảm 65–91 % thời gian so với RR, 12–58 % so với RR theo tổ; hàng đợi tối đa thấp nhất ở cả 6 cấu hình) |
| `NFR-09` | Khả dụng offline | Các trang chính mở được khi ngoại tuyến (app shell đã cache); điều hướng lỗi mạng rơi về `/offline`. | Đạt | `public/sw.js` + kiểm thử E2E |
| `NFR-10` | Bảo mật | Mật khẩu băm bcrypt + `DUMMY_HASH`; JWT ký bằng `JWT_SECRET` (production từ chối khóa yếu < 32 ký tự); CORS/Socket.IO giới hạn `WEB_ORIGIN`; validate Zod toàn bộ đầu vào. | Đạt | `api.e2e.test.ts` |
| `NFR-11` | Bảo mật | Giới hạn tần suất: 5 lần đăng nhập sai / 15 phút theo `(IP, email)`; 10 sự cố mới / 10 phút theo tài khoản; trả `429` kèm `Retry-After`. | Đạt | `api.e2e.test.ts`, `domain.test.ts` |
| `NFR-12` | Truy vết | Mọi thay đổi dữ liệu nghiệp vụ đều phát sinh bản ghi `audit_logs`. | Đạt | `api.e2e.test.ts` |
| `NFR-13` | Khả năng truy cập | Vùng chạm phần tử bấm được $\ge 44\text{ px}$; nút chỉ có icon bắt buộc có `aria-label`; màu phụ đạt tương phản $\ge 3:1$. | Đạt | Quy chuẩn thiết kế giao diện của đồ án |
| `NFR-14` | Responsive | Không tràn ngang ở 4 khổ 360 / 768 / 1024 / 1440 px; Admin dùng ngăn kéo < 1024 px; SV/GV có giao diện web từ 1024 px. | Đạt | `scripts/check-responsive.mjs` |
| `NFR-15` | Bảo trì | API (`typecheck`, `test`, `build`) và Web (`typegen`, `tsc`, `eslint`, `build` hai chế độ) đều xanh trên GitHub Actions CI. | Đạt | `.github/workflows/ci.yml` |
| `NFR-16` | Triển khai | Đóng gói và triển khai production: API, PostgreSQL, Redis bằng Docker Compose sau Nginx (HTTPS, WebSocket); ứng dụng web trên Vercel; tự động triển khai qua CI/CD. | Đạt một phần *(API, CSDL, Redis và CI/CD đã chạy trên VPS; tên miền, HTTPS và việc nối web Vercel với API chưa xong – Chương V, mục 5.1)* | `Dockerfile.api`, `docker-compose.prod.yml`, `deploy/nginx-api.conf`, `.github/workflows/deploy-api.yml`, `docs/deploy.md` |
| `NFR-17` | Ngôn ngữ | Toàn bộ giao diện tiếng Việt có dấu, số thập phân dùng dấu phẩy, múi giờ `Asia/Ho_Chi_Minh`. | Đạt | Rà soát giao diện và `lib/api.ts` |

*Bảng 3.10: Bảng đặc tả 17 yêu cầu phi chức năng và hiện trạng kiểm chứng*

### 2.4. Các ràng buộc của hệ thống

Mọi quyết định thiết kế và hiện thực của hệ thống tuân thủ bảy ràng buộc cốt lõi trình bày trong Bảng 3.11.

| Mã | Ràng buộc | Lý do và hệ quả kỹ thuật |
| --- | --- | --- |
| `C-01` | Một sinh viên thực hiện, thời hạn dưới 3 tháng | Ưu tiên chiều sâu kiến trúc realtime, độ tin cậy và thực nghiệm RQ1–RQ3 thay vì dàn trải tính năng. |
| `C-02` | Ngăn xếp công nghệ thống nhất: Next.js 16, NestJS 12, Drizzle ORM, PostgreSQL 16, Redis 7, Socket.IO 4 | Một ngôn ngữ TypeScript xuyên suốt hai ứng dụng, giảm chi phí chuyển ngữ cảnh và giữ tính nhất quán dữ liệu. |
| `C-03` | Giao diện nhất quán trên cả di động và desktop quản trị | Dùng hệ thống mã màu và quy chuẩn giao diện chung, không tràn ngang trên 4 khổ màn hình (360–1440 px). |
| `C-04` | Ngôn ngữ giao diện tiếng Việt có dấu; số thập phân dùng dấu phẩy; múi giờ `Asia/Ho_Chi_Minh` | Thân thiện với sinh viên, giảng viên và cán bộ vận hành DAU. |
| `C-05` | Mã phòng bám sát sơ đồ mặt bằng thật (`P.302`, `Khối nhà số 1`, `WC 2.1`…) | 135 phòng cố định đồng bộ giữa `rooms.data.ts` (API) và `floorplan.ts` (Web), không dùng ký hiệu tự đặt. |
| `C-06` | Mã nguồn lưu trên kho công khai (public repository) | Không lưu khóa API, tệp `.env`, mã số sinh viên, số điện thoại hay dữ liệu cá nhân thật trong mã nguồn hoặc dữ liệu mẫu. |
| `C-07` | AI chỉ đóng vai trò **đề xuất**; cảnh báo khẩn luôn cần người có thẩm quyền xác nhận | Ngăn sai sót tự động hóa gây hoảng loạn hoặc phân công sai khi mô hình ngôn ngữ phán đoán nhầm. |

*Bảng 3.11: Các ràng buộc cốt lõi của đề tài*

**Các giả định vận hành:** (1) Mỗi phòng học và thiết bị quản lý được dán nhãn mã QR dẫn về đường dẫn `/r/<slug>` hoặc `/e/<mã>`; (2) Người dùng sử dụng tài khoản email của trường (`@dau.edu.vn` hoặc `@st.dau.edu.vn`) với cơ chế đăng nhập email + mật khẩu (SSO của trường đã được loại khỏi phạm vi); (3) Thiết bị di động của kỹ thuật viên và sinh viên chạy trình duyệt hiện đại có hỗ trợ Service Worker và IndexedDB; (4) Trong thí nghiệm mô phỏng RQ3, do chưa có dữ liệu nhật ký sự cố lịch sử thực tế của Phòng Quản trị, các tham số phân bố sự cố được giả định có căn cứ và được kiểm tra độ nhạy bằng hai mô hình tay nghề khác nhau.

## 3. Xác định tác nhân và mô hình hóa Use Case

### 3.1. Xác định các tác nhân

Hệ thống phục vụ bốn nhóm tác nhân người dùng đại diện cho các vai trò vận hành thực tế tại Trường Đại học Kiến trúc Đà Nẵng cùng hai tác nhân tự động đảm nhiệm giám sát thời hạn và đề xuất phân loại. Bảng 3.12 tổng hợp vai trò, mã định danh trong cơ sở dữ liệu (`role`) và mục tiêu sử dụng chính của từng tác nhân.

| STT | Tác nhân | Mã vai trò (`role`) | Loại tác nhân | Mục tiêu và trách nhiệm chính |
| :-: | --- | --- | --- | --- |
| 1 | Sinh viên | `STUDENT` | Người dùng | Quét mã QR phòng/thiết bị để báo sự cố (kể cả khi ngoại tuyến), theo dõi tiến độ, trao đổi trong luồng sự cố, xác nhận hoàn thành/chấm sao (nếu là người báo đầu), nhận thông báo khu vực và phản hồi an toàn khi có cảnh báo khẩn. |
| 2 | Giảng viên | `LECTURER` | Người dùng | Kế thừa toàn bộ quyền của Sinh viên; các sự cố phát sinh trong giờ giảng dạy ("lớp đang học") được bộ phân loại nâng mức ưu tiên từ `MEDIUM`/`LOW` lên `HIGH`. Ở phân hệ mở rộng: mở phiên điểm danh QR, tạo sự kiện, mượn thiết bị giảng dạy. |
| 3 | Kỹ thuật viên | `TECHNICIAN` | Người dùng | Xem phiếu công việc được phân công, nhận việc, di chuyển tới phòng quét QR xác nhận có mặt, trao đổi với người báo, tạm hoãn chờ vật tư, trả việc khi không phù hợp hoặc báo kết quả kèm vật tư/thời gian/ảnh; cập nhật tiến độ công việc bảo trì định kỳ. |
| 4 | Quản lý / Điều phối | `MANAGER` | Người dùng | Theo dõi hàng chờ sự cố, duyệt/hiệu chỉnh phân loại AI, điều phối phân công kỹ thuật viên theo bảng điểm, chuyển cấp thủ công, phát thông báo theo đối tượng và cảnh báo khẩn, quản lý thiết bị/in QR, cấu hình hạn xử lý/danh mục, quản lý tài khoản và tra cứu nhật ký hệ thống; ở phân hệ mở rộng: duyệt lịch đặt phòng, lập kế hoạch bảo trì, quản lý sự kiện và đồ thất lạc. |
| 5 | Bộ giám sát hạn xử lý | `bộ giám sát hạn xử lý` (tự động) | Hệ thống | Lập lịch và đối soát tự động ba mốc hạn xử lý (nhắc 75 %, quá hạn `OVERDUE` bậc 1, chuyển cấp bậc 2 sau 2 giờ), bảo đảm tính lũy đẳng. |
| 6 | Dịch vụ AI | `ai-classify` (tự động) | Hệ thống | Phân tích mô tả sự cố bằng Gemini API (có giới hạn thời gian và luật từ khóa dự phòng) để đề xuất danh mục, mức ưu tiên, ghi chú điều phối và gợi ý kiểm tra cho KTV. |

*Bảng 3.12: Danh sách tác nhân, vai trò và trách nhiệm chính trong hệ thống*

### 3.2. Sơ đồ Use Case tổng quát

Sơ đồ Use Case tổng quát trong Ảnh 3.2 thể hiện toàn bộ các tác nhân ngoài biên hệ thống, quan hệ tổng quát hóa giữa Giảng viên và Sinh viên, cùng 11 nhóm ca sử dụng chính. Chi tiết các quan hệ bắt buộc `«include»` và mở rộng có điều kiện `«extend»` được tách rõ trong năm sơ đồ phân hệ từ Ảnh 3.3 đến Ảnh 3.7.

![Ảnh 3.2: Sơ đồ Use Case tổng quát hệ thống DAU Smart Campus](diagrams/svg/dia-03-uc-overview.svg)

*Ảnh 3.2: Sơ đồ Use Case tổng quát hệ thống DAU Smart Campus*

### 3.3. Sơ đồ Use Case phân rã theo phân hệ

Phân hệ **M1 (Xác thực, Tài khoản và Phân quyền)** trong Ảnh 3.3 nhấn mạnh ba điểm kiểm soát bảo mật bắt buộc: kiểm tra giới hạn tần suất khi đăng nhập, đọc lại `users.active` ở mọi yêu cầu khôi phục phiên và tự động ngắt kết nối Socket.IO ngay khi quản lý khóa tài khoản.

![Ảnh 3.3: Sơ đồ Use Case phân hệ M1 — Xác thực, Tài khoản và Phân quyền](diagrams/svg/dia-04-uc-m1-auth.svg)

*Ảnh 3.3: Sơ đồ Use Case phân hệ M1 — Xác thực, Tài khoản và Phân quyền*

Phân hệ **M2 (QR Phòng/Thiết bị, Báo sự cố và Phân loại AI)** trong Ảnh 3.4 thể hiện nhánh mở rộng lưu hàng đợi ngoại tuyến IndexedDB khi thiết bị mất mạng, bước bắt buộc kiểm tra `Idempotency-Key` cùng gộp báo cáo trùng trong 120 phút, và quy trình phân loại AI bất đồng bộ kèm nhánh tính lại hạn xử lý khi quản lý hiệu chỉnh mức ưu tiên.

![Ảnh 3.4: Sơ đồ Use Case phân hệ M2 — QR, Báo sự cố và Phân loại AI](diagrams/svg/dia-05-uc-m2-report-ai.svg)

*Ảnh 3.4: Sơ đồ Use Case phân hệ M2 — QR, Báo sự cố và Phân loại AI*

Phân hệ **M3 (Điều phối và Xử lý vòng đời sự cố)** trong Ảnh 3.5 liên kết trực tiếp ba tác nhân Quản lý, Kỹ thuật viên và Người báo trên cùng một vòng đời: phân công bao gồm bước chấm điểm đa tiêu chí; bắt đầu xử lý bao gồm bước quét QR xác nhận có mặt; các tình huống thiếu vật tư, không thể xử lý hoặc nghiệm thu chưa đạt được mô hình hóa bằng quan hệ `«extend»`.

![Ảnh 3.5: Sơ đồ Use Case phân hệ M3 — Điều phối và Xử lý vòng đời sự cố](diagrams/svg/dia-06-uc-m3-dispatch-life.svg)

*Ảnh 3.5: Sơ đồ Use Case phân hệ M3 — Điều phối và Xử lý vòng đời sự cố*

Phân hệ **M4 (Giám sát hạn xử lý và Chuyển cấp)** trong Ảnh 3.6 thể hiện rõ cả ba mốc hạn xử lý tự động (75 %, quá hạn bậc 1, chuyển cấp bậc 2 sau 2 giờ) đều `«include»` bước khóa dòng và kiểm tra lũy đẳng, song hành với quyền chuyển cấp thủ công và cấu hình chính sách của Quản lý.

![Ảnh 3.6: Sơ đồ Use Case phân hệ M4 — Giám sát hạn xử lý và Chuyển cấp](diagrams/svg/dia-07-uc-m4-sla.svg)

*Ảnh 3.6: Sơ đồ Use Case phân hệ M4 — Giám sát hạn xử lý và Chuyển cấp*

Phân hệ **M5 (Trao đổi, Thông báo khu vực, Cảnh báo khẩn và Quản trị)** trong Ảnh 3.7 minh họa luồng trao đổi theo sự cố, phát thông báo có bước bắt buộc lọc đối tượng nhận, và nhánh mở rộng xác nhận bắt buộc (`confirm = true`) đối với loại `EMERGENCY`.

![Ảnh 3.7: Sơ đồ Use Case phân hệ M5 — Trao đổi, Cảnh báo khẩn và Quản trị](diagrams/svg/dia-08-uc-m5-alert-admin.svg)

*Ảnh 3.7: Sơ đồ Use Case phân hệ M5 — Trao đổi, Cảnh báo khẩn và Quản trị*

### 3.4. Đặc tả chi tiết các Use Case

Để tránh lặp lại khối kiểm tra phiên ở mọi ca sử dụng, báo cáo định nghĩa **Tiền điều kiện chung (`TĐK-0`)** áp dụng cho tất cả các Use Case ngoại trừ `UC-01` (Đăng nhập) và các trang phòng công khai (`UC-02`): *Người dùng đã đăng nhập thành công; client lưu JWT hợp lệ gửi trong header `Authorization: Bearer <token>` (và trong `auth.token` khi mở Socket.IO). Ở mỗi yêu cầu, `AuthGuard` xác minh chữ ký JWT và đọc lại tài khoản từ bảng `users` để kiểm tra `active = true` (`BR-01`) cùng vai trò được phép (`@Roles`). Nếu thiếu/sai token hoặc tài khoản bị khóa, server trả `401 Unauthorized` và web gọi `expireSession()` đưa về màn đăng nhập; nếu thiếu vai trò, server trả `403 Forbidden`.*

Mười đặc tả dưới đây được sắp theo bốn nhóm: (1) **đăng nhập** — `UC-01`; (2) **quản lý tài khoản và cấu hình** — `UC-10b`; (3) **nghiệp vụ chính** — `UC-03`, `UC-08`, `UC-07`, `UC-06`, `UC-04`, `UC-11`, `UC-09` & `UC-05`; (4) **bổ trợ** — `UC-10a`.

#### 3.4.1. UC-01 — Đăng nhập, kiểm soát tần suất và thiết lập phiên Socket.IO

Quy trình xác thực kết hợp giới hạn tần suất và thiết lập kênh thời gian thực được đặc tả trong Bảng 3.13.

| Hạng mục | Nội dung đặc tả |
| --- | --- |
| **Ca sử dụng** | `UC-01` — Đăng nhập và thiết lập phiên thời gian thực |
| **Tác nhân** | Người dùng (Sinh viên, Giảng viên, Kỹ thuật viên, Quản lý) |
| **Điều kiện trước** | Chưa đăng nhập; người dùng có tài khoản trong bảng `users` |
| **Điều kiện sau** | Client lưu JWT (hạn 8 giờ) và hồ sơ người dùng; kết nối Socket.IO gia nhập phòng `user:<id>` và `role:<role>` thành công |
| **Luồng sự kiện chính** | 1. Người dùng nhập email và mật khẩu trên màn hình `/` và bấm Đăng nhập.<br/>2. Client kiểm tra đầu vào bằng Zod rồi gửi `POST /auth/login`.<br/>3. Server kiểm tra bộ đếm giới hạn tần suất theo `(IP, email)` (tối đa 5 lần sai / 15 phút).<br/>4. Server tìm tài khoản theo email; nếu không có vẫn so sánh bcrypt với `DUMMY_HASH` để giữ thời gian phản hồi ổn định.<br/>5. Khi đúng mật khẩu và `active = true`, server xóa bộ đếm sai trong Redis, ký JWT HS256 và trả `{ token, user }`.<br/>6. Client lưu phiên, mở kết nối Socket.IO kèm `{ auth: { token } }`, nhận sự kiện `ready`, gọi `sync(afterId)` và chuyển tới giao diện đúng vai trò (`/home`, `/tech` hoặc `/admin`). |
| **Luồng sự kiện phụ** | 3a. Vượt quá 5 lần sai trong 15 phút → trả `429 RATE_LIMITED` kèm header `Retry-After`.<br/>4a. Sai mật khẩu, không có email hoặc `active = false` → tăng bộ đếm sai, trả `401 Unauthorized` với cùng một thông báo chung.<br/>6a. Tài khoản bị quản lý khóa khi đang mở web → server ngắt socket và phát `auth_error`; web đăng xuất ngay về `/`. |
| **Truy vết** | **Yêu cầu:** `FR-AUTH-01`, `02`, `04`, `NFR-10`, `NFR-11` · **Quy tắc:** `BR-01` · **API:** `POST /auth/login`, `GET /auth/me` · **Sơ đồ:** `Ảnh 3.3`, `Ảnh 3.9`, `Ảnh 3.18`, `Ảnh 4.3–4.5` |

*Bảng 3.13: Đặc tả Use Case UC-01 — Đăng nhập và thiết lập phiên thời gian thực*

#### 3.4.2. UC-10b — Quản lý tài khoản, cấu hình hạn xử lý/danh mục và nhật ký hệ thống

Luồng cấu hình và giám sát quản trị được đặc tả trong Bảng 3.14.

| Hạng mục | Nội dung đặc tả |
| --- | --- |
| **Ca sử dụng** | `UC-10b` — Cấu hình hạn xử lý/danh mục, quản lý tài khoản và tra cứu nhật ký |
| **Tác nhân** | Quản lý (`MANAGER`) |
| **Điều kiện trước** | `TĐK-0` với vai `MANAGER` |
| **Điều kiện sau** | Cập nhật chính sách SLA/giờ làm việc/danh mục hoặc tài khoản kèm dòng `audit_logs` và sự kiện outbox |
| **Luồng sự kiện chính** | 1. Tại `/admin/sla`: Quản lý chỉnh thời hạn xử lý (15 phút – 14 ngày qua `PUT /sla-policies`), bật/tắt chế độ giờ làm việc (`PUT /sla-settings`), hoặc sửa tổ/ưu tiên/từ khóa danh mục (`PATCH /categories/:code`).<br/>2. Tại `/admin/users`: Quản lý tạo tài khoản (`POST /users` + `Idempotency-Key`, nhận mật khẩu tạm một lần) hoặc khóa/mở khóa tài khoản (`PATCH /users/:id { active }`).<br/>3. Tại `/admin/audit`: Quản lý tìm kiếm nhật ký kiểm toán (`GET /audit-logs`), xem chuỗi sự kiện outbox của từng sự cố (`GET /audit-logs/events`) và xuất CSV.<br/>4. Tại `/admin`: Quản lý theo dõi Dashboard tổng hợp (`GET /stats?range=...`) và gợi ý thống kê (`GET /ai/insights`). |
| **Luồng sự kiện phụ** | 2a. Email đã tồn tại → `409 EMAIL_TAKEN`; tự khóa mình → `409 SELF_LOCK`; khóa KTV còn sự cố mở → `409 OPEN_TASKS`.<br/>2b. Khóa tài khoản đang trực tuyến → `OutboxRelay` nhận `user.updated` và ngắt toàn bộ socket của người đó ngay lập tức (`BR-01`). |
| **Truy vết** | **Yêu cầu:** `FR-AUTH-05`, `06`, `FR-SLA-06`, `07`, `FR-ADM-01..05`, `FR-AI-05` · **Quy tắc:** `BR-01`, `BR-02`, `BR-04` · **Sơ đồ:** `Ảnh 3.3`, `Ảnh 3.6`, `Ảnh 3.7` |

*Bảng 3.14: Đặc tả Use Case UC-10b — Tài khoản, cấu hình hạn xử lý và nhật ký*

#### 3.4.3. UC-03 — Báo sự cố bằng mã QR (hỗ trợ ngoại tuyến và gộp trùng)

Luồng nghiệp vụ trọng tâm chứng minh câu hỏi nghiên cứu RQ1 được đặc tả trong Bảng 3.15.

| Hạng mục | Nội dung đặc tả |
| --- | --- |
| **Ca sử dụng** | `UC-03` — Báo sự cố bằng mã QR (ngoại tuyến, lũy đẳng & gộp trùng) |
| **Tác nhân** | Sinh viên, Giảng viên (KTV và Quản lý cũng có thể báo) |
| **Điều kiện trước** | `TĐK-0`; phòng hoặc thiết bị đã có mã QR dẫn về `/rooms/<slug>` hoặc `/report/<target>` |
| **Điều kiện sau** | Tạo mới sự cố `SC-xxxx` trạng thái `NEW` có hạn xử lý và outbox `incident.created`, hoặc gộp vào sự cố trùng đang mở kèm `incident.duplicate_merged` |
| **Luồng sự kiện chính** | 1. Người dùng quét mã QR phòng/thiết bị (hoặc chọn trên sơ đồ 8 tầng), bấm "Báo cáo sự cố".<br/>2. Hệ thống tự điền phòng/thiết bị; người dùng nhập mô tả, chọn loại gợi ý, chọn ảnh và bấm Gửi.<br/>3. Client sinh `Idempotency-Key` (UUID v4) và gửi `POST /incidents`.<br/>4. Server mở 1 transaction PostgreSQL, chèn khóa vào `idempotency_keys` (`ON CONFLICT DO NOTHING`) và khóa dòng phòng (`FOR UPDATE`).<br/>5. Server kiểm tra sự cố trùng còn mở trong cửa sổ 120 phút (`domain/dedupe.ts`); nếu không trùng, phân loại tức thời bằng bộ luật, tính hạn xử lý, cấp mã `SC-xxxx` qua `nextval(seq)`, ghi `incidents`, `incident_status_events`, `messages`, `outbox_events` và `audit_logs` rồi `COMMIT`.<br/>6. Client nhận `201 Created`, hiển thị mã `SC-xxxx` và tiến trình 4 bước; `OutboxRelay` đẩy `incident.created` tới Điều phối và kích hoạt tác vụ AI và giám sát hạn xử lý. |
| **Luồng sự kiện phụ** | 3a. Mất mạng hoặc `fetch` lỗi mạng → client lưu báo cáo vào IndexedDB (`queue`) kèm cùng `Idempotency-Key`, đăng ký Service Worker Background Sync `report-queue`, hiện "Đã lưu vào hàng đợi". Khi có mạng lại, SW hoặc ứng dụng tự gửi lại cùng khóa cũ.<br/>4a. Gửi lại cùng `Idempotency-Key` (do cắt phản hồi sau commit hoặc 20 request song song) → trả `200 OK { duplicate: true }` và chính sự cố cũ.<br/>4b. Phòng không tồn tại hoặc thiết bị không thuộc phòng → trả `422`.<br/>4c. Vượt 10 báo cáo / 10 phút → trả `429 RATE_LIMITED`; hàng đợi offline giữ lại để gửi sau.<br/>5a. Khớp sự cố trùng đang mở trong 120 phút → tăng `duplicates`, cộng số ảnh, thêm người báo vào `follower_ids`, ghi `incident.duplicate_merged`, trả `200 OK { merged: true }`. |
| **Truy vết** | **Yêu cầu:** `FR-REP-01..07`, `FR-ROOM-01`, `FR-SLA-01`, `NFR-01..03`, `NFR-11` · **Quy tắc:** `BR-04`, `BR-05`, `BR-06` · **API:** `POST /incidents` · **Sơ đồ:** `Ảnh 3.4`, `Ảnh 3.10`, `Ảnh 3.19`, `Ảnh 4.6` |

*Bảng 3.15: Đặc tả Use Case UC-03 — Báo sự cố bằng mã QR*

#### 3.4.4. UC-08 — Phân loại AI bất đồng bộ và duyệt / hiệu chỉnh phân loại

Quy trình tích hợp Gemini API kèm cơ chế suy thoái an toàn và kiểm duyệt của con người được đặc tả trong Bảng 3.16.

| Hạng mục | Nội dung đặc tả |
| --- | --- |
| **Ca sử dụng** | `UC-08` — Phân loại AI bất đồng bộ và duyệt / hiệu chỉnh phân loại |
| **Tác nhân** | Dịch vụ AI (tự động), Quản lý / Điều phối |
| **Điều kiện trước** | Sự cố đã được tạo và có sự kiện `incident.created`; thao tác duyệt của Quản lý cần `TĐK-0` với vai `MANAGER` |
| **Điều kiện sau** | Sự cố có kết quả phân loại mới nhất (`LLM`, `RULE_FALLBACK` hoặc `MANUAL`), hạn xử lý cập nhật tương ứng nếu đổi mức ưu tiên, và nhật ký kiểm toán đầy đủ |
| **Luồng sự kiện chính** | 1. Sau khi `OutboxRelay` phát `incident.created`, tác vụ `ai-classify` gọi Gemini API kèm giới hạn chờ `AI_TIMEOUT_MS` (3 giây).<br/>2. Khi Gemini trả JSON đúng lược đồ Zod và sự cố chưa được quản lý duyệt (`classification_reviewed_at IS NULL`), API cập nhật danh mục, ưu tiên, độ tin cậy, ghi chú điều phối, gợi ý KTV, tính lại hạn xử lý (`reprioritize`) và phát `incident.classified`.<br/>3. Quản lý mở chi tiết sự cố tại `/admin/incidents`, xem hộp đề xuất AI.<br/>4. Nếu đồng ý, Quản lý bấm "Chấp nhận" (`POST /incidents/:id/classification/confirm` kèm `expected`) → ghi `classification_reviewed_at/by`, phát `incident.classification_confirmed`.<br/>5. Nếu cần sửa, Quản lý chọn danh mục/ưu tiên mới và gửi `PATCH /incidents/:id/classification` → đặt `ai_source = MANUAL`, tính lại hạn xử lý, phát `incident.reclassified` và gợi ý phân công lại nếu đổi danh mục. |
| **Luồng sự kiện phụ** | 1a. Gemini quá 3 giây, lỗi mạng hoặc trả JSON sai schema → giữ kết quả luật dự phòng (`RULE_FALLBACK`), ghi lý do vào `audit_logs` (`ai.classify`).<br/>4a/5a. Phân loại đã bị người khác sửa (`expected` không khớp) → trả `409 Conflict`.<br/>5b. Đổi lên mức ưu tiên cao hơn làm hạn xử lý mới rơi về quá khứ → trả `409 SLA_DEADLINE_PAST`; Quản lý bấm "Vẫn lưu" (`acknowledgePastDeadline: true`) để lưu và kích hoạt `OVERDUE`.<br/>5c. Hạ mức ưu tiên khi đang `OVERDUE` làm hạn mới còn ở tương lai → tự khôi phục trạng thái trước khi quá hạn (`overdueRevertTarget`) và đặt `escalation_level = 0`. |
| **Truy vết** | **Yêu cầu:** `FR-AI-01..04` · **Quy tắc:** `BR-04`, `BR-07` · **API:** `POST .../classification/confirm`, `PATCH .../classification` · **Sơ đồ:** `Ảnh 3.4`, `Ảnh 3.11`, `Ảnh 4.7–4.9` |

*Bảng 3.16: Đặc tả Use Case UC-08 — Phân loại AI và duyệt phân loại*

#### 3.4.5. UC-07 — Điều phối chấm điểm đa tiêu chí và phân công kỹ thuật viên

Quy trình cốt lõi của câu hỏi nghiên cứu RQ3 được đặc tả trong Bảng 3.17.

| Hạng mục | Nội dung đặc tả |
| --- | --- |
| **Ca sử dụng** | `UC-07` — Điều phối chấm điểm đa tiêu chí và phân công kỹ thuật viên |
| **Tác nhân** | Quản lý / Điều phối |
| **Điều kiện trước** | `TĐK-0` với vai `MANAGER`; sự cố đang ở trạng thái thuộc tập `ASSIGNABLE` (`NEW`, `ASSIGNED`, `ACCEPTED`, `OVERDUE`) |
| **Điều kiện sau** | Sự cố chuyển sang `ASSIGNED`, tăng `version`, gán `assignee_id`; KTV và người báo nhận sự kiện `incident.assigned` |
| **Luồng sự kiện chính** | 1. Quản lý mở màn hình `/admin/dispatch`, chọn một sự cố trong hàng chờ (gồm cả sự cố quá hạn chưa có người nhận).<br/>2. Client gọi `GET /incidents/:id/candidates`; server truy vấn các KTV có `on_shift = true` và `active = true`, đếm số việc đang mở và chấm điểm bằng `domain/dispatch.ts#scoreCandidates`.<br/>3. Giao diện hiển thị bảng xếp hạng 4 ứng viên điểm cao nhất kèm giải thích 4 thành phần (Chuyên môn, Tải, Khoảng cách tầng, Tốc độ).<br/>4. Quản lý chọn KTV đề xuất (hoặc ứng viên khác) và bấm "Phân công" (`POST /incidents/:id/assign { staffId }`).<br/>5. Server khóa dòng sự cố (`FOR UPDATE`), kiểm tra trạng thái hợp lệ và KTV trong ca, cập nhật `status = ASSIGNED`, `version + 1`, ghi lịch sử kèm điểm số, tin hệ thống, outbox `incident.assigned` và `audit_logs` rồi `COMMIT`. |
| **Luồng sự kiện phụ** | 5a. Sự cố đã chuyển sang `IN_PROGRESS` hoặc `RESOLVED` → trả `409 Conflict`.<br/>5b. KTV không trong ca hoặc tài khoản bị khóa → trả `422 Unprocessable Entity`.<br/>5c. Phân công lại cho KTV khác → payload outbox mang cả `previousAssigneeId` để KTV cũ được cập nhật danh sách việc ngay lập tức. |
| **Truy vết** | **Yêu cầu:** `FR-DIS-01..04`, `NFR-08` · **Quy tắc:** `BR-04` · **API:** `GET /incidents/:id/candidates`, `POST /incidents/:id/assign` · **Sơ đồ:** `Ảnh 3.5`, `Ảnh 3.12`, `Ảnh 4.10–4.11` |

*Bảng 3.17: Đặc tả Use Case UC-07 — Điều phối chấm điểm và phân công KTV*

#### 3.4.6. UC-06 — Kỹ thuật viên nhận việc, quét QR có mặt và báo kết quả xử lý

Luồng tác nghiệp hiện trường của kỹ thuật viên được đặc tả trong Bảng 3.18.

| Hạng mục | Nội dung đặc tả |
| --- | --- |
| **Ca sử dụng** | `UC-06` — Nhận việc, quét QR có mặt, tạm hoãn/trả việc và báo kết quả |
| **Tác nhân** | Kỹ thuật viên (`TECHNICIAN`) |
| **Điều kiện trước** | `TĐK-0` với vai `TECHNICIAN`; KTV là `assignee_id` của sự cố |
| **Điều kiện sau** | Trạng thái sự cố cập nhật hợp lệ kèm `version + 1`, lưu chứng cứ `meta.presence` và bản ghi `work_reports` |
| **Luồng sự kiện chính** | 1. KTV mở "Việc của tôi" (`/tech`), chọn sự cố được giao và bấm "Nhận việc" (`PATCH /status { to: ACCEPTED, version }`).<br/>2. Khi tới phòng xảy ra sự cố, KTV mở `/tech/[id]` và quét mã QR phòng hoặc thiết bị trong phòng (có thể chọn ảnh hoặc gõ mã dưới nhãn QR).<br/>3. Client gửi `PATCH /status { to: IN_PROGRESS, version, presence: { qr } }`; server kiểm tra mã QR khớp đúng phòng (`domain/presence.ts`), cập nhật `IN_PROGRESS` và lưu `meta.presence` vào lịch sử.<br/>4. Sau khi khắc phục, KTV mở `/tech/[id]/complete`, nhập ghi chú kết quả (≥ 5 ký tự), vật tư, số phút làm việc và số ảnh (≥ 1 ảnh), gửi `PATCH /status { to: AWAITING_CONFIRMATION, version, report }`.<br/>5. Server xác thực báo cáo (`checkReport`), lưu dòng mới vào `work_reports`, dừng đồng hồ hạn xử lý, chuyển sang `AWAITING_CONFIRMATION` và phát `incident.status_changed`. |
| **Luồng sự kiện phụ** | 1a/3a/4a. `version` gửi lên cũ hơn DB → trả `409 Conflict`, giao diện tự tải lại trạng thái thật.<br/>3b. Thiếu QR, mã không hợp lệ hoặc QR thuộc phòng khác → trả `422 PRESENCE_REQUIRED / QR_INVALID / WRONG_ROOM`.<br/>4b. Thiếu linh kiện → KTV chọn "Tạm hoãn" (`ON_HOLD`, lý do ≥ 5 ký tự); server ghi `sla_paused_at` dừng hạn xử lý; khi có linh kiện, KTV quét lại QR chuyển về `IN_PROGRESS`, thời hạn xử lý được tự động cộng bù thời gian đã dừng.<br/>4c. Không đúng chuyên môn/không thể xử lý → KTV chọn "Trả việc" (`→ NEW`, lý do ≥ 5 ký tự); server xóa `assignee_id`, giữ nguyên hạn xử lý và đưa sự cố lại hàng chờ điều phối.<br/>4d. Báo cáo thiếu ghi chú hoặc ảnh → trả `422 REPORT_INCOMPLETE`. |
| **Truy vết** | **Yêu cầu:** `FR-LIFE-01..04`, `07`, `08`, `FR-SLA-04` · **Quy tắc:** `BR-04`, `BR-08`, `BR-09` · **API:** `PATCH /incidents/:id/status` · **Sơ đồ:** `Ảnh 3.5`, `Ảnh 3.13`, `Ảnh 3.17`, `Ảnh 4.12–4.14` |

*Bảng 3.18: Đặc tả Use Case UC-06 — KTV nhận việc, quét QR có mặt và báo kết quả*

#### 3.4.7. UC-04 — Người báo theo dõi, trao đổi, nghiệm thu xác nhận và chấm sao

Luồng khép kín vòng đời phía người báo và trao đổi theo sự cố được đặc tả trong Bảng 3.19.

| Hạng mục | Nội dung đặc tả |
| --- | --- |
| **Ca sử dụng** | `UC-04` — Theo dõi, trao đổi chat, xác nhận hoàn thành và chấm sao |
| **Tác nhân** | Sinh viên / Giảng viên (người báo đầu và người theo dõi), Quản lý |
| **Điều kiện trước** | `TĐK-0`; người dùng có quyền xem sự cố (`BR-03`) |
| **Điều kiện sau** | Tin nhắn lưu vào `messages` và đẩy realtime; hoặc sự cố chuyển sang `RESOLVED`/`IN_PROGRESS` và lưu đánh giá 1–5 sao |
| **Luồng sự kiện chính** | 1. Người dùng mở danh sách "Yêu cầu của tôi" (`/incidents`) hoặc màn hình "Tin nhắn" (`/messages`) và chọn sự cố.<br/>2. Để trao đổi, người dùng nhập nội dung gửi `POST /incidents/:id/messages`; server lưu bảng `messages`, phát outbox `chat.message_sent` tới người báo, người theo dõi, KTV và Quản lý.<br/>3. Khi sự cố ở trạng thái `AWAITING_CONFIRMATION`, người báo đầu xem báo cáo kết quả `work_reports` và bấm "Xác nhận đã khắc phục" (`PATCH /status { to: RESOLVED, version }`).<br/>4. Server cập nhật `status = RESOLVED`, ghi `resolved_at`, phát `incident.status_changed`.<br/>5. Người báo đầu chấm mức hài lòng 1–5 sao qua `POST /incidents/:id/rating`; server lưu cột `rating` và phát `incident.rated`. |
| **Luồng sự kiện phụ** | 3a. Sự cố chưa được khắc phục đạt → người báo đầu bấm "Chưa khắc phục" (`→ IN_PROGRESS`), sự cố mở lại và đồng hồ hạn xử lý tiếp tục chạy.<br/>3b. Người theo dõi (gộp trùng) cố gọi xác nhận hoặc chấm sao → trả `403 Forbidden` (chỉ người báo đầu hoặc Quản lý có quyền xác nhận).<br/>5a. Người báo chấm lại số sao khác sau khi đã chấm → hệ thống cập nhật giá trị mới và ghi `audit_logs`. |
| **Truy vết** | **Yêu cầu:** `FR-LIFE-05`, `06`, `FR-CHAT-01..04` · **Quy tắc:** `BR-03`, `BR-04`, `BR-06` · **API:** `POST .../messages`, `PATCH .../status`, `POST .../rating` · **Sơ đồ:** `Ảnh 3.5`, `Ảnh 3.14`, `Ảnh 4.15–4.17` |

*Bảng 3.19: Đặc tả Use Case UC-04 — Theo dõi, trao đổi, nghiệm thu và chấm sao*

#### 3.4.8. UC-11 — Giám sát hạn xử lý hai lớp, quá hạn và chuyển cấp

Luồng đảm bảo đúng cam kết thời gian cả tự động lẫn thủ công được đặc tả trong Bảng 3.20.

| Hạng mục | Nội dung đặc tả |
| --- | --- |
| **Ca sử dụng** | `UC-11` — Giám sát hạn xử lý hai lớp, quá hạn và chuyển cấp |
| **Tác nhân** | Bộ giám sát hạn xử lý (BullMQ / Sweep), Quản lý / Điều phối |
| **Điều kiện trước** | Sự cố đang ở trạng thái thuộc `SLA_RUNNING` (`NEW`, `ASSIGNED`, `ACCEPTED`, `IN_PROGRESS`) hoặc `OVERDUE` chưa đạt bậc 2 |
| **Điều kiện sau** | Ghi nhận mốc nhắc 75 %, trạng thái `OVERDUE` hoặc tăng `escalation_level` (tối đa bậc 2), phát sự kiện outbox tương ứng |
| **Luồng sự kiện chính** | 1. Khi có sự kiện `incident.*`, `SlaScheduler` đặt 3 job trễ trên BullMQ (`warn` 75 %, `breach`, `escalate` +2 giờ) với `jobId` định danh chống trùng.<br/>2. Khi job đến hạn (hoặc vòng quét đối soát `SLA_SWEEP_MS` phát hiện), `SlaService.run(id)` mở transaction, khóa dòng sự cố (`FOR UPDATE`) và gọi hàm thuần `dueStep(state, now)`.<br/>3. Tùy bước đến hạn: mốc 75 % ghi `sla_warned_at` và phát `incident.sla_warning`; mốc quá hạn đặt `OVERDUE` và `escalation_level = max(1, bậc hiện tại)`; mốc +2 giờ nâng lên bậc 2 và phát `incident.escalated`.<br/>4. Với chuyển cấp thủ công: Quản lý gửi `POST /incidents/:id/escalate { reason, expectedLevel }`, hệ thống tăng bậc kế tiếp (`nextEscalationLevel`) không đổi trạng thái sự cố và phát `incident.escalated` kèm `manual: true`. |
| **Luồng sự kiện phụ** | 2a. Sự cố đã xử lý xong, đang `ON_HOLD`, hoặc hạn xử lý vừa được đổi khiến job cũ không còn hợp lệ → `dueStep` trả rỗng, `ROLLBACK` không gây tác dụng phụ.<br/>4a. Bấm lặp chuyển cấp thủ công (`expectedLevel` nhỏ hơn bậc hiện tại) → trả `200 OK` không nhảy bậc.<br/>4b. Đã ở bậc 2 → trả `409 MAX_ESCALATION`; bậc đã bị người khác đổi → `409 ESCALATION_CHANGED`. |
| **Truy vết** | **Yêu cầu:** `FR-SLA-01..05`, `08`, `NFR-05` · **Quy tắc:** `BR-04`, `BR-11` · **API:** `POST /incidents/:id/escalate` · **Sơ đồ:** `Ảnh 3.6`, `Ảnh 3.15`, `Ảnh 4.18–4.19` |

*Bảng 3.20: Đặc tả Use Case UC-11 — Giám sát hạn xử lý hai lớp và chuyển cấp*

#### 3.4.9. UC-09 & UC-05 — Phát cảnh báo khẩn theo đối tượng và phản hồi an toàn

Luồng nghiệp vụ định hướng trực tiếp câu hỏi nghiên cứu RQ2 được đặc tả trong Bảng 3.21.

| Hạng mục | Nội dung đặc tả |
| --- | --- |
| **Ca sử dụng** | `UC-09` & `UC-05` — Phát thông báo/cảnh báo khẩn và xác nhận an toàn |
| **Tác nhân** | Quản lý (người phát), Sinh viên / Giảng viên / KTV (người nhận) |
| **Điều kiện trước** | `TĐK-0`; người phát có vai `MANAGER` |
| **Điều kiện sau** | Lưu bảng `alerts` kèm `confirmed_by`, `audience_ids`, phát realtime qua outbox; ghi nhận phản hồi `alert_acks` và kết thúc cảnh báo khi an toàn |
| **Luồng sự kiện chính** | 1. Quản lý mở `/admin/alerts`, chọn loại (`CAMPUS`, `FACULTY`, `CLASS`, `AREA`, `PERSONAL` hoặc `EMERGENCY`), phạm vi và nội dung.<br/>2. Client gọi `GET /alerts/audience` xem trước danh sách và số lượng người nhận theo tiêu chí `domain/audience.ts`.<br/>3. Với loại `EMERGENCY`, Quản lý bắt buộc tích/bấm "Tôi xác nhận & phát cảnh báo" (`confirm: true`), gửi `POST /alerts` kèm `Idempotency-Key`.<br/>4. Server lưu `alerts` (`confirmed_by`, `audience_ids`, `recipients`), ghi `outbox_events` (`alert.emergency`) và `audit_logs` trong 1 transaction.<br/>5. `OutboxRelay` đẩy tức thời qua Socket.IO tới các phòng người nhận; màn hình người dùng bật banner đỏ và trang toàn màn `/emergency`, tự động gửi `POST /alerts/:id/ack { status: SEEN }`.<br/>6. Người nhận bấm "Tôi đã an toàn" (`SAFE`) hoặc "Tôi cần hỗ trợ" (`HELP`); server upsert `alert_acks` và đẩy `alert.ack` riêng cho Quản lý.<br/>7. Quản lý theo dõi số liệu qua `GET /alerts/:id/stats` và bấm "Kết thúc cảnh báo" (`POST /alerts/:id/resolve`) khi tình huống đã kiểm soát. |
| **Luồng sự kiện phụ** | 3a. Phát `EMERGENCY` thiếu `confirm: true` → trả `400 Bad Request`.<br/>5a. Người dùng mất kết nối tại thời điểm phát → khi mở lại mạng, lệnh `sync(afterId)` bù ngay sự kiện `alert.emergency`.<br/>6a. Người nhận mở lại cảnh báo sau khi đã báo `SAFE` hoặc `HELP` → yêu cầu `SEEN` không ghi đè trạng thái đã chọn (`BR-12`). |
| **Truy vết** | **Yêu cầu:** `FR-ALERT-01..06`, `NFR-06`, `NFR-07`, `C-07` · **Quy tắc:** `BR-04`, `BR-05`, `BR-12` · **API:** `GET /alerts/audience`, `POST /alerts`, `POST .../ack`, `GET .../stats`, `POST .../resolve` · **Sơ đồ:** `Ảnh 3.7`, `Ảnh 3.16`, `Ảnh 4.20–4.21` |

*Bảng 3.21: Đặc tả Use Case UC-09 & UC-05 — Cảnh báo khẩn và phản hồi an toàn*

#### 3.4.10. UC-10a — Quản lý thiết bị, phòng cố định và in nhãn QR hàng loạt

Luồng quản trị hạ tầng cơ sở vật chất được đặc tả trong Bảng 3.22.

| Hạng mục | Nội dung đặc tả |
| --- | --- |
| **Ca sử dụng** | `UC-10a` — Quản lý thiết bị, danh mục 135 phòng và in nhãn QR |
| **Tác nhân** | Quản lý (`MANAGER`) |
| **Điều kiện trước** | `TĐK-0` với vai `MANAGER`; 135 phòng đã nạp cố định từ `rooms.data.ts` |
| **Điều kiện sau** | Thiết bị mới có mã `TB-<SLUG>-NN` duy nhất, sự kiện `equipment.created/updated` và nhãn QR sẵn sàng tải/in |
| **Luồng sự kiện chính** | 1. Quản lý mở `/admin/facilities`, xem danh sách thiết bị kèm thống kê `failures90d`, `openIncidents` và gợi ý thay thế tính từ sự cố thật.<br/>2. Khi thêm thiết bị (`POST /equipment` + `Idempotency-Key`), server khóa dòng phòng, cấp tự động mã `TB-<SLUG>-NN`, lưu `equipment`, ghi outbox và `audit_logs`.<br/>3. Khi sửa tên, đổi trạng thái hoặc chuyển phòng (`PATCH /equipment/:code`), client gửi kèm `expected{name, status, roomCode}` để chống ghi đè đồng thời; mã thiết bị được giữ nguyên khi chuyển phòng.<br/>4. Quản lý tải QR PNG từng phòng/thiết bị hoặc mở `/admin/facilities/print` chọn tầng/loại để in lưới A4 (3 × 5 nhãn/trang). |
| **Luồng sự kiện phụ** | 3a. Thiết bị đã bị người khác sửa (`expected` lệch) → `409 EQUIPMENT_CHANGED`.<br/>3b. Đổi trạng thái thiết bị đang có sự cố mở → `409 OPEN_INCIDENTS` (cần xác nhận `acknowledgeOpenIncidents: true`); chuyển phòng thiết bị đang có sự cố mở → `409 MOVE_BLOCKED`. |
| **Truy vết** | **Yêu cầu:** `FR-ROOM-04`, `05` · **Quy tắc:** `BR-04`, `BR-05`, `BR-10` · **API:** `GET/POST /equipment`, `PATCH /equipment/:code` · **Sơ đồ:** `Ảnh 3.7` |

*Bảng 3.22: Đặc tả Use Case UC-10a — Quản lý thiết bị và in nhãn QR*

#### 3.4.11. Ca sử dụng của sáu phân hệ mở rộng

Sáu phân hệ mở rộng (`FR-OUT-01..06`) dùng lại cơ chế xác thực, phân quyền, `Idempotency-Key` và *Transactional Outbox* của phân hệ lõi nên được đặc tả rút gọn trong Bảng 3.23; chúng không thuộc phạm vi đánh giá của RQ1–RQ3.

| Mã UC | Ca sử dụng | Tác nhân | Luồng chính | Quy tắc và nhánh lỗi | API |
| --- | --- | --- | --- | --- | --- |
| `UC-E1` | Đặt phòng / thiết bị | SV, GV gửi; `MANAGER` duyệt | Chọn phòng hoặc thiết bị, ngày, khung giờ, mục đích → `PENDING`; quản lý duyệt (`APPROVED`) hoặc từ chối kèm lý do; người đặt có thể hủy. | Khóa dòng phòng/thiết bị (`FOR UPDATE`) khi tạo và khi duyệt; trùng khung giờ đã duyệt → `409`; phòng/thiết bị đang có sự cố mở hoặc thiết bị không ở trạng thái `OK` → `422`. | `GET /bookings`, `GET /bookings/resources`, `POST /bookings`, `POST /bookings/:id/approve`, `/reject`, `/cancel` |
| `UC-E2` | Sự kiện và đăng ký | GV, `MANAGER` tạo; mọi người dùng đăng ký | Tạo sự kiện có sức chứa; người dùng đăng ký hoặc hủy; ban tổ chức check-in và xuất danh sách CSV. | Đủ sức chứa → vào `WAITLIST`; khi có người hủy, người chờ sớm nhất tự thăng hạng (`event.waitlist_promoted`). | `GET/POST /events`, `GET /events/:slug`, `POST/DELETE /events/:slug/register`, `POST /events/:slug/check-in`, `GET /events/:slug/export` |
| `UC-E3` | Điểm danh bằng QR | GV mở phiên; SV quét mã | GV mở phiên cho môn học và phòng; màn hình chiếu mã QR đổi mỗi 30 giây; SV quét để điểm danh; GV có thể điểm danh hộ, bật/tắt yêu cầu GPS (kèm tọa độ neo và bán kính) và kết thúc phiên. | Mã ký HMAC-SHA256 theo cửa sổ 30 giây (chấp nhận cửa sổ liền trước); mã hết hạn → `400`; phiên yêu cầu GPS mà thiếu tọa độ → `422 GPS_REQUIRED`, ngoài bán kính → `422 GPS_OUT_OF_RANGE`; phiên đã kết thúc → `409`; quét lại không tạo bản ghi trùng. | `POST /attendance/sessions`, `POST /attendance/sessions/:id/check-in`, `PATCH .../gps`, `POST .../end`, `GET /attendance/summary` |
| `UC-E4` | Đồ thất lạc | Mọi người dùng | Đăng tin nhặt được (`FOUND`) hoặc tìm đồ (`SEEKING`); khi trao trả, người đăng hoặc quản lý xác nhận đã trả. | Tạo tin bắt buộc `Idempotency-Key`; trạng thái `KEEPING`/`SEEKING` → `RETURNED`. | `GET/POST /lost-found`, `PATCH /lost-found/:id/resolve` |
| `UC-E5` | Bảo trì định kỳ | `MANAGER` lập kế hoạch; KTV thực hiện | Quản lý tạo kế hoạch theo chu kỳ cho nhóm thiết bị và công việc trong tuần; KTV cập nhật trạng thái công việc. Hệ thống đề xuất công việc cho thiết bị/phòng phát sinh ≥ 2 sự cố trong 90 ngày. | Đề xuất là thống kê từ bảng `incidents` (không gọi LLM) và chỉ thêm khi quản lý chọn. | `GET /maintenance`, `POST /maintenance/plans`, `POST /maintenance/tasks`, `PATCH /maintenance/tasks/:id` |
| `UC-E6` | Trợ lý AI khuôn viên | Mọi người dùng | Hỏi về phòng trống, sự kiện sắp tới, đồ thất lạc; trợ lý trả lời kèm dữ liệu thật và có thể tạo yêu cầu đặt phòng từ câu hỏi. | Gọi Gemini kèm ngữ cảnh truy vấn từ CSDL, quá 4 giây hoặc không có khóa API → trả lời bằng luật trên dữ liệu (`RULE_DB`). | `POST /assistant/chat` |

*Bảng 3.23: Tóm tắt ca sử dụng của sáu phân hệ mở rộng*

## 4. Phân tích chức năng và luồng dữ liệu

### 4.1. Danh sách chức năng và sơ đồ phân rã chức năng (BFD)

Các chức năng của hệ thống được gom thành 6 phân hệ rõ trách nhiệm như Bảng 3.24 để thuận tiện phân rã Use Case và ánh xạ sang các mô-đun NestJS ở Chương IV.

| Mã phân hệ | Tên phân hệ | Đối tượng dữ liệu chính | Mã UC phụ trách |
| --- | --- | --- | --- |
| `M1` | Tài khoản & Phân quyền | `User`, `Staff`, `AuditLog` | `UC-01`, `UC-10b` |
| `M2` | QR, Phòng & Thiết bị | `Room`, `Equipment`, `Incident` | `UC-02`, `UC-10a` |
| `M3` | Báo sự cố & Phân loại AI | `Incident`, `Category`, `IdempotencyKey`, `OutboxEvent` | `UC-03`, `UC-08` |
| `M4` | Điều phối & Vòng đời KTV | `Incident`, `Staff`, `IncidentStatusEvent`, `WorkReport` | `UC-04`, `UC-06`, `UC-07` |
| `M5` | Giám sát hạn xử lý & Chuyển cấp | `Incident`, `SlaPolicy`, `AppSetting`, `OutboxEvent` | `UC-11`, `UC-10b` |
| `M6` | Trao đổi, Cảnh báo khẩn & Quản trị | `Message`, `Alert`, `AlertAck`, `AuditLog`, `OutboxEvent` | `UC-04`, `UC-05`, `UC-09`, `UC-10b` |

*Bảng 3.24: Sáu phân hệ chức năng và ánh xạ sang ca sử dụng*

Mỗi phân hệ được phân rã tiếp thành các chức năng lá có thể kiểm chứng trực tiếp qua điểm cuối API hoặc màn hình ứng dụng. Danh sách 28 chức năng lá cùng tác nhân chính và yêu cầu chức năng liên quan được trình bày trong Bảng 3.25.

| Mã | Chức năng | Tác nhân chính | Yêu cầu liên quan |
| --- | --- | --- | --- |
| `M1.1` | Đăng nhập JWT và giới hạn tần suất | Mọi người dùng | `FR-AUTH-01`, `NFR-11` |
| `M1.2` | Khôi phục phiên và bảo vệ route | Mọi người dùng | `FR-AUTH-02`, `FR-AUTH-04` |
| `M1.3` | Quản lý tài khoản và khóa tức thời | Quản lý | `FR-AUTH-05`, `FR-AUTH-06` |
| `M1.4` | Tra cứu ma trận phân quyền RBAC | Quản lý | `FR-AUTH-03`, `FR-AUTH-06` |
| `M2.1` | Quét QR bằng camera / chọn ảnh và chuyển hướng | Mọi người dùng | `FR-ROOM-01` |
| `M2.2` | Xem thông tin 135 phòng và sơ đồ 8 tầng | Mọi người dùng | `FR-ROOM-02`, `FR-ROOM-03` |
| `M2.3` | Quản lý thiết bị và lịch sử hỏng 90 ngày | Quản lý | `FR-ROOM-04` |
| `M2.4` | Tải QR PNG và in nhãn A4 (3 × 5) | Quản lý | `FR-ROOM-05` |
| `M3.1` | Tạo sự cố kèm `Idempotency-Key` | Người báo | `FR-REP-01`, `02`, `05`, `06` |
| `M3.2` | Hàng đợi ngoại tuyến IndexedDB và Background Sync | Người báo | `FR-REP-03`, `FR-REP-04` |
| `M3.3` | Gộp báo cáo trùng trong 120 phút | Hệ thống | `FR-REP-07` |
| `M3.4` | Phân loại Gemini AI và luật dự phòng | Dịch vụ AI | `FR-AI-01`..`03` |
| `M3.5` | Duyệt / hiệu chỉnh phân loại và tính lại hạn xử lý | Quản lý | `FR-AI-04` |
| `M4.1` | Chấm điểm ứng viên theo 4 tiêu chí có trọng số | Quản lý | `FR-DIS-01`, `FR-DIS-03` |
| `M4.2` | Phân công và phân công lại KTV | Quản lý | `FR-DIS-02` |
| `M4.3` | Nhận việc và quét QR xác nhận có mặt | Kỹ thuật viên | `FR-LIFE-01`..`03`, `FR-LIFE-07` |
| `M4.4` | Tạm hoãn, trả việc và báo kết quả xử lý | Kỹ thuật viên | `FR-LIFE-07`, `FR-LIFE-08`, `FR-SLA-04` |
| `M4.5` | Nghiệm thu xác nhận và chấm 1–5 sao | Người báo | `FR-LIFE-05`, `FR-LIFE-06` |
| `M5.1` | Tính hạn xử lý và chế độ giờ làm việc | Hệ thống | `FR-SLA-01`, `FR-SLA-07` |
| `M5.2` | Nhắc mốc 75 % và đặt `OVERDUE` (hai lớp) | Bộ giám sát hạn xử lý | `FR-SLA-02`, `03`, `05` |
| `M5.3` | Chuyển cấp tự động bậc 1 và bậc 2 | Bộ giám sát hạn xử lý | `FR-SLA-03` |
| `M5.4` | Chuyển cấp thủ công bắt buộc lý do | Quản lý | `FR-SLA-08` |
| `M5.5` | Cấu hình hạn xử lý và danh mục sự cố | Quản lý | `FR-SLA-06`, `FR-ADM-05` |
| `M6.1` | Chat theo sự cố và màn hình Tin nhắn | Người liên quan | `FR-CHAT-01`..`04` |
| `M6.2` | Thông báo theo khu vực / khoa / lớp / cá nhân | Quản lý | `FR-ALERT-01`, `FR-ALERT-06` |
| `M6.3` | Cảnh báo khẩn và xác nhận an toàn realtime | Quản lý, mọi người nhận | `FR-ALERT-02`..`05` |
| `M6.4` | Dashboard thống kê và xuất CSV sự cố | Quản lý | `FR-ADM-01`, `FR-ADM-02`, `FR-AI-05` |
| `M6.5` | Nhật ký `audit_logs` và chuỗi `outbox_events` | Quản lý | `FR-ADM-03`, `FR-ADM-04` |

*Bảng 3.25: Danh sách 28 chức năng lá theo 6 phân hệ*

Để nhìn rõ cấu trúc nghiệp vụ trước khi đi vào từng ca sử dụng, Ảnh 3.8 phân rã toàn bộ phạm vi lõi của hệ thống thành 6 phân hệ (`M1`–`M6`) và 28 chức năng lá tương ứng trực tiếp với các điểm cuối API và màn hình ứng dụng.

![Ảnh 3.8: Sơ đồ phân rã chức năng tổng quan (BFD) theo 6 phân hệ](diagrams/svg/dia-02-bfd.svg)

*Ảnh 3.8: Sơ đồ phân rã chức năng tổng quan (BFD) theo 6 phân hệ*

### 4.2. Đặc tả chức năng chi tiết theo mô hình IPO (Input – Process – Output)

Mô hình IPO mô tả mỗi chức năng trọng tâm qua ba thành phần: dữ liệu đầu vào, các bước xử lý (bao gồm kiểm tra nghiệp vụ và giao dịch) và kết quả đầu ra (bao gồm cả các mã lỗi). Bảng 3.26 đặc tả nhóm chức năng của người báo và kỹ thuật viên; Bảng 3.27 đặc tả nhóm chức năng của quản lý và các tác nhân tự động.

| Chức năng | Đầu vào (Input) | Xử lý (Process) | Đầu ra (Output) |
| --- | --- | --- | --- |
| `M1.1` Đăng nhập | `email`, `password`; địa chỉ IP | (1) Kiểm tra bộ đếm `rl:login:(IP, email)` ≤ 5 lần sai / 15 phút; (2) tìm tài khoản theo email; (3) `bcrypt.compare` (dùng `DUMMY_HASH` khi không có email để giữ thời gian ổn định); (4) kiểm tra `active`; (5) xóa bộ đếm sai, ký JWT HS256 hạn 8 giờ | `200 { token, user }`; `401` thông báo chung; `429` kèm `Retry-After` |
| `M3.1` Tạo sự cố | Header `Idempotency-Key` (8–64 ký tự), `title`, `description`, `roomCode`, `equipmentCode?`, `categoryHint?`, `photos` (0–10); JWT | (1) Kiểm tra Zod và giới hạn 10 sự cố / 10 phút; (2) mở transaction: chèn khóa vào `idempotency_keys` (`ON CONFLICT DO NOTHING`), khóa dòng phòng `FOR UPDATE`; (3) kiểm tra phòng/thiết bị; (4) tìm sự cố trùng còn mở trong 120 phút; (5) nếu không trùng: phân loại theo luật, tính hạn xử lý, cấp mã `SC-xxxx`, ghi `incidents`, `incident_status_events`, `messages`, `outbox_events`, `audit_logs`; (6) `COMMIT` | `201 { id, duplicate: false, merged: false, incident }`; `200 { duplicate: true }` khi gửi lặp; `200 { merged: true }` khi gộp; `400`, `409`, `422`, `429` |
| `M3.2` Hàng đợi ngoại tuyến | Dữ liệu biểu mẫu và khóa `idempotencyKey` sinh bằng `crypto.randomUUID()`; trạng thái mạng | (1) Mất mạng hoặc `fetch` lỗi → ghi bản ghi vào kho `queue` của IndexedDB; (2) đăng ký Background Sync `report-queue`; (3) khi có mạng, Service Worker hoặc `flushQueue()` gửi lại cùng khóa; (4) nhận mã sự cố → `markSent` | Bản ghi chuyển sang kho `sent` kèm mã `SC-xxxx`; giao diện hiển thị trạng thái “Đã lưu vào hàng đợi” / “Đã gửi” |
| `M4.3` Nhận việc, quét QR có mặt | Mã sự cố; `to = ACCEPTED` hoặc `IN_PROGRESS`; `version`; `presence.qr` | (1) Khóa dòng sự cố, so khớp `version`; (2) `checkTransition(from, to, role, isOwner)`; (3) với `IN_PROGRESS`: `verifyPresence(qr, room, roomEquip)`; (4) cập nhật trạng thái, `version + 1`, ghi lịch sử kèm `meta.presence`, outbox, audit | Sự cố ở trạng thái mới; `409` (lệch phiên bản / sai thứ tự); `403` (sai tác nhân); `422 PRESENCE_REQUIRED / QR_INVALID / WRONG_ROOM` |
| `M4.4` Tạm hoãn, trả việc, báo kết quả | `to = AWAITING_CONFIRMATION`, `ON_HOLD` hoặc `NEW`; `version`; `note`; `report { materials[], photos, workMin }` | (1) `checkReport`: ghi chú/lý do ≥ 5 ký tự, đã khắc phục cần ≥ 1 ảnh; (2) ghi dòng `work_reports`; (3) `ON_HOLD` ghi `sla_paused_at`; trả việc về `NEW` xóa `assignee_id`; (4) outbox `incident.status_changed` | Trạng thái mới và báo cáo xử lý; `422 REPORT_INCOMPLETE` |
| `M4.5` Nghiệm thu, chấm sao | `to = RESOLVED` hoặc `IN_PROGRESS`, `version`; điểm `rating` 1–5 | (1) Chỉ người báo đầu hoặc quản lý được xác nhận; (2) cập nhật `resolved_at` hoặc mở lại xử lý; (3) chỉ chấm sao khi `RESOLVED`; ghi audit | Sự cố `RESOLVED` / `IN_PROGRESS`; sự kiện `incident.status_changed`, `incident.rated`; `403` với người theo dõi |

*Bảng 3.26: Đặc tả IPO các chức năng của người báo và kỹ thuật viên*

| Chức năng | Đầu vào (Input) | Xử lý (Process) | Đầu ra (Output) |
| --- | --- | --- | --- |
| `M1.3` Quản lý tài khoản | `name`, `email`, `role`, `unit` (KTV kèm tổ, kỹ năng, tầng), `Idempotency-Key`; hoặc `active` khi khóa/mở | (1) Kiểm tra email duy nhất; (2) sinh mật khẩu tạm, băm bcrypt, ghi `users` (và `staff`); (3) khi khóa: chặn tự khóa và chặn khóa KTV còn việc mở; (4) outbox `user.created` / `user.updated` | `201` kèm mật khẩu tạm hiển thị một lần; `409 EMAIL_TAKEN / SELF_LOCK / OPEN_TASKS`; relay ngắt socket người bị khóa |
| `M3.4` Phân loại AI | Sự kiện `incident.created`; mô tả và danh sách danh mục | (1) Gọi Gemini với giới hạn 3 giây; (2) kiểm tra JSON bằng Zod; (3) nếu hợp lệ và chưa được duyệt tay: cập nhật danh mục, ưu tiên, độ tin cậy, ghi chú, gợi ý, tính lại hạn xử lý; (4) nếu lỗi: giữ `RULE_FALLBACK` | Sự kiện `incident.classified`; hoặc bản ghi `audit_logs` (`ai.classify`) ghi lý do rơi về luật |
| `M4.1`–`M4.2` Điều phối | Mã sự cố; danh sách KTV trong ca (kỹ năng, `capacity`, tầng, tốc độ) và số việc mở; `staffId` khi phân công | (1) `scoreCandidates` tính 4 thành phần và điểm tổng, sắp giảm dần; (2) khi phân công: khóa dòng, kiểm tra trạng thái thuộc `ASSIGNABLE` và KTV trong ca; (3) `ASSIGNED`, `version + 1`, lịch sử kèm điểm, outbox `incident.assigned` (kèm `previousAssigneeId`) | Bảng xếp hạng ứng viên; sự cố `ASSIGNED`; `409`, `422` |
| `M5.2`–`M5.3` Giám sát hạn xử lý | Trạng thái sự cố (`status`, `created_at`, `sla_deadline`, `sla_warned_at`, `escalation_level`), thời điểm hiện tại; job BullMQ hoặc vòng quét | (1) Khóa dòng; (2) `dueStep(state, now)` trả `warn`, `breach`, `escalate` hoặc rỗng; (3) áp dụng bước tương ứng trong cùng transaction | `sla_warned_at` + `incident.sla_warning`; `OVERDUE` + bậc ≥ 1; bậc 2 + `incident.escalated`; hoặc không thay đổi |
| `M6.3` Cảnh báo khẩn | `kind = EMERGENCY`, `level`, phạm vi/đối tượng, `title`, `body`, `confirm = true`, `Idempotency-Key`; phản hồi `SEEN/SAFE/HELP` | (1) `resolveAudience` xác định người nhận; (2) transaction ghi `alerts` (`confirmed_by`, `audience_ids`, `recipients`), outbox `alert.emergency`, audit; (3) relay đẩy realtime; (4) upsert `alert_acks`, `SEEN` không ghi đè `SAFE/HELP` | Banner và trang `/emergency` ở người nhận; thống kê đã gửi / đã xem / an toàn / cần hỗ trợ; `400` khi thiếu xác nhận |

*Bảng 3.27: Đặc tả IPO các chức năng của quản lý và tác nhân tự động*

### 4.3. Ma trận phân quyền và ma trận Đối tượng – Chức năng (CRUD)

Hệ thống áp dụng kiểm soát truy cập hai tầng kết hợp giữa **RBAC** (dựa trên vai trò `@Roles`) và **ABAC** (dựa trên quan hệ sở hữu/liên quan tới từng sự cố: người báo đầu `reporter_id`, người báo trùng đã gộp `follower_ids`, kỹ thuật viên được giao `assignee_id`). Để chống rò rỉ thông tin về sự tồn tại của sự cố, người dùng không liên quan khi gọi vào mã sự cố của người khác sẽ nhận mã lỗi `404 Not Found` thay vì `403 Forbidden`. Ma trận phân quyền tổng hợp được trình bày trong Bảng 3.28.

| Nhóm chức năng | Sinh viên (`STUDENT`) | Giảng viên (`LECTURER`) | Kỹ thuật viên (`TECHNICIAN`) | Quản lý (`MANAGER`) |
| --- | :-: | :-: | :-: | :-: |
| Xem thông tin phòng, thiết bị, sơ đồ 8 tầng (công khai) | Có | Có | Có | Có |
| Tạo báo sự cố mới (`POST /incidents`) | Có | Có | Có | Có |
| Xem chi tiết & nhắn tin trong sự cố | Người báo / theo dõi | Người báo / theo dõi | Người được giao / báo | Có (tất cả) |
| Xác nhận hoàn thành (`RESOLVED`), trả lại & chấm sao | Chỉ người báo đầu | Chỉ người báo đầu | — | Có (xác nhận hộ) |
| Nhận việc, quét QR có mặt, báo kết quả / tạm hoãn / trả việc | — | — | Có (sự cố được giao) | Có (tiếp tục hộ) |
| Duyệt/sửa phân loại AI, chấm điểm & phân công KTV | — | — | — | Có |
| Chuyển cấp thủ công (`POST /incidents/:id/escalate`) | — | — | — | Có |
| Nhận thông báo/cảnh báo khẩn & phản hồi `SEEN`/`SAFE`/`HELP` | Có | Có | Có | Có |
| Phát thông báo khu vực, phát & kết thúc cảnh báo khẩn | — | — | — | Có |
| Quản lý thiết bị, in QR, cấu hình hạn xử lý/danh mục, tài khoản, Dashboard, nhật ký | — | — | — | Có |

*Bảng 3.28: Ma trận phân quyền theo vai trò và quan hệ với sự cố*

Bảng 3.29 đối chiếu thao tác tạo (`C`), đọc (`R`), cập nhật (`U`) và xóa (`D`) của các phân hệ chức năng lên 26 bảng dữ liệu. Điểm đáng chú ý là hệ thống **không thực hiện xóa cứng (`D`)** trên mọi bảng nghiệp vụ (`users`, `rooms`, `equipment`, `incidents`, `incident_status_events`, `work_reports`, `messages`, `audit_logs`, `outbox_events` và chín bảng phân hệ mở rộng) nhằm bảo toàn trọn vẹn dấu vết kiểm toán và lịch sử bảo trì cơ sở vật chất; hủy đơn, hủy đăng ký hay kết thúc phiên đều là đổi trạng thái. Ngoại lệ duy nhất là `push_subscriptions` – bản ghi kỹ thuật bị xóa khi người dùng hủy đăng ký hoặc khi dịch vụ đẩy báo endpoint không còn hiệu lực.

| Bảng dữ liệu | Tạo (`C`) | Đọc (`R`) | Cập nhật (`U`) | Xóa (`D`) | Ghi chú bảo toàn |
| --- | --- | --- | --- | :-: | --- |
| `users` / `staff` | `UC-10b` | Mọi UC (`AuthGuard`), `UC-07` | `UC-10b` (`active`) | — | Khóa bằng `active = false`, không xóa bản ghi. |
| `rooms` | Seed cố định | `UC-02`, `UC-03`, `UC-07`, `UC-10a` | — | — | 135 phòng cố định đồng bộ với `floorplan.ts`. |
| `equipment` | `UC-10a` | `UC-02`, `UC-03`, `UC-06`, `UC-10a` | `UC-10a` (tên, phòng, trạng thái) | — | Giữ nguyên `code` khi chuyển phòng. |
| `categories` / `sla_policies` / `app_settings` | Seed | `UC-03`, `UC-08`, `UC-11`, `UC-10b` | `UC-10b` | — | Mã danh mục cố định; cấu hình hạn xử lý chỉ áp sự cố mới. |
| `incidents` | `UC-03` | `UC-02`..`UC-11` | `UC-03` (gộp), `UC-04`, `UC-06`, `UC-07`, `UC-08`, `UC-11` | — | Mọi thay đổi đi qua `version + 1` hoặc `FOR UPDATE`. |
| `incident_status_events` / `work_reports` / `messages` | `UC-03`, `UC-04`, `UC-06`, `UC-07`, `UC-11` | `UC-04`, `UC-06`, `UC-10b` | — | — | Bất biến (append-only). |
| `alerts` / `alert_acks` | `UC-09`, `UC-05` | `UC-05`, `UC-09` | `UC-09` (`resolved_at`), `UC-05` (upsert `ack`) | — | `SEEN` không ghi đè `SAFE`/`HELP`. |
| `idempotency_keys` | `UC-03`, `UC-09`, `UC-10a`, `UC-10b` | `UC-03`, `UC-09`, `UC-10a`, `UC-10b` | — | — | Khóa chính ngăn trùng lặp giao dịch. |
| `outbox_events` / `audit_logs` | Mọi giao dịch ghi | `OutboxRelay`, `sync`, `UC-10b` | `OutboxRelay` (`published_at`, `attempts`) | — | `audit_logs` bất biến hoàn toàn. |
| `push_subscriptions` | Bật thông báo đẩy (hồ sơ) | `OutboxRelay` (`onPublished`) | Đăng ký lại cùng endpoint | Hủy đăng ký; endpoint hết hiệu lực | Bản ghi kỹ thuật, không mang dữ liệu nghiệp vụ. |
| `bookings` | `UC-E1`, `UC-E6` | `UC-E1`, `UC-E6`, `UC-10b` (tỷ lệ khai thác) | `UC-E1` (duyệt, từ chối, hủy) | — | Khóa dòng tài nguyên khi duyệt để chặn trùng khung giờ. |
| `maintenance_plans` / `maintenance_tasks` | `UC-E5` | `UC-E5` | `UC-E5` (tiến độ, trạng thái) | — | Gợi ý công việc đọc lịch sử `incidents` 90 ngày. |
| `events` / `event_registrations` | `UC-E2` | `UC-E2`, `UC-E6` | `UC-E2` (hủy, đôn hạng, check-in) | — | Hủy đăng ký chỉ đổi trạng thái `CANCELLED`. |
| `attendance_sessions` / `attendance_records` | `UC-E3` | `UC-E3` | `UC-E3` (GPS, kết thúc phiên, điểm danh thủ công) | — | Mỗi sinh viên tối đa một bản ghi mỗi buổi (khóa ghép). |
| `lost_found_items` | `UC-E4` | `UC-E4`, `UC-E6` | `UC-E4` (đã trả) | — | Giữ tin đã trả để tra cứu. |
| `device_loans` | Mượn thiết bị giảng dạy | Mượn thiết bị giảng dạy | — | — | Phiếu độc lập, chưa có luồng duyệt. |

*Bảng 3.29: Ma trận CRUD giữa 26 bảng cơ sở dữ liệu và các ca sử dụng*

## 5. Mô hình hóa quy trình nghiệp vụ

### 5.1. Sơ đồ hoạt động (Activity Diagram)

Để trực quan hóa các nhánh điều kiện, vòng lặp ngoại lệ và phân tách trách nhiệm giữa người dùng, giao diện PWA, dịch vụ backend và cơ sở dữ liệu, mục này trình bày 8 sơ đồ hoạt động (Activity Diagram) 4 làn cho các luồng có logic tính toán và rẽ nhánh phức tạp nhất của hệ thống.

**Luồng đăng nhập, giới hạn tần suất và thiết lập phiên Socket.IO:** Ảnh 3.9 thể hiện hai lớp kiểm soát trước khi cấp quyền: giới hạn 5 lần sai trong 15 phút trên Redis và xác thực bcrypt ổn định thời gian trên PostgreSQL, tiếp nối bằng bước bắt tay Socket.IO và gọi `sync(afterId)`.

![Ảnh 3.9: Sơ đồ hoạt động — Đăng nhập, giới hạn tần suất và phiên Socket.IO](diagrams/svg/dia-09-act-auth.svg)

*Ảnh 3.9: Sơ đồ hoạt động — Đăng nhập, giới hạn tần suất và phiên Socket.IO*

**Luồng báo sự cố qua QR, hàng đợi ngoại tuyến và gộp trùng:** Ảnh 3.10 mô tả đầy đủ ba nhánh rẽ quan trọng nhất của RQ1: rẽ vào hàng đợi IndexedDB khi mất mạng, rẽ trả về `duplicate = true` khi trùng `Idempotency-Key`, và rẽ gộp `follower_ids` khi phát hiện sự cố trùng còn mở trong 120 phút dưới khóa dòng phòng.

![Ảnh 3.10: Sơ đồ hoạt động — Báo sự cố qua QR, hàng đợi offline và gộp trùng](diagrams/svg/dia-10-act-report.svg)

*Ảnh 3.10: Sơ đồ hoạt động — Báo sự cố qua QR, hàng đợi offline và gộp trùng*

**Luồng phân loại AI bất đồng bộ và duyệt phân loại:** Ảnh 3.11 làm rõ ranh giới giữa tự động hóa và kiểm duyệt của con người: kết quả Gemini chỉ được áp dụng khi trả kịp trong 3 giây, hợp lệ schema Zod và quản lý chưa duyệt thủ công; mọi lần lỗi đều rơi về `RULE_FALLBACK` có ghi nhật ký.

![Ảnh 3.11: Sơ đồ hoạt động — Phân loại AI bất đồng bộ và duyệt phân loại](diagrams/svg/dia-11-act-ai-classify.svg)

*Ảnh 3.11: Sơ đồ hoạt động — Phân loại AI bất đồng bộ và duyệt phân loại*

**Luồng điều phối chấm điểm đa tiêu chí và phân công KTV:** Ảnh 3.12 minh họa hai pha đọc – ghi tách biệt: pha tính bảng điểm ứng viên từ tập KTV trong ca và pha phân công có khóa dòng `FOR UPDATE`, bảo vệ bằng kiểm tra `ASSIGNABLE` và phát `incident.assigned`.

![Ảnh 3.12: Sơ đồ hoạt động — Điều phối chấm điểm đa tiêu chí và phân công KTV](diagrams/svg/dia-12-act-dispatch.svg)

*Ảnh 3.12: Sơ đồ hoạt động — Điều phối chấm điểm đa tiêu chí và phân công KTV*

**Luồng KTV nhận việc, quét QR có mặt và báo kết quả:** Ảnh 3.13 thể hiện hai cổng kiểm tra nghiệp vụ bắt buộc tại hiện trường (`verifyPresence` cho mã QR đúng phòng và `checkReport` cho báo cáo hoàn thành/tạm hoãn/trả việc) song hành với khóa lạc quan `version`.

![Ảnh 3.13: Sơ đồ hoạt động — KTV nhận việc, quét QR có mặt và báo kết quả](diagrams/svg/dia-13-act-tech-handle.svg)

*Ảnh 3.13: Sơ đồ hoạt động — KTV nhận việc, quét QR có mặt và báo kết quả*

**Luồng người báo nghiệm thu xác nhận, trả lại và chấm sao:** Ảnh 3.14 phân tách rõ quyền của người báo đầu (được xác nhận `RESOLVED`, trả lại `IN_PROGRESS` và đánh giá 1–5 sao) so với người theo dõi gộp trùng (bị chặn bằng 403).

![Ảnh 3.14: Sơ đồ hoạt động — Người báo nghiệm thu xác nhận, trả lại và chấm sao](diagrams/svg/dia-14-act-confirm-rate.svg)

*Ảnh 3.14: Sơ đồ hoạt động — Người báo nghiệm thu xác nhận, trả lại và chấm sao*

**Luồng giám sát hạn xử lý hai lớp, quá hạn và chuyển cấp:** Ảnh 3.15 cho thấy cả hai nguồn kích hoạt tự động (BullMQ và vòng quét Sweep 60 s) lẫn kích hoạt thủ công đều hội tụ qua cùng giao dịch khóa dòng và hàm kiểm tra lũy đẳng `dueStep`, loại bỏ mọi tác dụng phụ khi chạy lặp.

![Ảnh 3.15: Sơ đồ hoạt động — Giám sát hạn xử lý hai lớp, quá hạn và chuyển cấp](diagrams/svg/dia-15-act-sla.svg)

*Ảnh 3.15: Sơ đồ hoạt động — Giám sát hạn xử lý hai lớp, quá hạn và chuyển cấp*

**Luồng phát cảnh báo khẩn theo đối tượng và xác nhận an toàn:** Ảnh 3.16 minh họa trình tự bắt buộc xem trước đối tượng, xác nhận `confirm = true` (có nhánh hủy an toàn), phát realtime qua outbox, ghi nhận `SEEN`/`SAFE`/`HELP` không ghi đè ngược và kết thúc cảnh báo.

![Ảnh 3.16: Sơ đồ hoạt động — Phát cảnh báo khẩn và xác nhận an toàn](diagrams/svg/dia-16-act-emergency.svg)

*Ảnh 3.16: Sơ đồ hoạt động — Phát cảnh báo khẩn và xác nhận an toàn*

### 5.2. Sơ đồ trạng thái (State Diagram)

Ba sơ đồ trạng thái (UML State Machine Diagram) mô tả chính xác quy tắc chuyển trạng thái của các đối tượng trọng tâm trong hệ thống.

**Vòng đời sự cố (`Incident`):** Ảnh 3.17 mô tả máy trạng thái 8 trạng thái cài đặt tại `apps/api/src/domain/lifecycle.ts`. Tập trạng thái cho phép phân công là `ASSIGNABLE = {NEW, ASSIGNED, ACCEPTED, OVERDUE}`. Chuyển sang `IN_PROGRESS` bởi KTV bắt buộc vượt qua `verifyPresence` (QR đúng phòng); chuyển sang `AWAITING_CONFIRMATION`, `ON_HOLD` hoặc trả việc về `NEW` bắt buộc vượt qua `checkReport`; chuyển sang `OVERDUE` chỉ do `Bộ giám sát hạn xử lý` thực hiện.

![Ảnh 3.17: Sơ đồ trạng thái vòng đời sự cố (8 trạng thái)](diagrams/svg/dia-26-state-incident.svg)

*Ảnh 3.17: Sơ đồ trạng thái vòng đời sự cố (8 trạng thái)*

**Phiên làm việc và kết nối Socket.IO phía Client:** Ảnh 3.18 thể hiện vòng đời kết nối phía trình duyệt: khi mất mạng tạm thời, client không bị đăng xuất mà chuyển sang trạng thái chờ kết nối lại trong khi giữ nguyên JWT và `lastEventId`; ngay khi nhận `ready`, client đi qua trạng thái `Syncing` để bù sự kiện rồi mới trở lại trực tuyến bình thường. Ngược lại, mọi tín hiệu `auth_error` (token hết hạn hoặc bị khóa tài khoản) hoặc HTTP 401 đều gọi chung `expireSession()` đưa ngay về màn đăng nhập.

![Ảnh 3.18: Sơ đồ trạng thái phiên làm việc và kết nối Socket.IO phía Client](diagrams/svg/dia-27-state-client-socket.svg)

*Ảnh 3.18: Sơ đồ trạng thái phiên làm việc và kết nối Socket.IO phía Client*

**Hàng đợi ngoại tuyến IndexedDB và bản ghi Outbox:** Ảnh 3.19 song hành hai vòng đời dữ liệu lõi của RQ1 — vòng đời bản ghi báo cáo trong IndexedDB (tự quay lại `Queued` khi gặp lỗi mạng, cắt phản hồi hoặc mã `429` và chỉ chuyển sang `Sent` khi có xác nhận `SC-xxxx`) và vòng đời bản ghi trong bảng `outbox_events` (từ `Pending` qua khóa `SKIP LOCKED` tới `Published`).

![Ảnh 3.19: Sơ đồ trạng thái hàng đợi ngoại tuyến IndexedDB và sự kiện Outbox](diagrams/svg/dia-28-state-offline-outbox.svg)

*Ảnh 3.19: Sơ đồ trạng thái hàng đợi ngoại tuyến IndexedDB và sự kiện Outbox*

## 6. Tổng kết chương

Chương III đã mô tả môi trường áp dụng gồm 135 phòng trên 8 tầng của tòa nhà chính, xây dựng kịch bản tham chiếu cho quy trình xử lý sự cố thủ công và phân tích năm nhóm vấn đề, từ đó đề xuất giải pháp và xác lập phạm vi hệ thống. Phần phân tích yêu cầu đã chuẩn hóa 12 quy tắc nghiệp vụ, 63 yêu cầu chức năng của phân hệ lõi cùng 6 yêu cầu của phân hệ mở rộng, 17 yêu cầu phi chức năng có ngưỡng đo và 7 ràng buộc. Bốn nhóm tác nhân người dùng và hai tác nhân tự động được mô hình hóa qua một sơ đồ Use Case tổng quát, năm sơ đồ phân rã và mười đặc tả ca sử dụng chi tiết; 28 chức năng lá được phân rã theo BFD, các chức năng trọng tâm được đặc tả theo mô hình IPO, quyền truy cập và thao tác dữ liệu được tổng hợp trong ma trận phân quyền và ma trận CRUD. Tám sơ đồ hoạt động và ba sơ đồ trạng thái đã làm rõ các nhánh rẽ, ngoại lệ và vòng đời của đối tượng trọng tâm. Đây là đầu vào trực tiếp cho thiết kế kiến trúc, tương tác, dữ liệu và giao diện ở Chương IV.

---

<div style="page-break-before: always;"></div>

# CHƯƠNG IV: THIẾT KẾ HỆ THỐNG

Chương này trình bày thiết kế kiến trúc tổng thể và từng tầng của hệ thống, thiết kế tương tác bằng sơ đồ tuần tự, thiết kế mô hình lớp, thiết kế cơ sở dữ liệu 26 bảng (ERD, mô hình quan hệ, chuẩn hóa và ràng buộc toàn vẹn), thiết kế giao tiếp dịch vụ (REST API, Socket.IO) cùng cơ chế bảo mật, thiết kế giao diện người dùng (nguyên tắc, sơ đồ điều hướng, wireframe) và thiết kế triển khai. Toàn bộ thiết kế được đối chiếu trực tiếp với mã nguồn thực tế trong `apps/api` và `apps/web`.

## 1. Thiết kế kiến trúc hệ thống

### 1.1. Kiến trúc tổng thể

Hệ thống áp dụng kiến trúc khách – chủ (client–server) ba tầng kết hợp hướng sự kiện. **Tầng trình diễn** là một ứng dụng Next.js 16 duy nhất phục vụ cả giao diện di động (PWA) cho người báo, kỹ thuật viên và giao diện quản trị trên máy tính. **Tầng ứng dụng** là dịch vụ NestJS 12 cung cấp REST API, cổng Socket.IO, bộ chuyển tiếp outbox, Bộ giám sát hạn xử lý và mô-đun AI. **Tầng dữ liệu** gồm PostgreSQL 16 (nguồn sự thật duy nhất, kể cả hàng đợi sự kiện `outbox_events`) và Redis 7 (hàng đợi trễ BullMQ và bộ đếm giới hạn tần suất); Gemini API là dịch vụ ngoài, chỉ được gọi bất đồng bộ. Hai ứng dụng được quản lý chung trong một monorepo và giao tiếp qua REST JSON (kèm JWT, `Idempotency-Key`) và WebSocket. Chi tiết các thành phần và giao diện giữa chúng được trình bày ở mục 1.4.

Mọi mô-đun trong hệ thống tuân thủ nghiêm ngặt năm nguyên tắc kiến trúc tổng hợp trong Bảng 4.1 nhằm bảo đảm tính nguyên tử, khả năng kiểm thử độc lập và ngăn lỗi ghi kép (*dual-write*).

| Mã | Nguyên tắc kiến trúc | Cách áp dụng trực tiếp trong mã nguồn |
| :-: | --- | --- |
| `P1` | Không phát Socket.IO trực tiếp từ tầng service | Các service chỉ gọi `emit(tx, type, aggregateId, payload)` để ghi bản ghi vào bảng `outbox_events`; duy nhất `OutboxRelay` chịu trách nhiệm đẩy sự kiện tới `EventsGateway`. |
| `P2` | Nguyên tử hóa nghiệp vụ – lịch sử – outbox – kiểm toán | Mọi thao tác ghi đều nằm trong một khối `db.transaction(async (tx) => ...)`, bảo đảm bảng nghiệp vụ, `incident_status_events`, `messages`, `outbox_events` và `audit_logs` hoặc cùng commit hoặc cùng rollback. |
| `P3` | Mọi bước có khả năng chạy lặp đều phải lũy đẳng | Tạo tài nguyên dùng `Idempotency-Key`; đổi trạng thái dùng `version` + `FOR UPDATE`; bước hạn xử lý tính lại `dueStep` dưới khóa dòng; chuyển cấp thủ công kiểm tra `expectedLevel`. |
| `P4` | Tách logic nghiệp vụ thuần vào `apps/api/src/domain/` | 9 tệp hàm thuần (`lifecycle`, `dispatch`, `sla`, `classify`, `presence`, `dedupe`, `audience`, `labels`, `geo`) không phụ thuộc PostgreSQL/Redis, cho phép kiểm thử đơn vị nhanh và tái sử dụng trực tiếp trong mô phỏng RQ3. |
| `P5` | Một bộ nhớ đệm giao diện duy nhất (Zustand) | Các màn hình của phân hệ sự cố đọc trạng thái từ `lib/store.ts` mà không phụ thuộc việc hệ thống đang chạy ở chế độ dữ liệu giả lập (demo) hay nối API thật. |

*Bảng 4.1: Năm nguyên tắc kiến trúc cốt lõi của DAU Smart Campus*

### 1.2. Kiến trúc tầng giao diện (Frontend / Client)

Ứng dụng web dùng App Router của Next.js 16 với 45 route (Phụ lục B). Mỗi route gồm một tệp `page.tsx` là server component mỏng và một tệp `*-view.tsx` chạy phía client chứa logic giao diện; các thành phần dùng chung đặt trong `components/` (`ui/`, `mobile/`, `web/`, `admin/`), còn logic dữ liệu đặt trong `lib/`: `store.ts` (Zustand – bộ nhớ trạng thái duy nhất), `api.ts` (gọi REST, chuẩn hóa dữ liệu, quản lý phiên), `remote.ts` (ánh xạ action sang API), `realtime.ts` (Socket.IO và bù sự kiện), `offline-queue.ts` (hàng đợi IndexedDB) và `public/sw.js` (Service Worker). Giao diện di động dùng khung rộng tối đa 430 px với thanh điều hướng dưới; từ 1024 px trở lên, màn hình người báo tự chuyển sang bố cục web nhiều cột, còn cổng Quản trị dùng thanh menu trái.

#### 1.2.1. Hai chế độ vận hành của ứng dụng web

Nhằm thuận tiện cho cả việc trình diễn độc lập không cần máy chủ lẫn vận hành thật kết nối backend, ứng dụng web hỗ trợ hai chế độ cấu hình thông qua biến môi trường `NEXT_PUBLIC_API_URL` như minh họa trong Ảnh 4.1. Khi không đặt biến này, các action trong Zustand cập nhật dữ liệu giả lập (`mock-data.ts`) với cùng bộ luật nghiệp vụ; khi đặt `NEXT_PUBLIC_API_URL`, các action đi qua `lib/remote.ts` gọi REST API, đồng thời nhận sự kiện thời gian thực từ `lib/realtime.ts` để cập nhật đồng bộ bộ nhớ đệm và thông báo cá nhân.

![Ảnh 4.1: Kiến trúc phía Web hai chế độ vận hành (Demo và API)](diagrams/svg/dia-34-web-modes.svg)

*Ảnh 4.1: Kiến trúc phía Web hai chế độ vận hành (Demo và API)*

#### 1.2.2. Hàng đợi ngoại tuyến IndexedDB, Service Worker và `Idempotency-Key`

Khi người dùng bấm gửi báo cáo trên `/report/[target]`, client sinh khóa `key = crypto.randomUUID()` ngay từ đầu. Nếu thiết bị đang ngoại tuyến (`navigator.onLine === false`) hoặc cuộc gọi `fetch` phát sinh ngoại lệ mạng (`TypeError`), báo cáo được đẩy vào kho `queue` trong cơ sở dữ liệu IndexedDB (`lib/offline-queue.ts`) cùng khóa `key`, đồng thời đăng ký thẻ đồng bộ nền `report-queue` với Service Worker (`public/sw.js`). Khi có mạng trở lại, Service Worker (hoặc hàm `flushQueue()` lúc mở lại ứng dụng trên các trình duyệt chưa hỗ trợ Background Sync) gửi lần lượt các bản ghi kèm chính header `Idempotency-Key: <key>` ban đầu. Trường hợp phản hồi HTTP bị cắt giữa đường sau khi server đã commit, client gửi lại cùng khóa và nhận mã `200 OK { duplicate: true }` kèm mã `SC-xxxx` đã tạo, chuyển bản ghi sang kho `sent`. Nếu máy chủ trả `429 RATE_LIMITED`, hàng đợi giữ lại bản ghi để gửi ở lượt kế tiếp.

### 1.3. Kiến trúc tầng xử lý nghiệp vụ (Backend / Server)

#### 1.3.1. Tổ chức mô-đun NestJS và tầng miền thuần

Dịch vụ backend viết bằng NestJS 12 ở chế độ ESM, tổ chức theo mô-đun nghiệp vụ trong `apps/api/src/`: `auth` (đăng nhập, `AuthGuard` toàn cục, giới hạn tần suất), `incidents` (vòng đời sự cố, điều phối, chat, phân loại), `rooms` (phòng và thiết bị), `alerts` (thông báo, cảnh báo khẩn), `admin` (thống kê, cấu hình hạn xử lý/danh mục, tài khoản, nhật ký), `ai` (phân loại Gemini và luật dự phòng), `sla` (Bộ giám sát hạn xử lý), `realtime` (`OutboxRelay`, `EventsGateway`) và `health`. Lược đồ dữ liệu khai báo tại `db/schema.ts` bằng Drizzle ORM. Toàn bộ logic nghiệp vụ quyết định được tách vào `domain/` gồm 9 tệp hàm thuần (`lifecycle`, `dispatch`, `sla`, `classify`, `presence`, `dedupe`, `audience`, `labels`, `geo`) không phụ thuộc cơ sở dữ liệu; service chỉ đọc dữ liệu, gọi hàm miền, rồi ghi kết quả trong một transaction. Đầu vào của mọi endpoint được kiểm tra bằng Zod qua Standard Schema của NestJS 12. Các mục tiếp theo trình bày các cơ chế nghiệp vụ và độ tin cậy cốt lõi của tầng này.

#### 1.3.2. Cơ chế gộp báo cáo trùng và khóa tuần tự theo phòng

Tại phòng học đông sinh viên, nhiều người có thể quét QR báo cùng một hỏng hóc gần như đồng thời. Trong `IncidentsService#create`, sau bước kiểm tra `idempotency_keys`, giao dịch khóa hàng phòng tương ứng trong bảng `rooms` (`SELECT ... FOR UPDATE`) để tuần tự hóa các báo cáo tới cùng một phòng. Hàm thuần `domain/dedupe.ts` tìm sự cố còn mở (`NEW`, `ASSIGNED`, `ACCEPTED`, `IN_PROGRESS`, `ON_HOLD`, `OVERDUE`) của phòng đó tạo trong vòng 120 phút (`DEDUPE_WINDOW_MIN`), khớp cùng mã thiết bị (khi cả hai đều chỉ định thiết bị) hoặc khớp cùng danh mục theo luật. Khi trùng khớp, hệ thống không tạo sự cố mới mà tăng cột `duplicates`, cộng dồn `photos`, thêm định danh người báo vào mảng `follower_ids`, ghi tin nhắn hệ thống, ghi outbox `incident.duplicate_merged` và ánh xạ khóa `idempotency_keys` trỏ tới sự cố đã gộp.

#### 1.3.3. Transactional Outbox, `OutboxRelay` và đồng bộ bù `sync`

`OutboxRelay` chạy vòng lặp định kỳ (mặc định `OUTBOX_POLL_MS = 200 ms`), mở giao dịch chọn lô sự kiện có `published_at IS NULL` sắp theo `id` tăng dần với mệnh đề `FOR UPDATE SKIP LOCKED`. Với mỗi sự kiện, relay xác định tập phòng đích bằng hàm `audienceOf` (luôn gồm `role:MANAGER`, các phòng `user:<id>` của người báo, kỹ thuật viên, người được giao cũ, mảng `follower_ids` đọc theo lô, và `audienceIds` của thông báo theo đối tượng; riêng sự kiện `broadcast: true` phát tới mọi vai trò). Sau khi đẩy qua `EventsGateway`, relay cập nhật `published_at = NOW()` và gọi các bộ lắng nghe nội bộ (`SlaScheduler`, `AiClassifyService`); nếu gặp lỗi phát, relay tăng `attempts`, lưu `last_error` để thử lại ở chu kỳ sau. Phía client lưu `lastEventId` theo từng tài khoản trong `localStorage` và gửi `emitWithAck("sync", { afterId })` mỗi khi kết nối lại để nhận bù tối đa 500 sự kiện đã bỏ lỡ. Bảng 4.2 tổng hợp toàn bộ tám rủi ro phân tán và cơ chế xử lý tương ứng.

| STT | Rủi ro vận hành | Cơ chế thiết kế đối phó | Điểm hiện thực |
| :-: | --- | --- | --- |
| 1 | Gửi lặp khi mạng chập chờn hoặc cắt phản hồi | Header `Idempotency-Key` + khóa chính `idempotency_keys` trong cùng TX | `incidents.service.ts`, `alerts.module.ts`, `equipment.service.ts` |
| 2 | Mất báo cáo khi ngoại tuyến hoặc đóng trình duyệt | Hàng đợi IndexedDB (`queue`/`sent`/`meta`) + SW Background Sync + `flushQueue()` | `lib/offline-queue.ts`, `public/sw.js` |
| 3 | Ghi DB thành công nhưng không phát sự kiện (hoặc ngược lại) | Mẫu *Transactional Outbox* nguyên tử cùng `audit_logs` | `emit(tx, ...)` + `OutboxRelay` |
| 4 | Nhiều bản sao `OutboxRelay` phát trùng sự kiện | `SELECT ... FOR UPDATE SKIP LOCKED` + đánh dấu `published_at` trong TX | `realtime.module.ts` |
| 5 | Client mất kết nối Socket.IO tạm thời bỏ lỡ thông báo | Lưu `lastEventId` + lệnh bù `sync({ afterId })` (tối đa 500 sự kiện/lần) | `EventsGateway`, `lib/realtime.ts` |
| 6 | Hai tác nhân sửa cùng một sự cố song song | Khóa hàng `FOR UPDATE` kết hợp khóa lạc quan `version` (lệch → `409`) | `transition`, `assign` |
| 7 | Nhiều người cùng báo một sự cố tại một phòng | Khóa dòng phòng + `domain/dedupe.ts` (cửa sổ 120 phút) + `follower_ids` | `IncidentsService#create` |
| 8 | Mất job hạn xử lý trên Redis hoặc API dừng đúng thời điểm đến hạn | Bộ giám sát hạn xử lý hai lớp (BullMQ delayed job + vòng quét Sweep 60 s) lũy đẳng | `sla.module.ts`, `domain/sla.ts` |

*Bảng 4.2: Tổng hợp tám rủi ro độ tin cậy và cơ chế xử lý trong kiến trúc*

#### 1.3.4. Thuật toán điều phối chấm điểm có trọng số

Hàm thuần `scoreCandidates(incident, staffList)` tại `apps/api/src/domain/dispatch.ts` (được sao chép đồng bộ sang `apps/web/src/lib/dispatch.ts` cho chế độ demo) lọc các kỹ thuật viên có `on_shift = true` và `active = true`, chuẩn hóa bốn thành phần về đoạn $[0, 1]$ và tính điểm tổng hợp theo công thức:

$$\text{Điểm} = 0,35 \cdot \text{Chuyên môn} + 0,25 \cdot (1 - \text{Tải}) + 0,20 \cdot \text{Khoảng cách} + 0,20 \cdot \text{Tốc độ}$$

Chi tiết định nghĩa và nguồn dữ liệu của từng thành phần được trình bày trong Bảng 4.3.

| Thành phần | Trọng số | Biểu thức chuẩn hóa về $[0, 1]$ | Nguồn dữ liệu |
| --- | :-: | --- | --- |
| **Chuyên môn** | $0,35$ | `staff.skills[incident.category]` (mặc định $0,1$ nếu KTV không có kỹ năng cho danh mục này) | Cột JSONB `staff.skills` |
| **Dư địa tải** | $0,25$ | $1 - \min\left(\dfrac{\text{số việc mở}}{\text{capacity}},\ 1\right)$, với việc mở thuộc `OPEN_STATUSES` | Đếm trực tiếp từ `incidents` và `staff.capacity` |
| **Khoảng cách tầng** | $0,20$ | $1 - \dfrac{\min(|\text{tầng KTV} - \text{tầng phòng}|,\ 7)}{7}$ (tòa nhà DAU 8 tầng, độ lệch tối đa 7 tầng) | `staff.floor` và `rooms.floor` |
| **Tốc độ xử lý** | $0,20$ | Chỉ số tốc độ lịch sử $thuộc [0, 1]$ của KTV | Cột `staff.speed` |

*Bảng 4.3: Bốn thành phần của thuật toán điều phối chấm điểm có trọng số*

Kết quả được làm tròn đến 3 chữ số thập phân và sắp xếp giảm dần theo điểm. Với $n$ là số kỹ thuật viên trong ca (thực tế vài chục người), độ phức tạp tính toán mỗi lần gọi là $O(n \log n)$, đủ nhanh để tính trực tiếp mỗi khi điều phối viên mở một sự cố mà không cần lưu bộ đệm phức tạp. Tổng trọng số bằng đúng $1,0$ được khóa chặt bằng kiểm thử đơn vị; mọi thay đổi trọng số đều bị cấm thực hiện tự ý để bảo toàn tính tái lập của thực nghiệm RQ3.

#### 1.3.5. Bộ giám sát hạn xử lý hai lớp và chế độ giờ làm việc

Bộ giám sát hạn xử lý gồm hàm thuần `apps/api/src/domain/sla.ts` và dịch vụ nền `apps/api/src/sla/sla.module.ts`, giám sát ba mốc thời gian tổng hợp trong Bảng 4.4.

| Mốc | Thời điểm kích hoạt | Điều kiện trạng thái | Tác động trong giao dịch |
| --- | --- | --- | --- |
| `warn` | `createdAt + 0,75 × (slaDeadline − createdAt)` | Thuộc `SLA_RUNNING` và `sla_warned_at IS NULL` | Ghi `sla_warned_at`, tin nhắn hệ thống, outbox `incident.sla_warning`. |
| `breach` | `slaDeadline` | Thuộc `SLA_RUNNING` | Đặt `status = OVERDUE`, `escalation_level = max(1, bậc hiện tại)`, `version + 1`, outbox `incident.status_changed`. |
| `escalate` | `slaDeadline + 2 giờ` | `OVERDUE` và `escalation_level < 2` | Nâng `escalation_level = 2` (Phòng Quản trị), `version + 1`, outbox `incident.escalated`. |

*Bảng 4.4: Ba mốc thời gian giám sát của Bộ giám sát hạn xử lý*

Hai lớp bảo đảm vận hành song song: (1) **BullMQ Delayed Job** đặt 3 tác vụ trễ ngay sau mỗi sự kiện `incident.*` với định danh `jobId = <id>_<bước>_<mốcGiờ>` (chống trùng job, thử lại 5 lần backoff mũ); (2) **Vòng quét đối soát Sweep** chạy định kỳ theo `SLA_SWEEP_MS` (mặc định 60 giây, tối đa 500 sự cố/lượt) truy vấn thẳng PostgreSQL làm lưới an toàn khi Redis gián đoạn hoặc chưa cấu hình `REDIS_URL`. Khi quản lý bật chế độ **chỉ tính giờ làm việc** (`app_settings["sla.business_hours"]`), hàm `addWorkingMinutes` chỉ cộng phút trong khung 07:00–21:00 (UTC+7), loại trừ Chủ nhật, các ngày lễ cố định (1/1, 30/4, 1/5, 2/9) và ngày lễ bổ sung khai báo qua biến `SLA_HOLIDAYS`; riêng mức `EMERGENCY` luôn tính 24/7.

#### 1.3.6. Mô-đun AI phân loại bất đồng bộ và luật từ khóa dự phòng

Mô-đun `apps/api/src/ai/` tách hoàn toàn cuộc gọi Gemini API ra khỏi luồng đồng bộ `POST /incidents`. Ngay lúc tạo sự cố, hàm `classifyByRules` khớp từ khóa của 7 danh mục trong bảng `categories` (có thể chỉnh động qua `PATCH /categories/:code`) kết hợp biểu thức kiểm tra ngữ cảnh khẩn cấp trong giờ học (`"đang học"`, `"lớp đang"`, `"đang diễn ra"`) để nâng ưu tiên từ `MEDIUM`/`LOW` lên `HIGH`. Sau khi sự cố commit và phát `incident.created`, tác vụ nền gọi Gemini API với `AbortController` cắt cứng sau `AI_TIMEOUT_MS` (3 giây) và kiểm tra JSON trả về bằng lược đồ Zod. Nếu hợp lệ và quản lý chưa duyệt (`classification_reviewed_at IS NULL`), hệ thống cập nhật phân loại kèm `reprioritize` hạn xử lý; nếu lỗi hoặc quá thời gian, hệ thống giữ nguyên kết quả `RULE_FALLBACK` và lưu lý do vào `audit_logs`.

### 1.4. Sơ đồ thành phần (Component Diagram)

Hệ thống được tổ chức dưới dạng monorepo gồm hai ứng dụng độc lập (`apps/web` và `apps/api`) giao tiếp qua REST JSON (kèm JWT và `Idempotency-Key`) và WebSocket/Socket.IO, vận hành quanh trung tâm là bảng `outbox_events` trong PostgreSQL 16 và hàng đợi trễ BullMQ trên Redis 7. Cấu trúc các thành phần phần mềm và giao diện tương tác giữa chúng được thể hiện trong sơ đồ thành phần (UML Component Diagram) tại Ảnh 4.2.

![Ảnh 4.2: Sơ đồ thành phần (Component Diagram) của hệ thống](diagrams/svg/dia-33-component.svg)

*Ảnh 4.2: Sơ đồ thành phần (Component Diagram) của hệ thống*

## 2. Thiết kế tương tác giữa các thành phần (Sequence Diagram)

Hai mươi sơ đồ tuần tự sau đây tách từng thao tác thành một luồng tương tác riêng. Mỗi hình ghi rõ mã Use Case/yêu cầu liên quan; các nhánh lỗi là kết quả của chính thao tác đó. Những cơ chế dùng chung như xác thực, outbox và đồng bộ bù được trình bày ở hình riêng để tránh lặp lại trong mỗi sơ đồ.

### 2.1. M1 — Xác thực, tài khoản và phiên thời gian thực

**Đăng nhập** (UC-01 / FR-AUTH-01).

![Ảnh 4.3: Sơ đồ tuần tự — Đăng nhập](diagrams/svg/dia-seq-m1-01-login.svg)

*Ảnh 4.3: Sơ đồ tuần tự — Đăng nhập*

**Thiết lập phiên thời gian thực** (UC-01 / FR-AUTH-04).

![Ảnh 4.4: Sơ đồ tuần tự — Thiết lập phiên thời gian thực](diagrams/svg/dia-seq-m1-02-socket-session.svg)

*Ảnh 4.4: Sơ đồ tuần tự — Thiết lập phiên thời gian thực*

**Khóa tài khoản tức thời** (UC-10b / FR-AUTH-06).

![Ảnh 4.5: Sơ đồ tuần tự — Khóa tài khoản tức thời](diagrams/svg/dia-seq-m1-03-lock-account.svg)

*Ảnh 4.5: Sơ đồ tuần tự — Khóa tài khoản tức thời*

### 2.2. M2 — Báo sự cố và phân loại

**Báo sự cố từ mã QR** (UC-03 / FR-REP-01..07).

![Ảnh 4.6: Sơ đồ tuần tự — Báo sự cố từ mã QR](diagrams/svg/dia-seq-m2-01-report.svg)

*Ảnh 4.6: Sơ đồ tuần tự — Báo sự cố từ mã QR*

**Phân loại sự cố tự động** (UC-08 / FR-AI-01..03).

![Ảnh 4.7: Sơ đồ tuần tự — Phân loại sự cố tự động](diagrams/svg/dia-seq-m2-02-ai-classify.svg)

*Ảnh 4.7: Sơ đồ tuần tự — Phân loại sự cố tự động*

**Duyệt phân loại AI** (UC-08 / FR-AI-04).

![Ảnh 4.8: Sơ đồ tuần tự — Duyệt phân loại AI](diagrams/svg/dia-seq-m2-03-confirm-classify.svg)

*Ảnh 4.8: Sơ đồ tuần tự — Duyệt phân loại AI*

**Sửa phân loại AI** (UC-08 / FR-AI-04).

![Ảnh 4.9: Sơ đồ tuần tự — Sửa phân loại AI](diagrams/svg/dia-seq-m2-04-edit-classify.svg)

*Ảnh 4.9: Sơ đồ tuần tự — Sửa phân loại AI*

### 2.3. M3 — Điều phối và xử lý sự cố

**Chấm điểm ứng viên kỹ thuật viên** (UC-07 / FR-DIS-01).

![Ảnh 4.10: Sơ đồ tuần tự — Chấm điểm ứng viên kỹ thuật viên](diagrams/svg/dia-seq-m3-01-score-candidates.svg)

*Ảnh 4.10: Sơ đồ tuần tự — Chấm điểm ứng viên kỹ thuật viên*

**Phân công kỹ thuật viên** (UC-07 / FR-DIS-02).

![Ảnh 4.11: Sơ đồ tuần tự — Phân công kỹ thuật viên](diagrams/svg/dia-seq-m3-02-assign.svg)

*Ảnh 4.11: Sơ đồ tuần tự — Phân công kỹ thuật viên*

**Kỹ thuật viên nhận việc** (UC-06a / FR-LIFE-01..04).

![Ảnh 4.12: Sơ đồ tuần tự — Kỹ thuật viên nhận việc](diagrams/svg/dia-seq-m3-03-accept.svg)

*Ảnh 4.12: Sơ đồ tuần tự — Kỹ thuật viên nhận việc*

**Quét QR và bắt đầu xử lý** (UC-06b / FR-LIFE-07).

![Ảnh 4.13: Sơ đồ tuần tự — Quét QR và bắt đầu xử lý](diagrams/svg/dia-seq-m3-04-start-work.svg)

*Ảnh 4.13: Sơ đồ tuần tự — Quét QR và bắt đầu xử lý*

**Báo kết quả xử lý** (UC-06c / FR-LIFE-08).

![Ảnh 4.14: Sơ đồ tuần tự — Báo kết quả xử lý](diagrams/svg/dia-seq-m3-05-work-report.svg)

*Ảnh 4.14: Sơ đồ tuần tự — Báo kết quả xử lý*

**Xác nhận hoàn thành** (UC-04 / FR-LIFE-05).

![Ảnh 4.15: Sơ đồ tuần tự — Xác nhận hoàn thành](diagrams/svg/dia-seq-m3-06-confirm.svg)

*Ảnh 4.15: Sơ đồ tuần tự — Xác nhận hoàn thành*

**Trả lại để tiếp tục xử lý** (UC-04 / FR-LIFE-05).

![Ảnh 4.16: Sơ đồ tuần tự — Trả lại để tiếp tục xử lý](diagrams/svg/dia-seq-m3-06b-return.svg)

*Ảnh 4.16: Sơ đồ tuần tự — Trả lại để tiếp tục xử lý*

**Chấm sao sau khi hoàn thành** (UC-04 / FR-LIFE-06).

![Ảnh 4.17: Sơ đồ tuần tự — Chấm sao sau khi hoàn thành](diagrams/svg/dia-seq-m3-07-rating.svg)

*Ảnh 4.17: Sơ đồ tuần tự — Chấm sao sau khi hoàn thành*

### 2.4. M4 — Theo dõi thời hạn xử lý và chuyển cấp

**Giám sát hạn và chuyển cấp tự động** (UC-11 / FR-SLA-01..05).

![Ảnh 4.18: Sơ đồ tuần tự — Giám sát hạn và chuyển cấp tự động](diagrams/svg/dia-seq-m4-01-deadline-monitor.svg)

*Ảnh 4.18: Sơ đồ tuần tự — Giám sát hạn và chuyển cấp tự động*

**Chuyển cấp thủ công** (UC-11d / FR-SLA-08).

![Ảnh 4.19: Sơ đồ tuần tự — Chuyển cấp thủ công](diagrams/svg/dia-seq-m4-02-manual-escalate.svg)

*Ảnh 4.19: Sơ đồ tuần tự — Chuyển cấp thủ công*

### 2.5. M5 — Cảnh báo khẩn

**Phát cảnh báo khẩn** (UC-09 / FR-ALERT).

![Ảnh 4.20: Sơ đồ tuần tự — Phát cảnh báo khẩn](diagrams/svg/dia-seq-m5-01-publish-alert.svg)

*Ảnh 4.20: Sơ đồ tuần tự — Phát cảnh báo khẩn*

**Phản hồi an toàn** (UC-05 / FR-ALERT).

![Ảnh 4.21: Sơ đồ tuần tự — Phản hồi an toàn](diagrams/svg/dia-seq-m5-02-alert-response.svg)

*Ảnh 4.21: Sơ đồ tuần tự — Phản hồi an toàn*

### 2.6. Chức năng dùng chung — Đồng bộ bù sự kiện

**Đồng bộ bù sau mất kết nối** (FR-ALERT-03 / RQ1).

![Ảnh 4.22: Sơ đồ tuần tự — Đồng bộ bù sau mất kết nối](diagrams/svg/dia-seq-cross-01-event-sync.svg)

*Ảnh 4.22: Sơ đồ tuần tự — Đồng bộ bù sau mất kết nối*

## 3. Thiết kế mô hình lớp

### 3.1. Xác định các lớp đối tượng và mối quan hệ giữa các lớp

Từ tập yêu cầu chức năng và quy tắc nghiệp vụ, hệ thống xác định 11 thực thể miền cốt lõi và 6 thực thể hạ tầng kỹ thuật hỗ trợ độ tin cậy, cấu hình và thông báo đẩy (17 bảng của phân hệ sự cố), cùng 9 bảng của sáu phân hệ mở rộng (D34) – tổng cộng 26 bảng trong `apps/api/src/db/schema.ts`, được tổng hợp trong Bảng 4.5.

| Mã | Thực thể | Nhóm | Thuộc tính trọng yếu | Quan hệ nghiệp vụ chính |
| --- | --- | --- | --- | --- |
| `ENT-01` | Tài khoản (`User`) | Nghiệp vụ | `id`, `email`, `password_hash`, `name`, `role`, `unit`, `active` | 1–0..1 với `Staff`; báo nhiều `Incident`; gửi `Message`, `Alert`, `AlertAck`. |
| `ENT-02` | Hồ sơ KTV (`Staff`) | Nghiệp vụ | `user_id`, `team`, `skills` (JSONB), `capacity`, `floor`, `speed`, `on_shift` | Mở rộng 1–1 từ `User` có vai `TECHNICIAN`; tham gia chấm điểm điều phối. |
| `ENT-03` | Phòng (`Room`) | Nghiệp vụ | `code`, `slug`, `floor`, `block`, `side`, `kind`, `capacity` | Chứa nhiều `Equipment`; là nơi phát sinh nhiều `Incident` (135 phòng cố định). |
| `ENT-04` | Thiết bị (`Equipment`) | Nghiệp vụ | `code`, `name`, `room_code`, `status` (`OK`/`BROKEN`/`MAINTENANCE`) | Thuộc 1 `Room`; có thể gắn với 0..* `Incident`. |
| `ENT-05` | Danh mục (`Category`) | Nghiệp vụ | `code`, `name`, `team`, `default_priority`, `keywords[]` | Phân loại `Incident`; cung cấp từ khóa cho luật phân loại dự phòng. |
| `ENT-06` | Chính sách hạn xử lý (`SlaPolicy`) | Nghiệp vụ | `priority`, `minutes` | Quy định thời hạn xử lý theo 4 mức ưu tiên khi tạo sự cố. |
| `ENT-07` | Sự cố (`Incident`) | Nghiệp vụ | `id` (`SC-xxxx`), `room_code`, `equipment_code`, `reporter_id`, `assignee_id`, `category`, `priority`, `status`, `ai_*`, `duplicates`, `follower_ids[]`, `sla_*`, `escalation_level`, `rating`, `version` | Thực thể trung tâm liên kết với `Room`, `Equipment`, `User`, `IncidentStatusEvent`, `WorkReport`, `Message`, `Alert`. |
| `ENT-08` | Lịch sử trạng thái (`IncidentStatusEvent`) | Nghiệp vụ | `id`, `incident_id`, `from`, `to`, `actor_id`, `actor_label`, `note`, `meta` (QR presence), `at` | Lưu vết bất biến mọi lần đổi trạng thái của `Incident`. |
| `ENT-09` | Báo cáo xử lý (`WorkReport`) | Nghiệp vụ | `id`, `incident_id`, `technician_id`, `outcome`, `note`, `materials` (JSONB), `photos`, `work_min` | Ghi nhận kết quả khắc phục, tạm hoãn hoặc trả việc của KTV. |
| `ENT-10` | Tin nhắn (`Message`) | Nghiệp vụ | `id`, `incident_id`, `kind` (`USER`/`SYSTEM`/`SUGGESTION`), `author_id`, `text`, `at` | Tạo luồng trao đổi gắn chặt với từng `Incident`. |
| `ENT-11` | Thông báo & Phản hồi (`Alert`, `AlertAck`) | Nghiệp vụ | `alerts`: `id`, `kind`, `level`, `area`, `audience_ids`, `confirmed_by`, `resolved_at`; `alert_acks`: `(alert_id, user_id, status)` | Quản lý thông báo khu vực, cảnh báo khẩn và thống kê trạng thái an toàn. |
| `ENT-12` | Hạ tầng tin cậy & Cấu hình (`IdempotencyKey`, `OutboxEvent`, `AuditLog`, `AppSetting`) | Hạ tầng | Khóa lũy đẳng; hàng đợi sự kiện outbox; nhật ký kiểm toán `diff`; cấu hình giờ làm việc `sla.business_hours` | Bảo đảm toàn vẹn giao dịch ACID, phát realtime tin cậy và khả năng truy vết. |
| `ENT-13` | Đăng ký thông báo đẩy (`PushSubscription`) | Hạ tầng | `id`, `user_id`, `endpoint` (duy nhất), `p256dh`, `auth`, `user_agent` | N–1 với `User`; `OutboxRelay` gửi Web Push (VAPID) tới mọi thiết bị đã đăng ký của người nhận. |
| `ENT-14` | Đặt phòng / thiết bị (`Booking`) | Mở rộng | `id` (`BK-xxxx`), `target_type`, `room_code`, `equipment_code`, `requester_id`, `date`, `start_min`, `end_min`, `status`, `reviewed_by` | Tham chiếu `Room` hoặc `Equipment` và `User`; bị chặn khi tài nguyên có sự cố mở. |
| `ENT-15` | Bảo trì định kỳ (`MaintenancePlan`, `MaintenanceTask`) | Mở rộng | `maintenance_plans`: `kind`, `cycle_days`, `next_date`, `assignee_team`; `maintenance_tasks`: `plan_id`, `scheduled_date`, `room_code`, `equipment_code`, `status`, `source` | Một kế hoạch sinh nhiều công việc; công việc có thể gắn với `Room`/`Equipment`. |
| `ENT-16` | Sự kiện & đăng ký (`Event`, `EventRegistration`) | Mở rộng | `events`: `slug`, `type`, `event_date`, `place`, `capacity`, `status`; `event_registrations`: `(event_id, user_id)`, `status`, `checked_in_at`, `rating` | Một sự kiện có nhiều lượt đăng ký; vượt sức chứa chuyển sang danh sách chờ. |
| `ENT-17` | Điểm danh (`AttendanceSession`, `AttendanceRecord`) | Mở rộng | `attendance_sessions`: `subject`, `room_code`, `lecturer_id`, `require_gps`, `anchor_lat`, `anchor_lng`, `radius_m`, `secret`, `active`; `attendance_records`: `(session_id, student_id)`, `status`, `via`, `lat`, `lng`, `distance_m` | Một buổi học thuộc một `Room` và một giảng viên; mỗi sinh viên có tối đa một bản ghi điểm danh. |
| `ENT-18` | Đồ thất lạc (`LostFoundItem`) | Mở rộng | `id`, `kind` (`FOUND`/`SEEKING`), `title`, `place`, `status`, `reporter_id`, `resolved_by` | Người đăng và người xác nhận trả là `User`. |
| `ENT-19` | Mượn thiết bị giảng dạy (`DeviceLoan`) | Mở rộng | `id`, `room`, `receive_at`, `return_at`, `items` (JSONB), `requester_name`, `status` | Phiếu mượn độc lập, lưu tên phòng và người mượn dạng văn bản. |

*Bảng 4.5: Danh sách thực thể nghiệp vụ và hạ tầng của hệ thống*

Quan hệ giữa các lớp được xác định như sau: `Staff` là phần mở rộng 1–1 của `User` có vai `TECHNICIAN`; một `Room` chứa nhiều `Equipment`; `Incident` là lớp trung tâm, liên kết bắt buộc với một `Room`, một người báo (`User`), tùy chọn với một `Equipment` và một KTV được giao. `IncidentStatusEvent`, `WorkReport` và `Message` có quan hệ hợp thành (composition) với `Incident` – chúng không tồn tại độc lập và bị xóa theo sự cố (`ON DELETE CASCADE`). Tương tự, `AlertAck` hợp thành với `Alert`. `Category` và `SlaPolicy` là lớp cấu hình được tham chiếu theo giá trị liệt kê (danh mục, mức ưu tiên). Nhóm lớp hạ tầng (`IdempotencyKey`, `OutboxEvent`, `AuditLog`) liên kết logic đa hình với mọi đối tượng nghiệp vụ qua mã định danh; `PushSubscription` thuộc về một `User` và bị xóa theo tài khoản. Các lớp của phân hệ mở rộng chỉ tham chiếu ba lớp nền `User`, `Room`, `Equipment` mà không phụ thuộc vào `Incident`, ngoại trừ quy tắc nghiệp vụ chặn đặt chỗ khi tài nguyên đang có sự cố mở; `EventRegistration` và `AttendanceRecord` hợp thành với `Event` và `AttendanceSession`.

### 3.2. Sơ đồ lớp mức phân tích và mức thiết kế (Class Diagram)

Để bảo đảm tính truy vết từ mô hình nghiệp vụ tới cấu trúc mã nguồn thực tế, thiết kế hướng đối tượng được trình bày qua bốn sơ đồ lớp: một sơ đồ lớp mức phân tích và ba sơ đồ lớp mức thiết kế tương ứng với ba gói chính của monorepo.

**Sơ đồ lớp mức phân tích:** Ảnh 4.23 chỉ tập trung vào 12 lớp thực thể nghiệp vụ cốt lõi, các thuộc tính chính và bản số quan hệ (1–0..1, 1–0..*, hợp thành `composition` giữa `Incident` với `IncidentStatusEvent`, `WorkReport`, `Message` và giữa `Alert` với `AlertAck`).

![Ảnh 4.23: Sơ đồ lớp mức phân tích — Các thực thể nghiệp vụ cốt lõi](diagrams/svg/dia-29-class-analysis.svg)

*Ảnh 4.23: Sơ đồ lớp mức phân tích — Các thực thể nghiệp vụ cốt lõi*

**Sơ đồ lớp mức thiết kế — Gói Domain thuần (`apps/api/src/domain`):** Ảnh 4.24 đặc tả đầy đủ kiểu tham số, phạm vi truy cập (`+`, `-`) và phụ thuộc giữa các mô-đun nghiệp vụ thuần không trạng thái.

![Ảnh 4.24: Sơ đồ lớp mức thiết kế — Gói Domain thuần](diagrams/svg/dia-30-class-design-domain.svg)

*Ảnh 4.24: Sơ đồ lớp mức thiết kế — Gói Domain thuần*

**Sơ đồ lớp mức thiết kế — Gói Backend Services và Realtime (`apps/api/src`):** Ảnh 4.25 mô tả các service NestJS, tầng bảo vệ `AuthGuard`, cơ chế phát sự kiện một chiều vào `OutboxRelay` và các tiến trình nền (`EventsGateway`, `SlaScheduler`/`SlaService`, `AiClassifyService`).

![Ảnh 4.25: Sơ đồ lớp mức thiết kế — Gói Backend Services và Realtime](diagrams/svg/dia-31-class-design-server.svg)

*Ảnh 4.25: Sơ đồ lớp mức thiết kế — Gói Backend Services và Realtime*

**Sơ đồ lớp mức thiết kế — Gói Web Client (`apps/web/src/lib`):** Ảnh 4.26 minh họa cách `AppStore` (Zustand) điều phối đồng bộ giữa `RemoteAdapter`, `ApiClient`, `RealtimeClient` và `OfflineQueue`/Service Worker.

![Ảnh 4.26: Sơ đồ lớp mức thiết kế — Gói Web Client](diagrams/svg/dia-32-class-design-client.svg)

*Ảnh 4.26: Sơ đồ lớp mức thiết kế — Gói Web Client*

## 4. Thiết kế cơ sở dữ liệu

### 4.1. Xác định các thực thể và mô hình thực thể liên kết (ERD)

Từ 19 nhóm thực thể đã xác định tại mục 3.1, thiết kế dữ liệu ánh xạ thành 26 bảng quan hệ: 11 bảng nghiệp vụ lõi, 6 bảng hạ tầng phục vụ độ tin cậy, cấu hình, truy vết và thông báo đẩy, cùng 9 bảng của sáu phân hệ mở rộng.

Lược đồ cơ sở dữ liệu được khai báo làm nguồn chuẩn duy nhất trong `apps/api/src/db/schema.ts`, gồm **26 bảng** và **20 kiểu liệt kê (`pgEnum`)**. Để sơ đồ đọc được khi in, ERD được tách làm hai: Ảnh 4.27 thể hiện 16 bảng của nghiệp vụ sự cố (khóa chính, khóa ngoại, khóa duy nhất và bản số quan hệ); Ảnh 4.28 thể hiện 10 bảng bổ sung – 9 bảng phân hệ mở rộng và `push_subscriptions` – cùng ba bảng nền `users`, `rooms`, `equipment` mà chúng tham chiếu.

![Ảnh 4.27: Sơ đồ quan hệ thực thể (ERD) 16 bảng PostgreSQL chuẩn Crow's Foot](diagrams/svg/dia-35-erd.svg)

*Ảnh 4.27: Sơ đồ quan hệ thực thể (ERD) 16 bảng PostgreSQL chuẩn Crow's Foot*

![Ảnh 4.28: Sơ đồ quan hệ thực thể (ERD) phân hệ mở rộng và thông báo đẩy](diagrams/svg/dia-35b-erd-extensions.svg)

*Ảnh 4.28: Sơ đồ quan hệ thực thể (ERD) phân hệ mở rộng và thông báo đẩy*

Hai mươi kiểu liệt kê (`enum`) ở tầng PostgreSQL giúp cưỡng chế miền giá trị hợp lệ ngay trong CSDL và được liệt kê trong Bảng 4.6.

| Tên Enum | Tập giá trị hợp lệ | Bảng sử dụng |
| --- | --- | --- |
| `role` | `STUDENT`, `LECTURER`, `TECHNICIAN`, `MANAGER` | `users.role` |
| `priority` | `EMERGENCY`, `HIGH`, `MEDIUM`, `LOW` | `incidents.priority`, `sla_policies.priority`, `categories.default_priority` |
| `incident_status` | `NEW`, `ASSIGNED`, `ACCEPTED`, `IN_PROGRESS`, `ON_HOLD`, `AWAITING_CONFIRMATION`, `RESOLVED`, `OVERDUE` | `incidents.status`, `incident_status_events.from/to` |
| `category_code` | `ELECTRIC`, `WATER`, `AV`, `HVAC`, `IT`, `SAFETY`, `FACILITY` | `categories.code`, `incidents.category` |
| `equipment_status` | `OK`, `BROKEN`, `MAINTENANCE` | `equipment.status` |
| `ai_source` | `LLM`, `RULE_FALLBACK`, `MANUAL` | `incidents.ai_source` |
| `work_outcome` | `FIXED`, `ON_HOLD`, `RETURNED` | `work_reports.outcome` |
| `message_kind` | `USER`, `SYSTEM`, `SUGGESTION` | `messages.kind` |
| `alert_kind` | `CAMPUS`, `FACULTY`, `CLASS`, `AREA`, `PERSONAL`, `EMERGENCY` | `alerts.kind` |
| `alert_level` | `CRITICAL`, `WARNING`, `INFO` | `alerts.level` |
| `ack_status` | `SEEN`, `SAFE`, `HELP` | `alert_acks.status` |
| `booking_status` | `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED` | `bookings.status` |
| `booking_target_type` | `ROOM`, `EQUIPMENT` | `bookings.target_type` |
| `maint_kind` | `dien`, `lanh`, `av`, `pccc`, `it` | `maintenance_plans.kind`, `maintenance_tasks.kind` |
| `maint_task_status` | `SCHEDULED`, `IN_PROGRESS`, `DONE`, `SKIPPED` | `maintenance_tasks.status` |
| `event_type` | `Workshop`, `Triển lãm`, `Hội thảo`, `Cuộc thi` | `events.type` |
| `event_reg_status` | `REGISTERED`, `WAITLIST`, `CHECKED_IN`, `CANCELLED` | `event_registrations.status` |
| `attendance_record_status` | `PRESENT`, `LATE`, `ABSENT`, `EXCUSED` | `attendance_records.status` |
| `lost_found_kind` | `FOUND`, `SEEKING` | `lost_found_items.kind` |
| `lost_found_status` | `KEEPING`, `SEEKING`, `RETURNED` | `lost_found_items.status` |

*Bảng 4.6: Danh mục 20 kiểu liệt kê (enum) trong lược đồ cơ sở dữ liệu*

### 4.2. Mô hình dữ liệu quan hệ và chuẩn hóa cơ sở dữ liệu

Mô hình quan hệ của 26 bảng được trình bày dưới dạng lược đồ quan hệ, trong đó **khóa chính in đậm** và *khóa ngoại in nghiêng kèm dấu #* (cột vừa là khóa chính vừa là khóa ngoại được in đậm nghiêng). Danh sách cột được trích nguyên trạng từ `apps/api/src/db/schema.ts`.

- `users` (**id**, email, password_hash, name, role, unit, active, created_at)
- `staff` (***user_id***#, team, skills, capacity, floor, speed, on_shift)
- `rooms` (**code**, slug, floor, block, side, kind, capacity)
- `equipment` (**code**, name, *room_code*#, status)
- `categories` (**code**, name, team, default_priority, keywords)
- `sla_policies` (**priority**, minutes)
- `app_settings` (**key**, value, updated_at)
- `incidents` (**id**, seq, title, description, *room_code*#, *equipment_code*#, *reporter_id*#, *assignee_id*#, category, priority, status, ai_source, ai_confidence, ai_note, ai_hint, classification_reviewed_at, classification_reviewed_by, duplicates, follower_ids, photos, photo_urls, sla_deadline, rating, sla_paused_at, sla_warned_at, escalation_level, created_at, updated_at, resolved_at, version)
- `incident_status_events` (**id**, *incident_id*#, from, to, actor_id, actor_label, note, meta, at)
- `work_reports` (**id**, *incident_id*#, *technician_id*#, outcome, note, materials, photos, photo_urls, work_min, created_at)
- `messages` (**id**, *incident_id*#, kind, *author_id*#, text, at)
- `idempotency_keys` (**key**, user_id, scope, resource_id, created_at)
- `outbox_events` (**id**, type, aggregate_id, payload, created_at, published_at, attempts, last_error)
- `alerts` (**id**, seq, kind, level, area, title, body, *incident_id*#, require_ack, recipients, audience_ids, target, *created_by*#, *confirmed_by*#, created_at, resolved_at)
- `alert_acks` (***alert_id***#, ***user_id***#, status, at)
- `audit_logs` (**id**, actor_id, actor_label, action, object_type, object_id, diff, at)
- `push_subscriptions` (**id**, *user_id*#, endpoint, p256dh, auth, user_agent, created_at)

Chín bảng của phân hệ mở rộng:

- `bookings` (**id**, seq, target_type, *room_code*#, *equipment_code*#, *requester_id*#, date, start_min, end_min, purpose, attendees, via, status, *reviewed_by*#, reject_reason, created_at, updated_at)
- `maintenance_plans` (**id**, group_name, kind, device_count, cycle_days, cycle_label, next_date, assignee_team, progress_pct, created_at)
- `maintenance_tasks` (**id**, seq, *plan_id*#, title, kind, scheduled_date, scheduled_time, assignee_team, *room_code*#, *equipment_code*#, status, source, notes, completed_at, created_at)
- `events` (**id**, slug, type, org, title, event_date, time_label, place, place_note, capacity, description, status, ai_summary, *created_by*#, created_at)
- `event_registrations` (***event_id***#, ***user_id***#, status, checked_in_at, rating, feedback, created_at)
- `attendance_sessions` (**id**, seq, subject, *room_code*#, *lecturer_id*#, session_date, time_label, total_students, require_gps, anchor_lat, anchor_lng, radius_m, secret, active, ended_at, created_at)
- `attendance_records` (***session_id***#, ***student_id***#, status, via, lat, lng, distance_m, checked_in_at)
- `lost_found_items` (**id**, seq, kind, title, place, description, status, *reporter_id*#, *resolved_by*#, created_at, resolved_at)
- `device_loans` (**id**, room, receive_at, return_at, items, requester_name, status, created_at)

**Đánh giá chuẩn hóa:**
- **Dạng chuẩn 1 (1NF):** Mọi bảng có khóa chính xác định duy nhất từng dòng. Các cột còn lại mang giá trị nguyên tố, ngoại trừ một số cột mảng/JSON được chọn có chủ đích: `staff.skills` (JSONB ánh xạ danh mục → mức thành thạo), `categories.keywords`, `incidents.follower_ids`, `alerts.audience_ids` (mảng `text[]`), `work_reports.materials`, `incidents.photo_urls`, `work_reports.photo_urls`, `device_loans.items`, `incident_status_events.meta`, `alerts.target`, `outbox_events.payload`, `audit_logs.diff` (JSONB). Các giá trị này luôn được đọc và ghi trọn vẹn cùng dòng cha, không bị truy vấn nối riêng từng phần tử, nên việc lưu gộp giúp mỗi thao tác nghiệp vụ chỉ cần một câu lệnh trong cùng transaction. Phương án chuẩn hóa hoàn toàn (bảng `staff_skills`, `incident_followers`) được ghi nhận là hướng mở rộng khi cần thống kê theo từng phần tử.
- **Dạng chuẩn 2 (2NF):** 23/26 bảng có khóa chính một cột nên không thể có phụ thuộc bộ phận. Ba bảng có khóa ghép là `alert_acks(alert_id, user_id)`, `event_registrations(event_id, user_id)` và `attendance_records(session_id, student_id)`; trong cả ba, các thuộc tính không khóa (trạng thái, thời điểm, đánh giá, kênh điểm danh) mô tả quan hệ của một người với đúng một cảnh báo, sự kiện hoặc buổi học, tức phụ thuộc vào toàn bộ cặp khóa, do đó đạt 2NF.
- **Dạng chuẩn 3 (3NF):** Các thuộc tính suy diễn được không được lưu lặp: tầng của sự cố lấy qua `rooms.floor`, tổ phụ trách lấy qua `categories.team`, hạn xử lý mặc định lấy qua `sla_policies`. Ba cột được phi chuẩn hóa có kiểm soát vì hiệu năng đọc và tính bất biến lịch sử: `incidents.duplicates` và `incidents.photos` (bộ đếm cộng dồn khi gộp trùng), `incidents.sla_deadline` (chụp lại tại thời điểm tạo để thay đổi chính sách hạn xử lý chỉ áp dụng cho sự cố mới, đúng `FR-SLA-06`). Ngoại lệ chưa đạt 3NF nằm ở phân hệ mở rộng: `device_loans.room` và `device_loans.requester_name` lưu dạng văn bản tự do, không khóa ngoại tới `rooms`/`users`, vì phiếu mượn được nhập như một biểu mẫu độc lập; đây là điểm cần chuẩn hóa nếu phân hệ này được đưa vào vận hành.
- **Liên kết logic đa hình:** `outbox_events.aggregate_id` và `audit_logs.object_id` cố ý không khai báo khóa ngoại vì tham chiếu tới nhiều loại đối tượng (sự cố, thiết bị, tài khoản, cảnh báo) và là nhật ký chỉ ghi thêm.

### 4.3. Đặc tả chi tiết các bảng dữ liệu và các ràng buộc toàn vẹn

Bảng trung tâm `incidents` gồm 30 cột được đặc tả đầy đủ trong Bảng 4.7; đặc tả chi tiết cột của toàn bộ 26 bảng (246 cột) được trình bày tại Phụ lục D.

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `text` | PK |  | Mã sự cố hiển thị SC-xxxx |
| 2 | `seq` | `serial` |  | NOT NULL, UNIQUE | Số thứ tự sinh mã SC-xxxx |
| 3 | `title` | `text` |  | NOT NULL | Tiêu đề ngắn |
| 4 | `description` | `text` |  | NOT NULL | Mô tả của người báo |
| 5 | `room_code` | `text` | FK | NOT NULL; → `rooms.code` | Phòng xảy ra sự cố |
| 6 | `equipment_code` | `text` | FK | → `equipment.code` | Thiết bị liên quan (nếu báo từ QR thiết bị) |
| 7 | `reporter_id` | `text` | FK | NOT NULL; → `users.id` | Người báo đầu |
| 8 | `assignee_id` | `text` | FK | → `users.id` | KTV được giao (null khi chưa phân công) |
| 9 | `category` | `enum category_code` |  | NOT NULL | Danh mục sự cố |
| 10 | `priority` | `enum priority` |  | NOT NULL | Mức ưu tiên |
| 11 | `status` | `enum incident_status` |  | NOT NULL, DEFAULT NEW | Trạng thái vòng đời (8 giá trị) |
| 12 | `ai_source` | `enum ai_source` |  | NOT NULL | Nguồn phân loại LLM / RULE_FALLBACK / MANUAL |
| 13 | `ai_confidence` | `double precision` |  | NOT NULL | Độ tin cậy của phân loại |
| 14 | `ai_note` | `text` |  | NOT NULL | Ghi chú điều phối từ bộ phân loại |
| 15 | `ai_hint` | `text` |  |  | Gợi ý xử lý cho KTV |
| 16 | `classification_reviewed_at` | `timestamptz` |  |  | Thời điểm quản lý duyệt phân loại; khác null thì AI không ghi đè |
| 17 | `classification_reviewed_by` | `text` |  |  | Người duyệt phân loại |
| 18 | `duplicates` | `integer` |  | NOT NULL, DEFAULT 0 | Số báo cáo trùng đã gộp |
| 19 | `follower_ids` | `text[]` |  | NOT NULL, DEFAULT '{}' | Người báo trùng đã gộp (xem, trao đổi, nhận realtime) |
| 20 | `photos` | `integer` |  | NOT NULL, DEFAULT 0 | Số ảnh đính kèm |
| 21 | `photo_urls` | `jsonb` |  | NOT NULL, DEFAULT '[]' | Danh sách đường dẫn ảnh hiện trường đã tải lên |
| 22 | `sla_deadline` | `timestamptz` |  | NOT NULL | Hạn xử lý |
| 23 | `rating` | `integer` |  |  | Đánh giá 1–5 sao của người báo đầu |
| 24 | `sla_paused_at` | `timestamptz` |  |  | Thời điểm tạm dừng hạn xử lý (ON_HOLD) |
| 25 | `sla_warned_at` | `timestamptz` |  |  | Thời điểm đã nhắc mốc 75 % |
| 26 | `escalation_level` | `integer` |  | NOT NULL, DEFAULT 0 | Bậc chuyển cấp 0 / 1 / 2 |
| 27 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm tạo |
| 28 | `updated_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm cập nhật gần nhất |
| 29 | `resolved_at` | `timestamptz` |  |  | Thời điểm hoàn thành |
| 30 | `version` | `integer` |  | NOT NULL, DEFAULT 0 | Khóa lạc quan, tăng mỗi lần đổi trạng thái/phân công |

*Bảng 4.7: Đặc tả chi tiết bảng `incidents`*

Ý nghĩa nghiệp vụ của các cột quyết định độ tin cậy, vòng đời, điều phối và cảnh báo khẩn được giải thích trong Bảng 4.8.

| Bảng.cột | Kiểu dữ liệu | Ý nghĩa và ràng buộc nghiệp vụ |
| --- | --- | --- |
| `incidents.id` / `seq` | `text` / `serial` | Mã hiển thị dạng `SC-0128` sinh từ `nextval(seq)` ngay trong giao dịch tạo (`FR-REP-05`). |
| `incidents.version` | `integer` | Khóa lạc quan tăng đơn điệu mỗi khi phân công hoặc đổi trạng thái (`FR-LIFE-03`). |
| `incidents.duplicates` / `follower_ids` | `integer` / `text[]` | Số báo cáo trùng đã gộp và danh sách người báo trùng được quyền xem/chat (`FR-REP-07`). |
| `incidents.ai_*` & `classification_reviewed_*` | `ai_source`, `double precision`, `text`, `timestamptz` | Lưu nguồn phân loại (`LLM`/`RULE_FALLBACK`/`MANUAL`), độ tin cậy, ghi chú và dấu vết đã duyệt (khác `NULL` thì job AI không ghi đè). |
| `incidents.sla_deadline` / `sla_paused_at` / `sla_warned_at` / `escalation_level` | `timestamptz` / `integer` | Trạng thái đồng hồ hạn xử lý; `escalation_level` nhận 0 (chưa), 1 (Trưởng tổ), 2 (Phòng Quản trị). |
| `incident_status_events.meta` | `jsonb` | Lưu bằng chứng quét QR hiện trường `{ presence: { via: "room" \| "equipment", code } }`. |
| `work_reports.materials` / `photos` / `work_min` | `jsonb` / `integer` | Danh sách tối đa 20 dòng vật tư `[{ name, qty }]`, số lượng ảnh và thời gian làm (0–1440 phút). |
| `equipment.code` | `text` | Định dạng `TB-<SLUG PHÒNG>-<NN>` sinh dưới khóa dòng phòng, bất biến khi chuyển phòng. |
| `idempotency_keys.key` / `scope` / `resource_id` | `text` | Khóa chính là `key`; `user_id` và `scope` (`incident.create`, `alert.create`, `equipment.create`…) dùng để từ chối tái sử dụng khóa sai người dùng hoặc sai phạm vi (`409`). |
| `outbox_events.published_at` / `attempts` | `timestamptz` / `integer` | `NULL` là chưa phát; dùng chỉ mục `(published_at, id)` cho `OutboxRelay` và `sync`. |
| `alert_acks.(alert_id, user_id, status)` | Khóa kép + `ack_status` | Đảm bảo mỗi người chỉ có 1 trạng thái mới nhất cho mỗi cảnh báo; `SEEN` không ghi đè `SAFE`/`HELP`. |
| `incidents.photo_urls` / `work_reports.photo_urls` | `jsonb` | Mảng đường dẫn ảnh nhận từ `POST /uploads` (tối đa 5 MB/ảnh, chỉ chấp nhận PNG/JPEG/WebP qua kiểm tra chữ ký tệp). |
| `push_subscriptions.endpoint` | `text` UNIQUE | Endpoint dịch vụ đẩy của trình duyệt; đăng ký lại cùng endpoint thì cập nhật khóa (`ON CONFLICT DO UPDATE`). |
| `bookings.(date, start_min, end_min, status)` | `text` / `integer` / `booking_status` | Khung giờ tính theo phút trong ngày; chỉ duyệt khi không chồng lấn đơn `APPROVED` khác của cùng tài nguyên (khóa dòng `FOR UPDATE`, trả `409`). |
| `attendance_sessions.secret` | `text` | Khóa ngẫu nhiên 128 bit để ký mã QR điểm danh bằng HMAC-SHA256 theo cửa sổ 30 giây. |

*Bảng 4.8: Từ điển dữ liệu các cột trọng tâm của hệ thống*

**Ràng buộc toàn vẹn:** Lược đồ cưỡng chế toàn vẹn ngay ở tầng PostgreSQL bằng các cơ chế sau: (1) **toàn vẹn thực thể** – mọi bảng có khóa chính, `users.email`, `rooms.slug`, `incidents.seq`, `alerts.seq`, `events.slug`, `push_subscriptions.endpoint` và cột `seq` của `bookings`, `maintenance_tasks`, `attendance_sessions`, `lost_found_items` là duy nhất; (2) **toàn vẹn tham chiếu** – 33 khóa ngoại, trong đó `incident_status_events`, `work_reports`, `messages` xóa theo sự cố, `event_registrations` và `attendance_records` xóa theo sự kiện/buổi học, `push_subscriptions` xóa theo tài khoản (`ON DELETE CASCADE`), còn `maintenance_tasks.plan_id` về `NULL` khi xóa kế hoạch (`ON DELETE SET NULL`); (3) **toàn vẹn miền** – 20 kiểu liệt kê `pgEnum` giới hạn giá trị vai trò, trạng thái, ưu tiên, danh mục…, kết hợp `NOT NULL` và giá trị mặc định; (4) **ràng buộc nghiệp vụ** – được thực thi ở tầng dịch vụ trong transaction (khóa lạc quan `version`, khóa dòng `FOR UPDATE`, quy tắc `BR-01`..`BR-12`).

**Chiến lược chỉ mục:** Ngoài chỉ mục của khóa chính và ràng buộc duy nhất, lược đồ khai báo 18 chỉ mục nhắm vào các truy vấn tần suất cao (Bảng 4.9).

| Bảng | Tên chỉ mục | Cột | 
| --- | --- | --- |
| `equipment` | `equipment_room_idx` | `(room_code)` |
| `incidents` | `incidents_status_priority_idx` | `(status, priority)` |
| `incidents` | `incidents_reporter_idx` | `(reporter_id)` |
| `incidents` | `incidents_assignee_idx` | `(assignee_id)` |
| `incidents` | `incidents_sla_idx` | `(sla_deadline)` |
| `incident_status_events` | `status_events_incident_idx` | `(incident_id, at)` |
| `work_reports` | `work_reports_incident_idx` | `(incident_id, created_at)` |
| `messages` | `messages_incident_idx` | `(incident_id, at)` |
| `outbox_events` | `outbox_unpublished_idx` | `(published_at, id)` |
| `alerts` | `alerts_created_idx` | `(created_at)` |
| `audit_logs` | `audit_object_idx` | `(object_type, object_id)` |
| `audit_logs` | `audit_at_idx` | `(at)` |
| `push_subscriptions` | `push_subs_user_idx` | `(user_id)` |
| `bookings` | `bookings_date_status_idx` | `(date, status)` |
| `bookings` | `bookings_requester_idx` | `(requester_id)` |
| `maintenance_tasks` | `maint_tasks_date_idx` | `(scheduled_date)` |
| `maintenance_tasks` | `maint_tasks_plan_idx` | `(plan_id)` |
| `lost_found_items` | `lost_found_kind_idx` | `(kind, status)` |

*Bảng 4.9: Mười tám chỉ mục phục vụ truy vấn tần suất cao*

Lược đồ PostgreSQL được quản lý hoàn toàn bằng 14 tệp migration SQL tuần tự do `drizzle-kit` sinh trong `apps/api/drizzle/` (Bảng 4.10), tuyệt đối không chỉnh sửa thủ công ngoài luồng migration. Toàn bộ 135 phòng thực tế của 8 tầng DAU (bao gồm cả khu vệ sinh `WC <tầng>.<thứ tự>`) được nạp từ `apps/api/src/db/rooms.data.ts` và có bài kiểm thử tự động `rooms-data.test.ts` đối chiếu 1–1 về mã phòng, slug, tầng, khối và dãy với tệp mặt bằng `apps/web/src/lib/floorplan.ts`.

| Migration SQL | Nội dung thay đổi lược đồ |
| --- | --- |
| `0000_init` | Khởi tạo các bảng cốt lõi (`users`, `staff`, `rooms`, `equipment`, `categories`, `sla_policies`, `incidents`, `incident_status_events`, `messages`, `idempotency_keys`, `outbox_events`, `audit_logs`). |
| `0001_ai_hint_duplicates` | Bổ sung cột `ai_hint` (gợi ý xử lý cho KTV) và `duplicates` trên `incidents`. |
| `0002_sla_engine` | Bổ sung các cột `sla_paused_at`, `sla_warned_at`, `escalation_level` phục vụ Bộ giám sát hạn xử lý. |
| `0003_alerts` | Thêm bảng `alerts`, `alert_acks` và các kiểu liệt kê thông báo/cảnh báo khẩn. |
| `0004_classification_review` | Bổ sung giá trị `MANUAL` vào `ai_source` cùng cột `classification_reviewed_at`, `classification_reviewed_by`. |
| `0005_work_reports` | Thêm bảng `work_reports`, kiểu `work_outcome` và cột JSONB `incident_status_events.meta`. |
| `0006_incident_followers` | Bổ sung mảng `incidents.follower_ids` cho nghiệp vụ gộp báo cáo trùng. |
| `0007_alert_audience` | Bổ sung `alerts.audience_ids` và `alerts.target` cho thông báo theo đối tượng. |
| `0008_app_settings` | Thêm bảng `app_settings(key, value jsonb)` lưu cấu hình chế độ giờ làm việc để tính hạn xử lý. |
| `0009_bookings_maintenance` | Thêm bảng `bookings`, `maintenance_plans`, `maintenance_tasks`, bốn kiểu liệt kê và bốn chỉ mục tương ứng. |
| `0010_events_attendance_lostfound` | Thêm bảng `events`, `event_registrations`, `attendance_sessions`, `attendance_records`, `lost_found_items` và năm kiểu liệt kê. |
| `0011_uploads_and_push` | Thêm cột `photo_urls` trên `incidents` và `work_reports`; thêm bảng `push_subscriptions` cho Web Push. |
| `0012_device_loans` | Thêm bảng `device_loans` và cột `push_subscriptions.user_agent`. |
| `0013_attendance_gps` | Thêm tọa độ neo và bán kính (`anchor_lat`, `anchor_lng`, `radius_m` mặc định 50 m) cho `attendance_sessions`; tọa độ và khoảng cách đo được (`lat`, `lng`, `distance_m`) cho `attendance_records`. |

*Bảng 4.10: Tiến hóa lược đồ cơ sở dữ liệu qua 14 tệp migration*

Để kiểm chứng sự khớp nhau giữa quy tắc nghiệp vụ (`BR`) và ràng buộc tầng dữ liệu, dưới đây là bốn kịch bản đối chiếu tính toàn vẹn kèm truy vấn chỉ đọc minh họa:

1. **Chống tạo bản ghi trùng dưới tải đồng thời (`BR-05`, `NFR-02`):** Khi 20 yêu cầu gửi đồng thời cùng một `Idempotency-Key`, khóa chính trên `idempotency_keys(key)` bảo đảm chỉ có đúng 1 khóa được chèn và trỏ tới đúng 1 `incidents.id`.

```sql
SELECT k.key, k.scope, k.resource_id, COUNT(i.id) AS incident_count
FROM idempotency_keys k
LEFT JOIN incidents i ON i.id = k.resource_id
WHERE k.key = :idempotency_key
GROUP BY k.key, k.scope, k.resource_id;
```

2. **Tính nguyên tử giữa dữ liệu sự cố, outbox và nhật ký kiểm toán (`BR-04`, `NFR-03`):** Mọi sự cố đã commit bắt buộc có đồng thời ít nhất một bản ghi `incident.created` trong `outbox_events` và một bản ghi tạo tương ứng trong `audit_logs`.

```sql
SELECT i.id,
  (SELECT COUNT(*) FROM outbox_events o WHERE o.aggregate_id = i.id AND o.type = 'incident.created') AS outbox_cnt,
  (SELECT COUNT(*) FROM audit_logs a WHERE a.object_type = 'incident' AND a.object_id = i.id) AS audit_cnt
FROM incidents i
WHERE i.id = :incident_id;
```

3. **Bảo toàn phản hồi an toàn trong cảnh báo khẩn (`BR-12`):** Mỗi cặp `(alert_id, user_id)` trong `alert_acks` là duy nhất; thao tác mở lại cảnh báo (`SEEN`) sử dụng câu lệnh `ON CONFLICT` có điều kiện để không bao giờ ghi đè ngược `SAFE` hay `HELP`.

```sql
SELECT status, COUNT(*) AS total
FROM alert_acks
WHERE alert_id = :alert_id
GROUP BY status;
```

4. **Kiểm soát tính toàn vẹn khi khóa tài khoản KTV (`BR-01`, `BR-02`):** Trước khi đặt `users.active = false`, tầng dịch vụ kiểm tra không còn sự cố đang mở gắn với KTV đó nhằm tránh bỏ rơi phiếu việc.

```sql
SELECT COUNT(*) AS open_tasks
FROM incidents
WHERE assignee_id = :user_id
  AND status IN ('NEW', 'ASSIGNED', 'ACCEPTED', 'IN_PROGRESS', 'ON_HOLD', 'OVERDUE');
```

## 5. Thiết kế giao tiếp dịch vụ (API) và bảo mật

### 5.1. Quy chuẩn thiết kế API, danh sách API và cấu trúc Request/Response

#### 5.1.1. Quy ước REST API và bảng mã lỗi nghiệp vụ

Toàn bộ API sử dụng định dạng JSON, xác thực đầu vào ở biên bằng Zod 4 thông qua Standard Schema của NestJS 12 (`@Body({ schema })`, `@Query({ schema })`, `@Param(name, { schema })`). Các yêu cầu ghi tạo tài nguyên bắt buộc gửi header `Idempotency-Key` dài 8–64 ký tự (`[A-Za-z0-9_-]`). Các mã trạng thái HTTP và mã lỗi nghiệp vụ chuẩn hóa được tổng hợp trong Bảng 4.11.

| Mã HTTP | Mã lỗi nghiệp vụ tiêu biểu (`code`) | Ý nghĩa và hành vi phía Web Client |
| :-: | --- | --- |
| `200` / `201` | `duplicate: true` / `merged: true` | Thành công; `201` tạo mới, `200` khi gửi lặp cùng khóa lũy đẳng hoặc gộp báo cáo trùng. |
| `400` | `VALIDATION_ERROR` | Dữ liệu sai lược đồ Zod hoặc phát cảnh báo khẩn thiếu `confirm: true`. |
| `401` | `UNAUTHORIZED` | Thiếu/hết hạn JWT hoặc tài khoản bị khóa; web gọi `expireSession()` về màn đăng nhập. |
| `403` | `FORBIDDEN` | Không đủ vai trò `@Roles` hoặc sai tác nhân chuyển trạng thái (ví dụ follower bấm xác nhận). |
| `404` | `NOT_FOUND` | Không tồn tại tài nguyên hoặc người gọi không có quyền xem sự cố (`BR-03`). |
| `409` | `VERSION_CONFLICT`, `SLA_DEADLINE_PAST`, `EQUIPMENT_CHANGED`, `OPEN_INCIDENTS`, `MOVE_BLOCKED`, `ESCALATION_CHANGED`, `MAX_ESCALATION`, `SELF_LOCK`, `OPEN_TASKS`, `EMAIL_TAKEN` | Xung đột trạng thái, phiên bản lạc quan, khóa lũy đẳng dùng sai phạm vi hoặc ràng buộc nghiệp vụ; giao diện hiển thị hộp thoại xác nhận hoặc tự tải lại trạng thái mới nhất. |
| `422` | `PRESENCE_REQUIRED`, `QR_INVALID`, `WRONG_ROOM`, `REPORT_INCOMPLETE` | Tham chiếu không hợp lệ (phòng/thiết bị/KTV ngoài ca) hoặc thiếu điều kiện hiện trường (QR có mặt, báo cáo kết quả). |
| `429` | `RATE_LIMITED` (+ header `Retry-After`) | Vượt ngưỡng đăng nhập sai (5/15 phút) hoặc báo sự cố (10/10 phút); hàng đợi offline giữ lại để gửi sau. |

*Bảng 4.11: Quy ước mã trạng thái HTTP và mã lỗi nghiệp vụ của REST API*

#### 5.1.2. Danh sách endpoint theo phân hệ nghiệp vụ

Hệ thống cung cấp 76 endpoint REST: 40 endpoint của phân hệ sự cố tổ chức theo 6 nhóm chức năng, 7 endpoint tải ảnh và thông báo đẩy, cùng 29 endpoint của sáu phân hệ mở rộng, được tổng hợp trong Bảng 4.12.

| Phân hệ | Phương thức & Đường dẫn | Quyền truy cập | Chức năng chính |
| --- | --- | --- | --- |
| **Xác thực & Tài khoản** | `POST /auth/login`, `GET /auth/me` | Công khai / Đăng nhập | Đăng nhập JWT (rate-limit 5/15p), lấy hồ sơ phiên. |
| | `GET /users`, `POST /users`, `PATCH /users/:id` | `MANAGER` (`POST` + Idem) | Liệt kê tài khoản; thêm tài khoản + mật khẩu tạm; khóa/mở khóa tức thời. |
| **Phòng & Thiết bị** | `GET /rooms`, `GET /rooms/:slug`, `GET /rooms/status` | Công khai | Danh sách 135 phòng, chi tiết phòng, trạng thái màu sự cố cho sơ đồ 8 tầng. |
| | `GET /equipment/:code`, `GET /equipment`, `POST /equipment`, `PATCH /equipment/:code` | Công khai (`:code`) / `MANAGER` | Tra cứu thiết bị qua QR; quản lý thiết bị + thống kê hỏng 90 ngày + khóa lạc quan `expected`. |
| **Sự cố, Điều phối & AI** | `POST /incidents`, `GET /incidents`, `GET /incidents/:id` | Đăng nhập (`POST` + Idem) | Tạo/gộp sự cố (rate-limit 10/10p); lọc danh sách theo vai trò; xem chi tiết + lịch sử + `work_reports`. |
| | `GET /incidents/:id/candidates`, `POST /incidents/:id/assign` | `MANAGER` | Chấm điểm ứng viên KTV trong ca; phân công hoặc phân công lại. |
| | `PATCH /incidents/:id/status`, `POST /incidents/:id/rating` | Theo máy trạng thái / Người báo đầu | Đổi trạng thái kèm `version`, `presence.qr`, `report`; chấm 1–5 sao. |
| | `POST /incidents/:id/escalate` | `MANAGER` | Chuyển cấp thủ công lên bậc kế tiếp kèm lý do và `expectedLevel`. |
| | `POST /incidents/:id/classification/confirm`, `PATCH /incidents/:id/classification` | `MANAGER` | Chấp nhận hoặc sửa tay phân loại AI, tính lại hạn xử lý. |
| **Trao đổi & Cảnh báo** | `POST /incidents/:id/messages` | Người liên quan, `MANAGER` | Gửi tin nhắn trong luồng trao đổi của sự cố. |
| | `GET /alerts/audience`, `POST /alerts`, `GET /alerts`, `POST /alerts/:id/ack`, `GET /alerts/:id/stats`, `POST /alerts/:id/resolve` | `MANAGER` / Đăng nhập | Xem trước người nhận; phát thông báo/cảnh báo khẩn (`confirm: true` + Idem); phản hồi `SEEN`/`SAFE`/`HELP`; thống kê và kết thúc cảnh báo. |
| **Quản trị & Cấu hình** | `GET /stats`, `GET /ai/insights`, `GET /audit-logs`, `GET /audit-logs/events` | `MANAGER` | Dashboard 7d/30d/học kỳ kèm tỷ lệ khai thác tài nguyên đặt chỗ và 4 phòng/thiết bị được đặt nhiều nhất (`resourceUsage`); gợi ý thống kê; tìm kiếm nhật ký và chuỗi sự kiện outbox. |
| | `GET/PUT /sla-policies`, `GET/PUT /sla-settings`, `GET /categories`, `PATCH /categories/:code` | `MANAGER` | Cấu hình thời hạn xử lý, bật/tắt giờ làm việc, chỉnh tổ/ưu tiên/từ khóa danh mục. |
| **Vận hành** | `GET /health` | Công khai | Kiểm tra trạng thái API, PostgreSQL và chế độ hạn xử lý (`bullmq` / `sweep`). |
| **Ảnh & Thông báo đẩy** | `POST /uploads`, `GET /uploads/:name` | Đăng nhập / Công khai | Tải ảnh hiện trường (tối đa 5 MB, chỉ PNG/JPEG/WebP, kiểm tra chữ ký tệp) và phục vụ ảnh theo tên đã chuẩn hóa. |
| | `GET /push/vapid-public-key`, `POST /push/subscribe`, `DELETE /push/subscribe`, `POST /push/unsubscribe`, `POST /push/test` | Công khai (khóa VAPID) / Đăng nhập | Lấy khóa công khai VAPID; đăng ký, hủy đăng ký Web Push của thiết bị; gửi thông báo thử. |
| **Phân hệ mở rộng** | `GET /bookings/resources`, `GET /bookings`, `POST /bookings`, `POST /bookings/:id/approve`, `POST /bookings/:id/reject`, `POST /bookings/:id/cancel` | Đăng nhập (`POST` + Idem) / `MANAGER` duyệt, từ chối | Đặt phòng/thiết bị: `422` khi tài nguyên có sự cố mở hoặc thiết bị không ở trạng thái `OK`; `409` khi trùng khung giờ với đơn đã duyệt. |
| | `GET /maintenance`, `POST /maintenance/plans`, `POST /maintenance/tasks`, `PATCH /maintenance/tasks/:id` | `MANAGER`, `TECHNICIAN` (tạo: `MANAGER`) | Lịch bảo trì theo tuần kèm gợi ý theo luật (thiết bị/phòng có ≥ 2 sự cố trong 90 ngày); tạo kế hoạch, công việc; cập nhật tiến độ. |
| | `GET /events`, `GET /events/:slug`, `POST /events`, `POST /events/:slug/register`, `DELETE /events/:slug/register`, `POST /events/:slug/check-in`, `GET /events/:slug/export` | Đăng nhập / `MANAGER`, `LECTURER` | Đăng ký sự kiện (vượt sức chứa chuyển danh sách chờ, tự đôn khi có người hủy), soát vé, xuất CSV. |
| | `GET /attendance/summary`, `GET /attendance/sessions/active`, `POST /attendance/sessions`, `PATCH /attendance/sessions/:id/gps`, `POST /attendance/sessions/:id/end`, `POST /attendance/sessions/:id/check-in` | Đăng nhập / `LECTURER`, `MANAGER` | Mở buổi điểm danh, mã QR ký HMAC đổi mỗi 30 giây (chấp nhận cả cửa sổ liền trước), tùy chọn xác minh GPS bằng khoảng cách Haversine (`PATCH .../gps` đặt tọa độ neo và bán kính; `check-in` gửi `lat`, `lng`), kết thúc buổi. |
| | `GET /lost-found`, `POST /lost-found`, `PATCH /lost-found/:id/resolve` | Đăng nhập (`POST` + Idem) | Đăng tin nhặt được/đang tìm, xác nhận đã trả. |
| | `GET /campus/loans`, `POST /campus/loans` | Đăng nhập / `LECTURER`, `MANAGER` | Phiếu mượn thiết bị giảng dạy. |
| | `POST /assistant/chat` | Đăng nhập | Trợ lý hỏi đáp: gọi Gemini kèm ngữ cảnh CSDL (giới hạn 4 giây), quá hạn hoặc lỗi thì trả lời theo luật `RULE_DB`; có thể tạo yêu cầu đặt phòng thay người dùng. |

*Bảng 4.12: Tổng hợp danh sách REST API endpoint theo phân hệ*

#### 5.1.3. Cấu trúc Request/Response tiêu biểu

Ví dụ dưới đây minh họa cấu trúc yêu cầu tạo sự cố. Thân yêu cầu được kiểm tra bằng lược đồ Zod `CreateIncidentBody` (`title` 3–200 ký tự, `description` 3–2000 ký tự, `roomCode`, `equipmentCode` tùy chọn, `categoryHint` tùy chọn, `photos` 0–10):

```http
POST /incidents HTTP/1.1
Authorization: Bearer <JWT>
Idempotency-Key: 6f1c2a7e-3b9d-4c55-9a10-2f7d1e8b4c21
Content-Type: application/json

{ "title": "Máy chiếu không lên hình",
  "description": "Máy chiếu không lên hình, lớp đang học",
  "roomCode": "P.302", "equipmentCode": "TB-P302-01", "photos": 1 }
```

Controller trả mã `201` khi tạo mới và `200` khi gửi lặp hoặc gộp trùng, thân phản hồi có dạng `{ id, duplicate, merged, incident }` (trích `incidents.module.ts`):

```json
{ "id": "SC-0129", "duplicate": false, "merged": false,
  "incident": { "id": "SC-0129", "status": "NEW", "priority": "HIGH", "category": "AV", "version": 0, "...": "..." } }
```

Phản hồi lỗi dùng cấu trúc chuẩn của NestJS gồm `statusCode`, `message` và mã nghiệp vụ `code` (Bảng 4.11) để giao diện hiển thị hộp thoại phù hợp. *(Giá trị mã sự cố, khóa và các trường trong ví dụ mang tính minh họa.)*

#### 5.1.4. Giao thức Socket.IO và danh mục 31 sự kiện miền

Mọi kết nối Socket.IO xác thực bằng `{ auth: { token } }`, nhận sự kiện `ready` khi hợp lệ và tự gia nhập phòng `user:<id>` cùng `role:<role>`. Mọi sự kiện miền đều được chuẩn hóa theo gói tin `{ id, type, incidentId, payload, createdAt }` gửi qua tên sự kiện chung `event` để client dễ cập nhật `lastEventId` tăng dần. Danh mục 31 loại sự kiện miền phát qua *Transactional Outbox* (21 loại của phân hệ sự cố, 10 loại của phân hệ mở rộng) được liệt kê trong Bảng 4.13. Sau khi phát Socket.IO, `OutboxRelay` gọi thêm các hàm `onPublished`; `PushService` dùng điểm móc này để chuyển 13 loại sự kiện thành thông báo đẩy theo vai trò người nhận (Bảng 4.14).

| Nhóm | Loại sự kiện (`type`) | Phạm vi người nhận (`audienceOf`) | Dữ liệu chính trong `payload` |
| --- | --- | --- | --- |
| **Sự cố** | `incident.created`, `incident.duplicate_merged` | `role:MANAGER` + người báo / theo dõi / KTV | `roomCode`, `floor`, `category`, `priority`, `slaDeadline`, `duplicates`, `followerId` |
| | `incident.assigned`, `incident.status_changed`, `incident.rated` | `role:MANAGER` + người báo + theo dõi + KTV (+ KTV cũ) | `from`, `to`, `assigneeId`, `previousAssigneeId`, `score`, `version`, `outcome`, `rating` |
| **Hạn xử lý & AI** | `incident.sla_warning`, `incident.escalated` | `role:MANAGER` + người báo + KTV | `slaDeadline`, `escalationLevel`, `version`, `manual`, `reason` |
| | `incident.classified`, `incident.classification_confirmed`, `incident.reclassified` | `role:MANAGER` + người liên quan | `category`, `priority`, `previous`, `aiSource`, `confidence`, `slaDeadline`, `reassignSuggested` |
| **Chat** | `chat.message_sent` | `role:MANAGER` + người báo + theo dõi + KTV | `messageId`, `authorId`, `authorName`, `text` |
| **Cảnh báo** | `alert.sent`, `alert.emergency`, `alert.resolved` | Toàn bộ (`broadcast: true`) hoặc danh sách `audienceIds` | `kind`, `level`, `area`, `title`, `requireAck` |
| | `alert.ack` | Chỉ `role:MANAGER` | `alertId`, `userId`, `status` (`SEEN` / `SAFE` / `HELP`) |
| **Quản trị** | `sla.policy_updated`, `category.updated`, `equipment.created`, `equipment.updated` | Chỉ `role:MANAGER` | `code` / `equipmentCode`, `roomCode`, `diff` / `changes` |
| | `user.created`, `user.updated` | Chỉ `role:MANAGER` *(nếu `active = false`: relay ngắt socket người đó)* | `userId`, `active` |
| **Phân hệ mở rộng** | `event.created`, `lost_found.created` | Toàn bộ (`broadcast: true`) | `eventId`, `slug` / `itemId`, `kind`, `title` |
| | `booking.created`, `booking.approved`, `booking.rejected` | `role:MANAGER` + người đặt (`audienceIds`) | `bookingId`, `userId`, `status`, `reason` |
| | `maintenance.scheduled`, `maintenance.updated`, `event.registered`, `event.waitlist_promoted`, `attendance.checked_in` | Chỉ `role:MANAGER` | `taskId` / `eventId`, `userId` / `sessionId` |

*Bảng 4.13: Danh mục 31 sự kiện miền phát qua Transactional Outbox và Socket.IO*

Socket.IO chỉ tới được người đang mở ứng dụng, nên những sự kiện cần người dùng phản ứng ngay được `PushService` gửi thêm qua Web Push. Bảng 4.14 liệt kê các ngữ cảnh này: mỗi thông báo mang tiêu đề, nội dung ngắn và đường dẫn mở thẳng màn hình xử lý; người nhận là quản lý đang hoạt động (`role = MANAGER`, `active = true`), KTV phụ trách, người báo, người theo dõi hoặc người đặt phòng, và không gửi lại cho chính người tạo ra sự kiện (tin nhắn chat).

| Sự kiện | Điều kiện | Người nhận Web Push | Màn hình mở ra |
| --- | --- | --- | --- |
| `alert.sent`, `alert.emergency` | Mọi thông báo | Đúng người nhận của thông báo (`broadcast` hoặc `audienceIds`) | `/notifications`; cảnh báo khẩn mở `/emergency` |
| `incident.created` | Mức ưu tiên `EMERGENCY` | Quản lý | `/admin/dispatch` |
| `incident.assigned` | Có KTV được giao; khi điều phối lại thì báo cả KTV cũ | KTV mới, KTV cũ | `/tech/:id`, `/tech` |
| `incident.sla_warning` | Đã dùng 75 % thời hạn xử lý | Quản lý, KTV phụ trách | `/admin/incidents`, `/tech/:id` |
| `incident.escalated` | Chuyển cấp | Quản lý, KTV phụ trách | `/admin/incidents`, `/tech/:id` |
| `incident.status_changed` | Mọi lần đổi trạng thái | Người báo và người theo dõi | `/incidents/:id` |
| | Sang `OVERDUE` | Quản lý, KTV phụ trách | `/admin/incidents`, `/tech/:id` |
| | Sang `ON_HOLD` | Quản lý | `/admin/incidents` |
| | Sang `RESOLVED`, hoặc bị trả lại từ `AWAITING_CONFIRMATION` về `IN_PROGRESS` | KTV phụ trách | `/tech/:id` |
| `incident.duplicate_merged` | Có báo cáo trùng mới; từ 4 báo cáo trở lên thì báo cả quản lý | KTV phụ trách, quản lý | `/tech/:id`, `/admin/incidents` |
| `incident.reclassified` | Mức ưu tiên mới là `HIGH` hoặc `EMERGENCY` | KTV phụ trách | `/tech/:id` |
| `chat.message_sent` | Tin nhắn mới (trừ người gửi) | KTV phụ trách; người báo và người theo dõi; quản lý nếu sự cố chưa có KTV và người báo nhắn | `/tech/:id`, `/incidents/:id`, `/admin/incidents` |
| `booking.created` | Có đơn đặt phòng/mượn thiết bị mới | Quản lý | `/admin/bookings` |
| `booking.approved`, `booking.rejected` | Đơn được duyệt hoặc từ chối (kèm lý do) | Người đặt | `/booking` |

*Bảng 4.14: Ngữ cảnh gửi Web Push theo sự kiện và vai trò người nhận*

### 5.2. Cơ chế xác thực và phân quyền theo vai trò (RBAC)

Luồng xác thực gồm ba bước: (1) `POST /auth/login` cấp JWT ký HS256, hạn mặc định 8 giờ; (2) mọi yêu cầu REST gửi `Authorization: Bearer <token>`, kết nối Socket.IO gửi `auth.token`; (3) `AuthGuard` đăng ký toàn cục xác minh chữ ký, **đọc lại tài khoản từ bảng `users` ở mỗi yêu cầu** để kiểm tra `active` và vai trò hiện hành (`BR-01`), nên việc khóa tài khoản có hiệu lực ngay mà không chờ token hết hạn. Endpoint công khai (đăng nhập, tra cứu phòng/thiết bị qua QR, `/health`) được đánh dấu `@Public`.

Phân quyền kết hợp hai tầng: **RBAC** qua decorator `@Roles(...)` giới hạn endpoint theo vai trò (ví dụ chỉ `MANAGER` được gọi điều phối, cấu hình, phát cảnh báo), và **ABAC** theo quan hệ với từng sự cố trong `IncidentsService#getVisible` (người báo đầu, người theo dõi, KTV được giao). Người không liên quan nhận `404` thay vì `403` để không lộ sự tồn tại của sự cố (`BR-03`). Ma trận quyền chi tiết theo vai trò đã trình bày tại Bảng 3.28; các lớp bảo mật bổ trợ được tổng hợp dưới đây.

Hệ thống triển khai cơ chế phòng vệ theo chiều sâu ở cả tầng xác thực, phân quyền, bảo vệ đầu vào và chống lạm dụng tần suất như tổng hợp trong Bảng 4.15.

| Lớp bảo mật | Cơ chế thiết kế | Chi tiết hiện thực |
| --- | --- | --- |
| **Mật khẩu & Đăng nhập** | Băm bcrypt + so sánh thời gian hằng số (`DUMMY_HASH`) | Không trả `password_hash`; chống dò tìm email hợp lệ qua độ trễ phản hồi. |
| **Token phiên (JWT)** | Ký HS256 (`JWT_SECRET`), hạn mặc định 8 giờ | Ở chế độ `NODE_ENV=production`, API từ chối khởi động nếu `JWT_SECRET` thiếu, dùng giá trị mẫu hoặc ngắn hơn 32 ký tự (`jwtSecret()`). |
| **Phân quyền RBAC + ABAC** | `AuthGuard` toàn cục + `@Roles` + `getVisible` | Đọc lại `users.active`/`role` mỗi yêu cầu; khóa tài khoản ngắt socket ngay; ẩn sự cố người khác bằng `404`. |
| **Giới hạn tần suất (`NFR-11`)** | Cửa sổ cố định trên Redis (`rl:*`), dự phòng bộ nhớ | 5 lần đăng nhập sai / 15 phút theo `(IP, email)`; 10 sự cố mới / 10 phút theo tài khoản (không đếm yêu cầu gửi lặp cùng `Idempotency-Key`); trả `429 + Retry-After`. |
| **Đầu vào & Xuất tệp** | Zod 4 Standard Schema + chống CSV Injection | Giới hạn độ dài mọi chuỗi, kiểm tra định dạng mã bằng regex (`SC-\d{4,}`); xuất CSV UTF-8 BOM kèm tiền tố chống công thức Excel; khóa CORS & Socket.IO theo `WEB_ORIGIN`. |

*Bảng 4.15: Tổng hợp kiến trúc bảo mật nhiều lớp của hệ thống*

## 6. Thiết kế giao diện người dùng (UI/UX)

### 6.1. Nguyên tắc thiết kế và sơ đồ điều hướng màn hình

Giao diện toàn hệ thống dùng chung quy chuẩn thiết kế và hệ thống mã màu nhằm bảo đảm tính nhất quán giữa di động và desktop:
- **Hệ thống màu ngữ nghĩa cố định:** Màu thương hiệu (`brand`) cho hành động chính; màu cam nhấn (`accent`) dành riêng cho luồng báo sự cố; đỏ (`danger`) cho mức khẩn cấp và quá hạn xử lý; xanh lá (`success`) cho hoàn thành và vai trò kỹ thuật viên; tím (`violet`) cho đề xuất AI và bảng điểm điều phối.
- **Khả năng truy cập (`NFR-13`):** Toàn bộ vùng chạm nút bấm đạt tối thiểu 44 × 44 px, mọi nút chỉ có biểu tượng (`lucide-react`) đều khai báo `aria-label`, chữ phụ đảm bảo tỷ lệ tương phản tối thiểu 3:1, không sử dụng emoji trong giao diện nghiệp vụ.
- **Sơ đồ mặt bằng 8 tầng số hóa (`lib/floorplan.ts`):** Mô phỏng đúng cấu trúc khối nhà, dãy phòng và khu vệ sinh của 135 phòng học/chức năng; tự động tô màu phòng đang có sự cố theo mức ưu tiên cao nhất từ `GET /rooms/status` và làm mới mỗi 30 giây hoặc khi có sự kiện Socket.IO.
- **Thiết kế đáp ứng đa khổ màn hình (`NFR-14`):** Điện thoại dùng khung `--app-w` (430 px, giãn 640 px trên máy tính bảng từ 768 px); từ 1024 px trở lên, màn hình Sinh viên/Giảng viên tự động chuyển sang giao diện Web với thanh điều hướng bên `WebSideNav`, thanh tìm kiếm `WebTopBar` và lưới nhiều cột, còn cổng Quản trị dùng thanh menu trái 260 px (thu gọn thành ngăn kéo dưới 1024 px).

Sơ đồ điều hướng trong Ảnh 4.29 thể hiện các route chính theo từng vai trò sau khi đăng nhập: người báo đi từ Trang chủ qua quét QR, trang phòng tới biểu mẫu báo sự cố (rẽ sang hàng đợi ngoại tuyến khi mất mạng) và theo dõi sự cố; kỹ thuật viên đi theo chuỗi Việc của tôi → Chi tiết phiếu → Báo kết quả; quản lý truy cập tám màn hình nghiệp vụ qua menu trái của cổng Quản trị. Các màn hình của phân hệ mở rộng (đặt phòng, sự kiện, điểm danh, đồ thất lạc, bảo trì, trợ lý) nằm ngoài luồng sự cố nên được gom thành một nhánh riêng.

![Ảnh 4.29: Sơ đồ điều hướng màn hình theo vai trò](diagrams/svg/dia-37-navigation.svg)

*Ảnh 4.29: Sơ đồ điều hướng màn hình theo vai trò*

### 6.2. Wireframe giao diện phân hệ Người báo và Kỹ thuật viên

Wireframe được vẽ ở mức độ trung thực thấp (đen trắng, dữ liệu giữ chỗ) nhằm chốt bố cục và luồng thao tác trước khi áp dụng hệ thống màu và token giao diện. Ảnh 4.30 trình bày ba màn hình cốt lõi của người báo: Trang chủ với lưới lối tắt và thanh điều hướng có nút quét QR ở giữa, biểu mẫu báo sự cố tự điền vị trí từ QR kèm hộp đánh giá sơ bộ của AI, và màn hình theo dõi – trao đổi theo sự cố có thanh tiến trình 4 bước cùng khu vực nghiệm thu.

![Ảnh 4.30: Wireframe phân hệ Người báo — Trang chủ, Báo sự cố, Theo dõi](diagrams/svg/dia-38-wf-reporter.svg)

*Ảnh 4.30: Wireframe phân hệ Người báo — Trang chủ, Báo sự cố, Theo dõi*

Ảnh 4.31 trình bày ba màn hình của kỹ thuật viên: danh sách việc với thống kê nhanh và đồng hồ hạn xử lý còn lại trên từng phiếu, chi tiết phiếu với đồng hồ đếm ngược, thông tin phòng – thiết bị, gợi ý của AI và tiến trình bốn bước (bước “Có mặt tại phòng” bắt buộc quét QR), và biểu mẫu báo kết quả với ba lựa chọn đã khắc phục / tạm hoãn / trả việc.

![Ảnh 4.31: Wireframe phân hệ KTV — Việc của tôi, Chi tiết phiếu, Báo kết quả](diagrams/svg/dia-39-wf-tech.svg)

*Ảnh 4.31: Wireframe phân hệ KTV — Việc của tôi, Chi tiết phiếu, Báo kết quả*

### 6.3. Wireframe giao diện phân hệ Quản lý / Điều phối

Cổng Quản trị dùng bố cục hai vùng: menu trái cố định 8 mục nghiệp vụ và vùng nội dung. Màn Tổng quan vận hành (Ảnh 4.32) gồm bộ chọn kỳ thống kê, nút phát thông báo khẩn, bốn thẻ KPI, biểu đồ sự cố theo khu vực, hộp gợi ý thống kê và bảng sự cố cần điều phối.

![Ảnh 4.32: Wireframe cổng Quản lý — Tổng quan vận hành](diagrams/svg/dia-40-wf-admin-dashboard.svg)

*Ảnh 4.32: Wireframe cổng Quản lý — Tổng quan vận hành*

Màn Điều phối nhân viên (Ảnh 4.33) đặt hàng chờ sự cố ở trên, bảng điểm ứng viên hiển thị công thức và bốn thành phần điểm của từng KTV ở giữa, kèm cột khối lượng công việc trong ngày; quyết định phân công cuối cùng luôn do người điều phối bấm chọn.

![Ảnh 4.33: Wireframe cổng Quản lý — Điều phối nhân viên](diagrams/svg/dia-41-wf-admin-dispatch.svg)

*Ảnh 4.33: Wireframe cổng Quản lý — Điều phối nhân viên*

## 7. Thiết kế triển khai hệ thống

### 7.1. Sơ đồ triển khai (Deployment Diagram)

Kiến trúc triển khai vật lý (Ảnh 4.34) tách hai nơi chạy. Ứng dụng web Next.js (PWA) được build và phục vụ trên Vercel. Phần có trạng thái chạy trên một VPS bằng `docker-compose.prod.yml`: container API NestJS (ảnh `Dockerfile.api` Node 22, tự chạy migration trước khi khởi động, cổng nội bộ `127.0.0.1:4100`), PostgreSQL 16 và Redis 7 có kiểm tra sức khỏe, cùng volume lưu ảnh tải lên. Nginx đứng trước API làm reverse proxy (TLS, nâng cấp WebSocket cho `/socket.io/`, giới hạn thân yêu cầu 10 MB). API gọi ra ngoài tới Gemini API (phân loại, trợ lý) và dịch vụ Web Push của trình duyệt. Workflow `.github/workflows/deploy-api.yml` build ảnh API, đẩy lên GitHub Container Registry rồi SSH vào VPS để kéo ảnh mới và khởi động lại container `api`. Mức độ hoàn thành của từng thành phần được trình bày tại Chương V, mục 5.1.

![Ảnh 4.34: Sơ đồ triển khai (Deployment Diagram) Vercel và VPS](diagrams/svg/dia-36-deployment.svg)

*Ảnh 4.34: Sơ đồ triển khai (Deployment Diagram) Vercel và VPS*

### 7.2. Yêu cầu môi trường triển khai

Bảng 4.16 tổng hợp yêu cầu phần mềm và dịch vụ cho môi trường triển khai theo cấu hình thiết kế của hệ thống.

| Thành phần | Yêu cầu | Ghi chú |
| --- | --- | --- |
| Node.js / pnpm | Node.js ≥ 20, pnpm 10 | Môi trường phát triển và đo đạc dùng Node.js 22.14.0 |
| PostgreSQL | Phiên bản 16 | Dev và VPS dùng ảnh `postgres:16-alpine` (VPS giới hạn 512 MB RAM); có thể dùng dịch vụ quản lý tương thích |
| Redis | Phiên bản 7 | Dùng cho BullMQ và giới hạn tần suất; không cấu hình `REDIS_URL` thì hạn xử lý chỉ chạy vòng quét đối soát |
| Reverse proxy | Nginx hỗ trợ TLS và nâng cấp WebSocket | Mẫu cấu hình `deploy/nginx-api.conf`; `docker-compose.prod.yml` đặt `TRUST_PROXY=1` để lấy IP thật cho giới hạn đăng nhập |
| Container | Docker Engine + Docker Compose | Ảnh API dựng từ `Dockerfile.api` (Node 22-alpine, hai giai đoạn), lưu trên GitHub Container Registry |
| Ứng dụng web | Vercel (hoặc máy chủ Node chạy `next start`) | Lệnh build `pnpm build:web`; biến `NEXT_PUBLIC_API_URL` trỏ tới API |
| Trình duyệt người dùng | Hỗ trợ Service Worker và IndexedDB | Background Sync hoạt động trên Chrome/Edge; trình duyệt khác tự gửi lại khi có sự kiện `online` |
| Dịch vụ AI (tùy chọn) | Khóa Gemini API | Bỏ trống `AI_PROVIDER` thì hệ thống chỉ dùng luật từ khóa |
| Máy chủ | Mục tiêu 2 vCPU theo `NFR-06` | API đã chạy trên VPS nhưng chưa đo lại RQ2 trên máy chủ này (xem Chương V, mục 5.3) |

*Bảng 4.16: Yêu cầu môi trường triển khai*

Các biến môi trường chính của dịch vụ API và ứng dụng web được tổng hợp trong Bảng 4.17; giá trị bí mật phải được cấu hình riêng cho môi trường triển khai.

| Biến | Mặc định / ví dụ | Ý nghĩa |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://…/dau_campus` | Chuỗi kết nối PostgreSQL |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | chuỗi ngẫu nhiên ≥ 32 ký tự, `8h` | Khóa ký JWT (production từ chối khóa yếu) và hạn token |
| `PORT`, `WEB_ORIGIN` | `4000`, `http://localhost:3000` | Cổng API; nguồn web được phép (CORS và Socket.IO) |
| `REDIS_URL`, `SLA_SWEEP_MS` | `redis://localhost:6379`, `60000` | Redis cho BullMQ; chu kỳ vòng quét hạn xử lý (0 = tắt) |
| `OUTBOX_POLL_MS` | `200` | Chu kỳ quét của `OutboxRelay` (0 = tắt relay) |
| `DEDUPE_WINDOW_MIN` | `120` | Cửa sổ gộp báo cáo trùng (phút) |
| `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_TIMEOUT_MS` | rỗng, rỗng, rỗng, `3000` | Cấu hình phân loại Gemini và giới hạn thời gian |
| `SLA_HOLIDAYS` | rỗng | Ngày lễ bổ sung cho chế độ giờ làm việc |
| `RATE_LIMIT`, `RATE_LOGIN_MAX`, `RATE_LOGIN_WINDOW_S`, `RATE_INCIDENT_MAX`, `RATE_INCIDENT_WINDOW_S` | rỗng, `5`, `900`, `10`, `600` | Giới hạn tần suất (`RATE_LIMIT=off` khi chạy benchmark) |
| `TRUST_PROXY` | rỗng | Số tầng proxy tin cậy |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | rỗng, `gemini-flash-latest` | Trợ lý hỏi đáp; bỏ trống thì trợ lý chỉ trả lời theo luật `RULE_DB` |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | rỗng | Cặp khóa ký Web Push; bỏ trống thì không gửi thông báo đẩy |
| `POSTGRES_PASSWORD`, `API_HOST_PORT`, `API_IMAGE` (Compose) | `postgres`, `4100`, ảnh `ghcr.io/…/dau-smart-campus-api:latest` | Biến của `docker-compose.prod.yml` trên VPS, đọc kèm tệp `.env.prod` |
| `NEXT_PUBLIC_API_URL` (web) | rỗng hoặc URL API | Rỗng: chế độ trình diễn; có giá trị: chế độ API thật |

*Bảng 4.17: Biến môi trường cấu hình hệ thống*

## 8. Tổng kết chương

Chương IV đã thiết kế hệ thống theo kiến trúc ba tầng hướng sự kiện với năm nguyên tắc cốt lõi, trong đó tầng giao diện dùng một bộ nhớ trạng thái duy nhất cho hai chế độ vận hành và hàng đợi ngoại tuyến, tầng nghiệp vụ tách logic quyết định thành hàm thuần và bảo đảm độ tin cậy bằng gộp trùng dưới khóa dòng, *Transactional Outbox*, thuật toán điều phối có trọng số, Bộ giám sát hạn xử lý hai lớp và phân loại AI có dự phòng. Hai mươi sơ đồ tuần tự, bốn sơ đồ lớp, thiết kế cơ sở dữ liệu 26 bảng (hai ERD, lược đồ quan hệ, phân tích chuẩn hóa, ràng buộc toàn vẹn, 18 chỉ mục, 14 migration), đặc tả 76 endpoint REST và 31 loại sự kiện Socket.IO, cơ chế xác thực RBAC/ABAC, sơ đồ điều hướng, bốn wireframe và thiết kế triển khai Vercel – VPS đã tạo đủ căn cứ cho việc hiện thực và kiểm thử ở Chương V.

---

<div style="page-break-before: always;"></div>

# CHƯƠNG V: XÂY DỰNG VÀ KIỂM THỬ HỆ THỐNG

Chương này trình bày môi trường phát triển và cấu trúc mã nguồn, quá trình hiện thực cơ sở dữ liệu, tầng nghiệp vụ và tầng giao diện, kết quả xây dựng các chức năng qua giao diện thực tế, kịch bản và kết quả kiểm thử, cuối cùng là hiện trạng triển khai và kết quả ba thực nghiệm đánh giá RQ1–RQ3. Số liệu trong chương được lấy từ các lần kiểm thử và thực nghiệm được mô tả ở các mục tương ứng.

## 1. Môi trường phát triển và cấu trúc mã nguồn dự án

Môi trường phát triển và đo đạc được tổng hợp trong Bảng 5.1 (thông tin phần cứng trích từ tệp kết quả thực nghiệm `bench/rq1`).

| Hạng mục | Cấu hình |
| --- | --- |
| Hệ điều hành | Windows (Windows_NT 10.0.26300, x64) |
| Phần cứng | CPU AMD Ryzen AI 7 H 350 (16 luồng), RAM 30 GB |
| Nền tảng chạy | Node.js 22.14.0, pnpm 10 |
| Cơ sở dữ liệu và hàng đợi | PostgreSQL 16 và Redis 7 chạy bằng Docker Compose (`postgres:16-alpine`, `redis:7-alpine`) |
| Kiểm thử | Vitest 5.1.2, Supertest 7.3.2, Playwright 1.65.2 (Chromium) |
| Tích hợp và triển khai liên tục | GitHub Actions (`.github/workflows/ci.yml` kiểm tra; `deploy-api.yml` build ảnh Docker và triển khai API lên VPS) |

*Bảng 5.1: Môi trường phát triển và kiểm thử*

Hệ thống được quản lý tập trung trong một monorepo sử dụng `pnpm 10` và `Node.js 22` (yêu cầu tối thiểu Node 20+), với cấu trúc thư mục tách bạch rõ tầng giao diện, tầng dịch vụ, thực nghiệm và tài liệu đặc tả:

```text
dau-smart-campus/
├── apps/
│   ├── api/                 # NestJS 12 (ESM) + Drizzle ORM + PostgreSQL + BullMQ + Socket.IO
│   │   ├── drizzle/         # 14 migration SQL (0000_init → 0013_attendance_gps)
│   │   ├── src/db/          # schema.ts (26 bảng, 20 enum), rooms.data.ts (135 phòng), seed.ts
│   │   ├── src/domain/      # 8 module hàm thuần: lifecycle, dispatch, sla, classify, presence, dedupe, audience, labels
│   │   ├── src/<module>/    # lõi: auth, incidents, rooms, alerts, admin, ai, sla, realtime, uploads, push, health
│   │   │                    # mở rộng: bookings, maintenance, events, attendance, lost-found, campus, assistant
│   │   └── test/            # 5 bộ kiểm thử Vitest (domain, ai, rooms-data, api.e2e, out-of-scope.e2e)
│   └── web/                 # Next.js 16 (App Router) + React 19 + Zustand + Tailwind 4 + PWA
│       ├── public/sw.js     # Service Worker viết tay (cache-first static, network-first nav, Background Sync)
│       └── src/             # 45 route App Router, components/ (ui, mobile, web, admin), lib/
├── bench/                   # 3 bộ thực nghiệm độc lập có khả năng tái lập: rq1/, rq2/, rq3/
├── scripts/                 # 6 script kiểm thử trình duyệt (e2e-realtime/admin/tech/facilities/offline, check-responsive)
├── docs/                    # srs.md, system-design.md, design-system.md, screenshots/, diagrams/, report.md
├── deploy/nginx-api.conf    # mẫu reverse proxy Nginx cho API (WebSocket /socket.io/)
├── Dockerfile.api           # ảnh API Node 22-alpine hai giai đoạn, chạy migration khi khởi động
├── docker-compose.prod.yml  # API + PostgreSQL 16 + Redis 7 trên VPS (127.0.0.1:4100)
└── docker-compose.yml       # PostgreSQL 16 + Redis 7 cho môi trường phát triển & kiểm thử
```

Quy trình tích hợp liên tục (`.github/workflows/ci.yml`) chạy tự động trên mỗi lần đẩy mã với hai luồng kiểm tra bắt buộc (luồng triển khai `deploy-api.yml` được mô tả ở mục 5.1):
- **Luồng `api`:** Khởi chạy dịch vụ PostgreSQL 16 và Redis 7 thật, chạy lần lượt `pnpm --filter api typecheck` → `pnpm test:api` → `pnpm --filter api build`.
- **Luồng `web`:** Chạy lần lượt `next typegen` → `tsc --noEmit` → `eslint src` → `pnpm build:web` (kiểm chứng cả chế độ demo và chế độ API).

## 2. Hiện thực hệ thống

### 2.1. Xây dựng cơ sở dữ liệu

Cơ sở dữ liệu được xây dựng theo hướng *schema-as-code*: lược đồ khai báo bằng TypeScript trong `apps/api/src/db/schema.ts`, sau đó `drizzle-kit` sinh tệp migration SQL (`pnpm --filter api db:generate`) vào thư mục `apps/api/drizzle/`. Quy trình khởi tạo gồm hai lệnh: `pnpm db:migrate` áp dụng tuần tự 14 migration và `pnpm db:seed` nạp dữ liệu khởi tạo gồm 135 phòng cố định, 7 danh mục sự cố, 4 chính sách hạn xử lý, 9 tài khoản trình diễn (1 sinh viên, 1 giảng viên, 6 kỹ thuật viên, 1 quản lý) kèm 6 hồ sơ KTV (5 người trong ca), một số thiết bị và sự cố minh họa, cùng dữ liệu mẫu cho cả sáu phân hệ mở rộng (đặt phòng, kế hoạch và công việc bảo trì, sự kiện và lượt đăng ký, buổi điểm danh, đồ thất lạc, phiếu mượn thiết bị). Ở môi trường production, ảnh Docker tự chạy `dist/db/migrate.js` trước khi khởi động API nên lược đồ luôn khớp phiên bản mã. Hai bảng hạ tầng quan trọng nhất của luận điểm độ tin cậy được khai báo như đoạn trích sau:

```ts
/** Khoá idempotency của request ghi (RQ1): cùng khoá → trả kết quả cũ, không tạo lại */
export const idempotencyKeys = pgTable("idempotency_keys", {
  key: text("key").primaryKey(),
  userId: text("user_id").notNull(),
  scope: text("scope").notNull(),
  resourceId: text("resource_id").notNull(),
  createdAt: createdAt(),
});

/** Transactional outbox: ghi cùng transaction với dữ liệu nghiệp vụ, relay đọc và phát đi (RQ1) */
export const outboxEvents = pgTable(
  "outbox_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    type: text("type").notNull(),
    aggregateId: text("aggregate_id").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    createdAt: createdAt(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
  },
  (t) => [index("outbox_unpublished_idx").on(t.publishedAt, t.id)],
);
```

### 2.2. Xây dựng tầng xử lý nghiệp vụ (Backend)

Mỗi mô-đun NestJS gồm controller (khai báo route, decorator `@Roles`, lược đồ Zod), service (đọc dữ liệu, gọi hàm miền, ghi trong một `db.transaction`) và các provider nền. Mọi thao tác ghi gọi hàm `emit(tx, type, aggregateId, payload)` để chèn sự kiện vào `outbox_events` trong cùng transaction; service không bao giờ phát Socket.IO trực tiếp. Đoạn trích dưới đây là vòng lặp của `OutboxRelay` (`realtime.module.ts`) lấy lô sự kiện chưa phát bằng `FOR UPDATE SKIP LOCKED`:

```ts
  async tick(batch = 100): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    try {
      return await this.db.transaction(async (tx) => {
        const rows = await tx
          .select()
          .from(outboxEvents)
          .where(isNull(outboxEvents.publishedAt))
          .orderBy(asc(outboxEvents.id))
          .limit(batch)
          .for("update", { skipLocked: true });
        // … phát qua EventsGateway, cập nhật published_at hoặc tăng attempts/last_error
```

Thuật toán điều phối được hiện thực là một hàm thuần trong `domain/dispatch.ts`, dùng chung cho API, kiểm thử đơn vị và bộ mô phỏng RQ3:

```ts
export const WEIGHTS = { skill: 0.35, load: 0.25, distance: 0.2, speed: 0.2 } as const;

export function scoreCandidates(category: CategoryCode, floor: number, staff: Candidate[]): Score[] {
  return staff
    .map((s) => {
      const skill = s.skills[category] ?? 0.1;
      const load = Math.min(s.openTasks / Math.max(s.capacity, 1), 1);
      const distance = 1 - Math.min(Math.abs(s.floor - floor), 7) / 7;
      const score = WEIGHTS.skill * skill + WEIGHTS.load * (1 - load) + WEIGHTS.distance * distance + WEIGHTS.speed * s.speed;
      return { userId: s.userId, name: s.name, team: s.team, skill, load, distance, speed: s.speed, score: Math.round(score * 1000) / 1000 };
    })
    .sort((a, b) => b.score - a.score);
}
```

Các mô-đun bổ sung sau giai đoạn lõi tuân theo cùng khuôn mẫu controller – service – một transaction kèm outbox và audit log. `UploadsService` nhận ảnh dạng data URL, kiểm tra kích thước (≤ 5 MB) và chữ ký tệp (PNG, JPEG, WebP) trước khi ghi với tên UUID; đường dẫn ảnh được lưu vào `incidents.photo_urls` và `work_reports.photo_urls`. `PushService` lưu đăng ký Web Push và đăng ký một hàm `onPublished` vào `OutboxRelay`, nhờ đó thông báo đẩy cũng chỉ được gửi sau khi sự kiện đã commit; hàm này chuyển 13 loại sự kiện thành thông báo theo vai trò (Bảng 4.14), tra thêm người theo dõi sự cố hoặc danh sách quản lý đang hoạt động khi cần. Sáu mô-đun phân hệ mở rộng tái dùng hạ tầng sẵn có: `BookingsService` khóa dòng phòng/thiết bị bằng `FOR UPDATE` khi duyệt để chặn hai đơn chồng khung giờ, và từ chối tài nguyên đang có sự cố mở; `EventsService` chuyển người đăng ký vượt sức chứa sang danh sách chờ và đôn người đầu hàng chờ khi có người hủy; `AttendanceService` sinh mã QR bằng HMAC-SHA256 trên số thứ tự cửa sổ 30 giây, chấp nhận cả cửa sổ liền trước để bù trễ quét; `MaintenanceService` đề xuất công việc cho thiết bị hoặc phòng có từ hai sự cố trở lên trong 90 ngày (luật, không dùng LLM); `AssistantService` gọi Gemini kèm ngữ cảnh truy vấn từ CSDL với giới hạn 4 giây và rơi về câu trả lời theo luật khi lỗi.

### 2.3. Xây dựng giao diện người dùng (Frontend)

Giao diện được xây dựng bằng React 19 trên Next.js 16, Tailwind CSS 4 với hệ thống token màu ngữ nghĩa, biểu tượng `lucide-react`, biểu mẫu React Hook Form + Zod, biểu đồ `recharts` và quét QR bằng `html5-qrcode`. Mỗi action trong `lib/store.ts` tương ứng một API hoặc sự kiện miền; ở chế độ API, action gọi `lib/remote.ts`, còn sự kiện realtime nhận qua `lib/realtime.ts` được áp vào cùng bộ nhớ trạng thái. Đoạn trích sau từ `lib/offline-queue.ts` cho thấy việc gửi báo cáo luôn kèm `Idempotency-Key` sinh từ phía client, nhờ đó gửi lại sau khi mất mạng không tạo bản ghi trùng:

```ts
export async function postReport(r: QueueRecord): Promise<SendResult> {
  const token = apiMode ? loadSession()?.token : undefined;
  const res = await fetch(apiMode ? `${API_URL}/incidents` : "/api/incidents", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": r.idempotencyKey,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ title: r.title, description: r.description, roomCode: r.roomCode, equipmentCode: r.equipmentCode, photos: r.photos }),
  });
  if (!res.ok) {
    if (isPermanent(res.status)) throw new QueueRejected(res.status, await errorMessage(res));
    throw new Error(`HTTP ${res.status}`);
  }
  const data = (await res.json()) as { id: string; duplicate: boolean };
  return { idempotencyKey: r.idempotencyKey, id: data.id, duplicate: data.duplicate };
}
```

Lỗi `4xx` mang tính vĩnh viễn (trừ `401`, `408`, `429`) được đánh dấu `QueueRejected`: bản ghi đó hiện trạng thái “Không gửi được” kèm lý do từ máy chủ và không chặn các bản ghi phía sau, còn lỗi mạng hoặc `5xx` được giữ lại để thử lại. Các màn hình của phân hệ mở rộng dùng cùng cơ chế hai chế độ: chế độ trình diễn đọc dữ liệu mẫu, chế độ API gọi các endpoint tương ứng qua `lib/api.ts` và `lib/campus-api.ts`; `lib/push.ts` đăng ký Service Worker với dịch vụ Web Push bằng khóa VAPID lấy từ API.

## 3. Kết quả xây dựng các chức năng (Giao diện thực tế)

Các màn hình dưới đây được chụp từ ứng dụng đang chạy. Một số ảnh được chụp ở chế độ dữ liệu trình diễn nên số liệu hiển thị là dữ liệu mẫu.

### 3.1. Giao diện đăng nhập và quản lý tài khoản

Màn hình đăng nhập (Ảnh 5.1) dùng email trường và mật khẩu, kèm các nút đăng nhập nhanh theo vai trò phục vụ trình diễn. Màn Tài khoản & phân quyền của cổng Quản trị (Ảnh 5.2) liệt kê tài khoản theo vai trò, đơn vị, trạng thái (hoạt động / tạm khóa) và hiển thị ma trận quyền theo chức năng.

![Ảnh 5.1: Màn hình Đăng nhập trên thiết bị di động](screenshots/mobile-login.png)

*Ảnh 5.1: Màn hình Đăng nhập trên thiết bị di động*

![Ảnh 5.2: Màn hình Tài khoản và phân quyền của cổng Quản trị](screenshots/admin-users.png)

*Ảnh 5.2: Màn hình Tài khoản và phân quyền của cổng Quản trị*

### 3.2. Giao diện chức năng dành cho Người báo và Kỹ thuật viên

Trang chủ di động (Ảnh 5.3) cung cấp lối tắt quét mã QR, danh sách sự cố đang theo dõi theo thời gian thực và thông báo khu vực mới nhất. Sơ đồ mặt bằng 8 tầng (Ảnh 5.4) số hóa đủ 135 phòng học/chức năng theo mặt bằng thật của DAU (bao gồm các khu vệ sinh `WC <tầng>.<thứ tự>`) và tô màu theo trạng thái sự cố từ `GET /rooms/status`. Biểu mẫu báo sự cố (Ảnh 5.5) điền sẵn phòng/thiết bị từ QR, cho phép nhập mô tả, chọn loại gợi ý và tự động chuyển vào hàng đợi IndexedDB khi mất mạng.

![Ảnh 5.3: Màn hình Trang chủ Sinh viên / Giảng viên trên thiết bị di động](screenshots/mobile-home.png)

*Ảnh 5.3: Màn hình Trang chủ Sinh viên / Giảng viên trên thiết bị di động*

![Ảnh 5.4: Màn hình Sơ đồ mặt bằng 8 tầng tô màu theo trạng thái sự cố](screenshots/mobile-map.png)

*Ảnh 5.4: Màn hình Sơ đồ mặt bằng 8 tầng tô màu theo trạng thái sự cố*

![Ảnh 5.5: Màn hình Báo sự cố gắn sẵn thông tin phòng/thiết bị từ mã QR](screenshots/mobile-report.png)

*Ảnh 5.5: Màn hình Báo sự cố gắn sẵn thông tin phòng/thiết bị từ mã QR*

Sau khi gửi, người báo thấy dòng thời gian dọc gồm các mốc Đã tiếp nhận (kèm kết quả AI phân loại), Đã phân công, Đang xử lý và Hoàn thành & đánh giá; cùng dòng thời gian này được đặt ở đầu luồng chat của sự cố để người báo vừa theo dõi tiến độ vừa trao đổi trực tiếp với điều phối, kỹ thuật viên (Ảnh 5.6); khi quản lý phát cảnh báo khẩn, thiết bị của người nhận chuyển sang trang cảnh báo toàn màn hình với nút phản hồi an toàn (Ảnh 5.7). Danh sách Yêu cầu của tôi (`/incidents`) hiển thị cả đơn đặt phòng/mượn thiết bị của chính người dùng kèm trạng thái duyệt.

![Ảnh 5.6: Màn hình Theo dõi và trao đổi theo sự cố](screenshots/mobile-incident-detail.png)

*Ảnh 5.6: Màn hình Theo dõi và trao đổi theo sự cố*

![Ảnh 5.7: Màn hình Cảnh báo khẩn toàn màn và phản hồi an toàn](screenshots/mobile-emergency.png)

*Ảnh 5.7: Màn hình Cảnh báo khẩn toàn màn và phản hồi an toàn*

Với kỹ thuật viên, màn Việc của tôi (Ảnh 5.8) hiển thị số việc đang mở, sắp quá hạn, đã xong và danh sách phiếu kèm thời gian hạn xử lý còn lại; thanh tiêu đề có nút bật/tắt thông báo đẩy để KTV nhận việc mới cả khi đã đóng ứng dụng, kèm lối tắt tới công việc bảo trì định kỳ được giao (`/tech/maintenance`, đọc từ `GET /maintenance`).

![Ảnh 5.8: Màn hình Việc của tôi của Kỹ thuật viên](screenshots/mobile-tech-list.png)

*Ảnh 5.8: Màn hình Việc của tôi của Kỹ thuật viên*

Màn hình xử lý công việc của kỹ thuật viên (`/tech/[id]`, Ảnh 5.9) hiển thị đồng hồ đếm ngược hạn xử lý, gợi ý kiểm tra từ AI, nút nhận việc, luồng quét QR xác nhận có mặt tại đúng phòng (`/r/slug` hoặc `/e/code`, hỗ trợ camera, chọn ảnh QR hoặc gõ mã dưới nhãn), và biểu mẫu báo kết quả kèm vật tư, thời gian thực hiện, ghi chú hoặc tạm hoãn/trả việc.

![Ảnh 5.9: Màn hình chi tiết phiếu công việc của Kỹ thuật viên tại hiện trường](screenshots/mobile-tech-task.png)

*Ảnh 5.9: Màn hình chi tiết phiếu công việc của Kỹ thuật viên tại hiện trường*

Sau khi khắc phục, kỹ thuật viên chọn kết quả, chụp ảnh sau xử lý, khai vật tư, thời gian làm và ghi chú trên màn Báo kết quả (Ảnh 5.10).

![Ảnh 5.10: Màn hình Báo kết quả xử lý của Kỹ thuật viên](screenshots/mobile-tech-complete.png)

*Ảnh 5.10: Màn hình Báo kết quả xử lý của Kỹ thuật viên*

### 3.3. Giao diện chức năng dành cho Quản lý / Điều phối

Cổng Quản trị phục vụ Phòng Quản trị gồm bốn màn hình trọng tâm minh họa từ Ảnh 5.11 đến Ảnh 5.14: **Dashboard tổng quan** (Ảnh 5.11) hiển thị KPI 7 ngày/30 ngày/học kỳ, so sánh kỳ trước, sự cố theo khu vực, hàng đợi cần điều phối và gợi ý thống kê; **Màn Điều phối** (Ảnh 5.12) trình bày hàng chờ sự cố (gồm cả `OVERDUE`), bảng điểm 4 ứng viên KTV hàng đầu theo công thức có trọng số và tải việc hiện tại; **Màn Thông báo & Cảnh báo khẩn** (Ảnh 5.13) hỗ trợ chọn phạm vi đối tượng, xem trước số người nhận, bước xác nhận bắt buộc trước khi phát và thống kê an toàn; **Màn Cơ sở vật chất & QR** (Ảnh 5.14) quản lý thiết bị theo 135 phòng cố định, tính số lần hỏng 90 ngày từ sự cố thật, tải QR PNG và in nhãn hàng loạt khổ A4 (3 × 5 nhãn/trang).

![Ảnh 5.11: Màn hình Dashboard thống kê và giám sát tổng quan cổng Quản trị](screenshots/admin-dashboard.png)

*Ảnh 5.11: Màn hình Dashboard thống kê và giám sát tổng quan cổng Quản trị*

![Ảnh 5.12: Màn hình Điều phối sự cố kèm bảng điểm ứng viên kỹ thuật viên](screenshots/admin-dispatch.png)

*Ảnh 5.12: Màn hình Điều phối sự cố kèm bảng điểm ứng viên kỹ thuật viên*

![Ảnh 5.13: Màn hình Phát thông báo theo khu vực và Cảnh báo khẩn có xác nhận](screenshots/admin-alerts.png)

*Ảnh 5.13: Màn hình Phát thông báo theo khu vực và Cảnh báo khẩn có xác nhận*

![Ảnh 5.14: Màn hình Quản lý cơ sở vật chất, thiết bị và xuất mã QR](screenshots/admin-facilities.png)

*Ảnh 5.14: Màn hình Quản lý cơ sở vật chất, thiết bị và xuất mã QR*

Ngoài bốn màn hình trên, cổng Quản trị còn có màn Quản lý sự cố với bộ lọc và xuất CSV (Ảnh 5.15), màn Cấu hình hạn xử lý & danh mục với thời hạn theo mức ưu tiên, chế độ giờ làm việc và bảng danh mục – từ khóa luật dự phòng (Ảnh 5.16), và màn Nhật ký hệ thống tra cứu `audit_logs` (Ảnh 5.17). Trên điện thoại, bảng điều phối và danh sách sự cố chuyển sang dạng thẻ, bộ lọc gom vào một nút biểu tượng và bốn thẻ KPI nằm trên cùng một hàng; thanh trên cùng có menu điều hướng và nút bật/tắt thông báo đẩy cho quản lý.

![Ảnh 5.15: Màn hình Quản lý sự cố của cổng Quản trị](screenshots/admin-incidents.png)

*Ảnh 5.15: Màn hình Quản lý sự cố của cổng Quản trị*

![Ảnh 5.16: Màn hình Cấu hình hạn xử lý và danh mục sự cố](screenshots/admin-sla.png)

*Ảnh 5.16: Màn hình Cấu hình hạn xử lý và danh mục sự cố*

![Ảnh 5.17: Màn hình Nhật ký hệ thống](screenshots/admin-audit.png)

*Ảnh 5.17: Màn hình Nhật ký hệ thống*

## 4. Kiểm thử hệ thống

### 4.1. Mục tiêu và phương pháp kiểm thử

Mục tiêu kiểm thử là xác nhận (1) các chức năng đáp ứng yêu cầu `FR-*`, (2) API tuân thủ hợp đồng và các mã lỗi nghiệp vụ, (3) phân quyền RBAC/ABAC chặn đúng truy cập trái phép và (4) các cơ chế độ tin cậy giữ được tính đúng khi gửi lặp, tranh chấp đồng thời hoặc lỗi giữa chừng. Kiểm thử được tổ chức theo bốn mức (Bảng 5.2), trong đó kiểm thử tích hợp chạy trên PostgreSQL 16 và Redis 7 thật thay vì giả lập cơ sở dữ liệu.

| Mức kiểm thử | Công cụ | Đối tượng | Phương pháp |
| --- | --- | --- | --- |
| Đơn vị | Vitest | 8 mô-đun hàm thuần `domain/`, mô-đun AI, dữ liệu 135 phòng | Hộp trắng: kiểm tra từng nhánh của máy trạng thái, công thức điều phối, tính hạn xử lý, luật phân loại |
| Tích hợp API | Vitest + Supertest + Socket.IO client | 76 endpoint của phân hệ sự cố và phân hệ mở rộng, outbox, Bộ giám sát hạn xử lý, Socket.IO | Hộp đen trên ứng dụng NestJS thật với CSDL kiểm thử `dau_campus_test` |
| Đầu-cuối (E2E) | Playwright (Chromium) | Luồng nghiệp vụ trên trình duyệt thật nối API thật | Kịch bản theo vai trò: người báo, KTV, quản lý |
| Giao diện đa thiết bị | Playwright | Các màn hình chính ở 360 / 768 / 1024 / 1440 px | Đo tràn ngang tự động |

*Bảng 5.2: Các mức kiểm thử, công cụ và phương pháp*

### 4.2. Bảng kịch bản kiểm thử (Test Case)

Các kịch bản kiểm thử dưới đây được trích từ bộ kiểm thử tự động `apps/api/test/api.e2e.test.ts` và `apps/api/test/out-of-scope.e2e.test.ts` (mỗi dòng ứng với một hoặc một nhóm ca kiểm thử có tên tương ứng trong tệp). Cột kết quả ghi nhận lần chạy toàn bộ bộ kiểm thử ngày 07/12/2026: **5/5 tệp, 132/132 ca kiểm thử đạt**. Các kịch bản được chia thành ba nhóm: kiểm thử chức năng (Bảng 5.3), kiểm thử API và độ tin cậy (Bảng 5.4), kiểm thử phân quyền và bảo mật (Bảng 5.5).

| Mã | Kịch bản | Dữ liệu / điều kiện | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- | :-: |
| `TC-F01` | Đi hết vòng đời sự cố | Tạo → phân công → nhận → QR có mặt → báo kết quả → xác nhận | Ghi đủ lịch sử trạng thái và tin nhắn hệ thống | Đạt |
| `TC-F02` | Điều phối chấm điểm | Sự cố nước tầng 2 | Tổ điện nước đứng đầu bảng điểm; phân công phát sự kiện | Đạt |
| `TC-F03` | Gộp báo cáo trùng | Báo lại cùng thiết bị khi sự cố còn mở | Gộp vào sự cố cũ, người báo sau thành người theo dõi | Đạt |
| `TC-F04` | Không gộp sai | Khác danh mục / khác thiết bị / đã xong / quá 2 giờ | Tạo sự cố mới | Đạt |
| `TC-F05` | Quét QR có mặt | QR sai phòng, rồi QR đúng phòng/thiết bị | Sai: `422`, không ghi gì; đúng: `IN_PROGRESS` | Đạt |
| `TC-F06` | Báo kết quả | Thiếu ghi chú/ảnh; bị trả lại rồi báo lần hai | `422 REPORT_INCOMPLETE`; lần hai lưu báo cáo mới | Đạt |
| `TC-F07` | Tạm hoãn dừng hạn xử lý | `ON_HOLD` qua hạn rồi tiếp tục | Không quá hạn khi tạm hoãn; hạn lùi đúng thời gian dừng | Đạt |
| `TC-F08` | Mốc hạn xử lý tự động | Qua 75 %, quá hạn, quá hạn thêm 2 giờ | Nhắc một lần; `OVERDUE` + bậc 1; bậc 2 | Đạt |
| `TC-F09` | Chuyển cấp thủ công | 0 → 1 → 2, bấm lặp | Không nhảy bậc khi bấm lặp; hạn xử lý không hạ bậc | Đạt |
| `TC-F10` | Duyệt / sửa phân loại AI | Chấp nhận, sửa tay, nâng mức làm hạn rơi vào quá khứ | Nguồn `MANUAL`; `409 SLA_DEADLINE_PAST`, đồng ý thì lưu và đặt quá hạn | Đạt |
| `TC-F11` | Cảnh báo khẩn | Phát, nhận qua Socket.IO, phản hồi SAFE/HELP, kết thúc | Thống kê đúng; kết thúc cảnh báo | Đạt |
| `TC-F12` | Quản lý thiết bị | Thêm, đổi trạng thái, chuyển phòng khi còn sự cố mở | Mã sinh theo phòng; `409 OPEN_INCIDENTS / MOVE_BLOCKED`; chuyển phòng giữ mã | Đạt |
| `TC-F13` | Ảnh hiện trường | Tải ảnh PNG thật, đọc lại, gắn vào sự cố | Ảnh được phục vụ lại qua `GET /uploads/:name`; đường dẫn lưu trong `photo_urls` | Đạt |
| `TC-F14` | Đặt phòng | Gửi lặp cùng khóa; phòng đang có sự cố; duyệt; đơn thứ hai trùng giờ | Một đơn duy nhất; `422` khi phòng có sự cố; duyệt thành công; đơn trùng bị `409` | Đạt |
| `TC-F15` | Sự kiện có sức chứa | Đăng ký vượt sức chứa rồi có người hủy | Người vượt vào `WAITLIST`; tự được đôn lên khi có chỗ | Đạt |
| `TC-F16` | Điểm danh QR + GPS | Token HMAC đúng cửa sổ; token sai; phiên yêu cầu GPS: thiếu tọa độ, cách ~550 m, trong bán kính | Token sai bị từ chối; `422 GPS_REQUIRED`, `422 GPS_OUT_OF_RANGE`; trong bán kính ghi nhận có mặt kèm `distance_m` ≤ 50 | Đạt |
| `TC-F17` | Bảo trì, đồ thất lạc, trợ lý | Tạo công việc bảo trì và hoàn thành; đăng tin và đánh dấu đã trả; hỏi trợ lý | Trạng thái cập nhật đúng; trợ lý trả lời từ dữ liệu thật | Đạt |
| `TC-F18` | Web Push, realtime đặt phòng và tỷ lệ khai thác | Lấy khóa VAPID, đăng ký rồi hủy; phát thông báo thường và cảnh báo khẩn; duyệt/từ chối đơn đặt phòng; đọc thống kê | Đăng ký/hủy thành công; `alert.sent` và `alert.emergency` kích hoạt Web Push đúng người nhận; người đặt (và chỉ người đặt) nhận sự kiện đặt phòng, bù được qua `sync`; Dashboard có `resourceUtilization` | Đạt |

*Bảng 5.3: Kịch bản kiểm thử chức năng*

| Mã | Kịch bản | Dữ liệu / điều kiện | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- | :-: |
| `TC-A01` | Thiếu `Idempotency-Key` hoặc dữ liệu sai | `POST /incidents` | `400` | Đạt |
| `TC-A02` | Gửi lại cùng khóa | Hai lần cùng khóa | Một sự cố và một sự kiện outbox | Đạt |
| `TC-A03` | 20 yêu cầu song song cùng khóa | Bắn đồng thời | Đúng 1 bản tạo mới | Đạt |
| `TC-A04` | Người khác dùng lại khóa | Khóa của người dùng A, gửi bởi B | `409` | Đạt |
| `TC-A05` | Lỗi giữa transaction | Gây lỗi sau khi chèn khóa | Không còn khóa, sự cố hay outbox | Đạt |
| `TC-A06` | Phiên bản cũ | Hai người cùng đổi trạng thái | Người sau nhận `409` | Đạt |
| `TC-A07` | Realtime qua outbox | Người liên quan / không liên quan; ngắt rồi kết nối lại | Chỉ người liên quan nhận; kết nối lại bù được sự kiện | Đạt |
| `TC-A08` | Vòng quét đối soát hạn xử lý | Nhiều sự cố đến hạn, chạy lại lần hai | Bắt đủ sự cố; lần hai không làm gì thêm | Đạt |
| `TC-A09` | BullMQ | Đặt lịch lặp | Job chạy đúng hạn, không tạo job trùng | Đạt |
| `TC-A10` | AI lỗi / quá giờ / JSON sai | Client LLM giả lập lỗi | Giữ phân loại theo luật, audit ghi lý do | Đạt |
| `TC-A11` | Giới hạn tạo sự cố | Vượt ngưỡng; gửi lại cùng khóa | `429`; gửi lặp không bị tính | Đạt |
| `TC-A12` | 10 yêu cầu thêm thiết bị song song | Cùng phòng, khóa khác nhau | 10 mã liên tiếp, không trùng | Đạt |

*Bảng 5.4: Kịch bản kiểm thử API và độ tin cậy*

| Mã | Kịch bản | Dữ liệu / điều kiện | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- | :-: |
| `TC-P01` | Sai mật khẩu | Email đúng/sai | `401`, không lộ email tồn tại | Đạt |
| `TC-P02` | Thiếu token; sinh viên gọi API điều phối | Không token; token `STUDENT` | `401`; `403` | Đạt |
| `TC-P03` | KTV xem sự cố không liên quan | Token `TECHNICIAN` | Bị chặn (không xem được) | Đạt |
| `TC-P04` | Chỉ người báo được đánh giá | Người khác chấm sao; chấm khi chưa xong | Bị từ chối | Đạt |
| `TC-P05` | Cảnh báo khẩn | Thiếu xác nhận; người không phải quản lý phát | Bị từ chối; chỉ quản lý phát được | Đạt |
| `TC-P06` | Token Socket.IO sai | Kết nối với token không hợp lệ | Bị ngắt kết nối | Đạt |
| `TC-P07` | Đăng nhập sai liên tiếp | Vượt 5 lần | `429` kèm `Retry-After`, email khác không ảnh hưởng | Đạt |
| `TC-P08` | Khóa tài khoản | Khóa người đang có token | Token cũ `401`, đăng nhập `401`; mở khóa dùng lại được | Đạt |
| `TC-P09` | Tự khóa / khóa KTV còn việc | Quản lý tự khóa; khóa KTV có việc mở | `409 SELF_LOCK`; `409 OPEN_TASKS` | Đạt |
| `TC-P10` | Duyệt phân loại | Vai trò không phải quản lý | Bị từ chối | Đạt |

*Bảng 5.5: Kịch bản kiểm thử phân quyền và bảo mật*

### 4.3. Kết quả và đánh giá kiểm thử

Toàn bộ tầng nghiệp vụ thuần và tầng API được kiểm chứng tự động bằng Vitest trên PostgreSQL 16 và Redis 7 thật (không giả lập cơ sở dữ liệu). Bảng 5.6 tổng hợp năm bộ kiểm thử backend và kết quả thực thi đã xác nhận.

| Bộ kiểm thử | Tệp nguồn | Phạm vi kiểm chứng chính | Kết quả |
| --- | --- | --- | :-: |
| **Domain thuần** | `apps/api/test/domain.test.ts` | Máy trạng thái `TRANSITIONS`, công thức `scoreCandidates` (tổng trọng số = 1), `classifyByRules` (ngữ cảnh đang học), `verifyPresence` (QR đúng/sai phòng), `checkReport`, `matchDuplicate`, `addWorkingMinutes` (giờ làm việc/ngày lễ), `nextEscalationLevel`, `resolveAudience`, giới hạn tần suất. | Đạt |
| **AI phân loại** | `apps/api/test/ai.test.ts` | Gọi Gemini API thành công, quá thời gian (`AI_TIMEOUT_MS`), lỗi mạng, JSON sai schema Zod rơi về `RULE_FALLBACK` và ghi `audit_logs`. | Đạt |
| **Đối chiếu 135 phòng** | `apps/api/test/rooms-data.test.ts` | Khớp 1–1 về mã phòng, `slug`, tầng, khối và dãy giữa `apps/api/src/db/rooms.data.ts` và `apps/web/src/lib/floorplan.ts`. | Đạt |
| **Tích hợp API E2E** | `apps/api/test/api.e2e.test.ts` | 40 endpoint của phân hệ sự cố trên PostgreSQL/Redis thật: bảo mật `JWT_SECRET` production, `DUMMY_HASH`, 20 request song song cùng `Idempotency-Key`, gộp trùng 120 phút, khóa lạc quan 409, lỗi giữa transaction rollback sạch, hạn xử lý BullMQ + Sweep, chuyển cấp thủ công, duyệt phân loại AI, quản lý thiết bị + khóa `expected`, cảnh báo khẩn + `ack`, rate-limit 429, khóa tài khoản tức thời. | Đạt |
| **Phân hệ mở rộng, ảnh và Web Push** | `apps/api/test/out-of-scope.e2e.test.ts` | Đặt phòng (lũy đẳng, chặn phòng có sự cố, chặn trùng lịch), bảo trì, sự kiện có danh sách chờ, điểm danh HMAC kèm GPS, đồ thất lạc, trợ lý, tải ảnh PNG thật, đăng ký Web Push, Web Push cho thông báo/cảnh báo khẩn, realtime đặt phòng tới người đặt và tỷ lệ khai thác tài nguyên. | Đạt (tổng 132/132 test qua) |

*Bảng 5.6: Tổng hợp bộ kiểm thử đơn vị và tích hợp backend (Vitest)*

Ở tầng tích hợp Web + API thật, năm kịch bản E2E và một kịch bản kiểm tra hiển thị bằng Playwright/Node trong thư mục `scripts/` đã được chạy kiểm chứng toàn trình, tổng hợp trong Bảng 5.7.

| Kịch bản | Tệp thực thi | Luồng nghiệp vụ được xác minh trên trình duyệt thật | Kết quả |
| --- | --- | --- | :-: |
| **Realtime & Offline** | `scripts/e2e-realtime.mjs` | SV báo sự cố (cả trực tuyến và ngoại tuyến IndexedDB), QL điều phối, KTV nhận việc, chat 2 chiều + đếm tin chưa đọc trên `/messages`, gộp báo cáo trùng, sơ đồ `/map` tô màu phòng thật, khóa SV đang mở web bị đăng xuất ngay. | Đạt |
| **Kỹ thuật viên hiện trường** | `scripts/e2e-tech.mjs` | KTV nhận việc, chặn QR sai phòng (422), quét đúng QR phòng/thiết bị (`IN_PROGRESS`), tạm hoãn/tiếp tục, báo kết quả kèm vật tư/ảnh (`work_reports`), trả việc về hàng chờ. | Đạt |
| **Quản trị & hạn xử lý** | `scripts/e2e-admin.mjs` | Duyệt/sửa phân loại AI kèm cảnh báo hạn quá khứ, chuyển cấp thủ công, cấu hình hạn xử lý & giờ làm việc, sửa danh mục, tạo/khóa tài khoản, phát cảnh báo theo đối tượng, xuất CSV sự cố & nhật ký. | Đạt |
| **Hàng đợi ngoại tuyến** | `scripts/e2e-offline.mjs` | Hai báo cáo nằm sẵn trong IndexedDB (bản sai đứng trước bản hợp lệ): bản hợp lệ vẫn được gửi, bản sai hiện “Không gửi được” kèm lý do từ máy chủ, xóa khỏi hàng đợi không quay lại sau khi tải trang; tin nhắn gửi lỗi `500` giữ nguyên nội dung và gửi lại được. | Đạt |
| **CSVC & In nhãn QR** | `scripts/e2e-facilities.mjs` | Tra cứu QR `/r/slug` và `/e/code`, thêm/sửa/chuyển thiết bị có khóa `expected`, trang in nhãn A4 (15 nhãn/trang). | Đạt |
| **Hiển thị đa khổ màn hình** | `scripts/check-responsive.mjs` | Kiểm tra toàn bộ các màn hình chính (mobile, web desktop, admin, trang in) tại 4 độ rộng `360`, `768`, `1024`, `1440 px` — **0 màn hình tràn ngang**. | Đạt |

*Bảng 5.7: Kết quả kiểm thử E2E trên trình duyệt và hiển thị đa thiết bị*

**Đánh giá:** Lần chạy ngày 07/12/2026 trên PostgreSQL 16 và Redis 7 cho kết quả 132/132 ca đạt (74 ca tích hợp API phân hệ sự cố, 9 ca phân hệ mở rộng – ảnh – Web Push, 34 ca miền thuần, 12 ca AI, 3 ca dữ liệu phòng) trong khoảng 28 giây. Bộ kiểm thử bao phủ toàn bộ nhóm yêu cầu bắt buộc (M) và các quy tắc nghiệp vụ `BR-01`..`BR-12`. Hạn chế còn lại: chưa có phép đo độ phủ mã (code coverage) định lượng, kịch bản hai `OutboxRelay` song song chưa được kiểm thử thực nghiệm, và kiểm thử E2E chạy ở chế độ `next dev` nên chưa kiểm tra tự động Background Sync khi đóng tab.

## 5. Triển khai và đánh giá kết quả thực nghiệm

### 5.1. Hiện trạng triển khai

Hệ thống chạy ở hai môi trường. Môi trường phát triển và kiểm thử dùng `docker-compose.yml` (PostgreSQL 16, Redis 7) kết hợp `pnpm dev:api` (`:4000`) và `pnpm dev:web` (`:3000`); mọi phép đo RQ1–RQ3 ở mục 5.2–5.4 được thực hiện tại đây. Môi trường production theo kiến trúc ở Chương IV, mục 7.1 (Ảnh 4.34) đã hoàn thành phần máy chủ: ảnh `Dockerfile.api` được workflow `deploy-api.yml` build, đẩy lên GitHub Container Registry và tự triển khai qua SSH lên VPS mỗi khi nhánh `main` có thay đổi ở `apps/api`; stack `docker-compose.prod.yml` (API, PostgreSQL 16, Redis 7) đang chạy, `GET /health` trả `{"status":"ok","db":"ok","sla":"bullmq"}`, và CSDL production đã nạp dữ liệu mẫu. Hai việc còn lại của `NFR-16` là trỏ tên miền kèm chứng chỉ HTTPS cho Nginx, và đặt `NEXT_PUBLIC_API_URL`, `WEB_ORIGIN` để ứng dụng web trên Vercel gọi API thật; trước khi xong hai việc này, bản web công khai chỉ chạy ở chế độ trình diễn.

Các phép đo RQ1–RQ3 dưới đây được thực hiện ở commit `c01b324` (06/12/2026), trước khi bổ sung ảnh hiện trường, Web Push, sáu phân hệ mở rộng và bản sửa hàng đợi ngoại tuyến (bản ghi bị máy chủ từ chối vĩnh viễn không còn chặn hàng đợi). Thuật toán điều phối và vòng lặp `OutboxRelay.tick` không đổi sau commit này; hàng đợi ngoại tuyến và hàm tạo sự cố có thay đổi nhỏ nên kết quả RQ1 cần được chạy lại để xác nhận trên mã hiện hành.

### 5.2. Thực nghiệm đánh giá độ tin cậy — RQ1 (`bench/rq1`)

#### 5.2.1. Thiết kế ba kịch bản thực nghiệm

Bộ thực nghiệm `bench/rq1/run.mjs` chạy trên API và ứng dụng web thật kết nối tới cơ sở dữ liệu PostgreSQL 16 độc lập (`dau_bench_rq`), gắn dấu vết duy nhất (`marker: RQ1-20261206062935-wdnz0`) để đối chiếu trực tiếp từng dòng trong CSDL mà không dựa vào giả lập:
- **Môi trường đo:** Windows_NT 10.0.26300 x64, CPU AMD Ryzen AI 7 H 350 (16 luồng), RAM 30 GB, Node.js v22.14.0, PostgreSQL 16 chạy trong Docker trên cùng máy (commit `c01b324`, đặt `RATE_LIMIT=off` và `DEDUPE_WINDOW_MIN=0` để mỗi báo cáo là một bản ghi độc lập đếm được).
- **Kịch bản 1 (`offline-replay`):** Tự động điền và gửi **100 báo cáo** qua biểu mẫu thật `/report/p302` trên trình duyệt Chromium (Playwright): 50 báo cáo lẻ gửi khi trình duyệt ở trạng thái offline, 50 báo cáo chẵn gửi khi API không truy cập được; tải lại trang sau mỗi báo cáo để xác minh tính bền vững của IndexedDB. Khi khôi phục mạng, proxy thực nghiệm **cắt bỏ phản hồi HTTP sau khi server đã commit** theo chu kỳ cứ 5 phản hồi cắt 1 (`RQ1_DROP_EVERY = 5`), buộc client tưởng gửi lỗi và gửi lại cùng `Idempotency-Key`.
- **Kịch bản 2 (`idempotency`):** Bắn **20 yêu cầu `POST /incidents` đồng thời** mang cùng một `Idempotency-Key` vào API.
- **Kịch bản 3 (`outbox-restart`):** Chạy API với `OUTBOX_POLL_MS = 0` (tắt relay), tạo một sự cố mới (commit vào `incidents` + `outbox_events`), sau đó **kết thúc cưỡng bức tiến trình API**, khởi động tiến trình API mới (relay 200 ms) và đo thời gian phục hồi phát sự kiện cũng như khả năng client nhận bù qua `sync`.

#### 5.2.2. Kết quả đo đạc và phân tích giới hạn

Kết quả trích xuất trực tiếp từ `bench/rq1/results/2026-12-06T06-32-36-213Z.md` được trình bày trong Bảng 5.8.

| Kịch bản | Chỉ số đo | Kết quả thực tế | Đối chiếu kỳ vọng |
| --- | --- | ---: | --- |
| `offline-replay` | Báo cáo gửi qua form (`/report/p302`) | 100 báo cáo | 50 offline + 50 API unreachable (44 596 ms) |
| `offline-replay` | Hàng đợi IndexedDB trước khi có mạng | 100 báo cáo | Server có đúng 0 bản ghi trước khi đồng bộ |
| `offline-replay` | Tổng số `POST /incidents` gửi lên | 124 yêu cầu | Gồm 24 lượt gửi lại do cắt phản hồi sau commit |
| `offline-replay` | Số báo cáo bị mất (`lost`) | **0 báo cáo** | Đạt (`NFR-01`: 0 mất) |
| `offline-replay` | Số báo cáo bị trùng (`duplicate`) | **0 báo cáo** | Đạt (`NFR-01`: 0 trùng dù cắt 24 phản hồi) |
| `offline-replay` | Tồn đọng IndexedDB sau gửi lại (`pending`) | **0 báo cáo** | Hàng đợi trống sạch sau 25 vòng tải trang |
| `offline-replay` | Sai lệch mã `sentAs` giữa Client và DB | **0 mã** | Khớp tuyệt đối 100/100 mã `SC-xxxx` |
| `idempotency` | 20 yêu cầu song song cùng 1 khóa (200,9 ms) | 1 `201 Created` + 19 `200 duplicate` | **1 bản ghi duy nhất** trong DB (`NFR-02` đạt) |
| `outbox-restart` | Sự kiện commit trước khi kill API | 1 sự kiện | Nằm bền vững trong `outbox_events` |
| `outbox-restart` | Tự động phát lại sau khởi động tiến trình mới | **1 sự kiện (2 360 ms)** | Gồm cả thời gian khởi động API (`NFR-03` đạt) |
| `outbox-restart` | Client nhận bù sự kiện qua `sync` | **1 sự kiện (0 trùng)** | Đạt (`NFR-07`) |

*Bảng 5.8: Kết quả thực nghiệm đánh giá độ tin cậy RQ1 (`bench/rq1`)*

**Phân tích và giới hạn phép đo RQ1:** Kết quả khẳng định chuỗi bảo vệ *IndexedDB + `Idempotency-Key` + Transactional Outbox + `sync`* đạt **0 mất, 0 trùng** trong cả ba kịch bản lỗi nghiêm trọng (mất mạng, cắt phản hồi sau commit, tranh chấp đồng thời và dừng cưỡng bức tiến trình). Ba giới hạn cần ghi nhận trung thực: (1) Harness chạy web ở chế độ `next dev` nên Service Worker không đăng ký — phép đo xác minh đường gửi lại `flushQueue()` khi mở lại trang, chưa đo tự động Background Sync khi đóng tab; (2) Tổng thời gian gửi lại 120 743 ms chủ yếu đến từ thời gian harness chờ ổn định 2 giây sau mỗi vòng tải trang, không phải độ trễ xử lý của API; (3) Kịch bản hai `OutboxRelay` chạy song song (`NFR-04`) mới được bảo đảm qua thiết kế `FOR UPDATE SKIP LOCKED`, chưa chạy phép đo đa tiến trình thực nghiệm.

### 5.3. Thực nghiệm đánh giá độ trễ thời gian thực — RQ2 (`bench/rq2`)

#### 5.3.1. Thiết lập thực nghiệm

Bộ đo `bench/rq2/run.mjs` (marker `RQ2-20261206063248-u0gka`, commit `c01b324`) mở đồng thời lần lượt **50, 200 và 500 kết nối Socket.IO** đã xác thực JWT trên transport WebSocket, phát lần lượt **30 cảnh báo khẩn đã xác nhận** (`POST /alerts`) cho mỗi mức tải (cách nhau 300 ms, `OUTBOX_POLL_MS = 200 ms`). Độ trễ đầu-cuối được đo bằng cùng đồng hồ đơn điệu `performance.now()` trong cùng tiến trình từ thời điểm bắt đầu gửi `POST /alerts` đến thời điểm từng client nhận sự kiện `alert.emergency` — do đó bao gồm trọn vẹn độ trễ HTTP, giao dịch PostgreSQL, thời gian chờ vòng quét outbox (phân bố đều trong khoảng $0\text{–}200\text{ ms}$, trung bình ~100 ms) và thời gian đẩy Socket.IO.

#### 5.3.2. Kết quả phân vị p50/p95/p99 và phân tích giới hạn

Kết quả đo đạc trên tổng cộng 22 500 lượt nhận sự kiện (90 cảnh báo khẩn) trích từ `bench/rq2/results/2026-12-06T06-33-34-526Z.md` được trình bày trong Bảng 5.9 và trực quan hóa qua biểu đồ phân vị tại Ảnh 5.18.

| Số client đồng thời | Lượt nhận / kỳ vọng | Mất | Trùng | Thời gian kết nối (ms) | p50 (ms) | p95 (ms) | p99 (ms) | Max (ms) | POST p95 (ms) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **50** | 1 500 / 1 500 | 0 | 0 | 159,4 | 102,4 | **116,0** | 179,6 | 180,5 | 60,5 |
| **200** | 6 000 / 6 000 | 0 | 0 | 835,0 | 99,9 | **114,4** | 120,4 | 132,7 | 56,6 |
| **500** | 15 000 / 15 000 | 0 | 0 | 1 780,7 | 92,1 | **116,7** | 264,8 | 273,6 | 57,2 |

*Bảng 5.9: Độ trễ đầu-cuối phát cảnh báo khẩn ở 3 mức tải (RQ2)*

![Ảnh 5.18: Phân vị độ trễ đầu-cuối p50/p95/p99 theo số kết nối đồng thời (RQ2)](diagrams/svg/chart-rq2-latency.svg)

*Ảnh 5.18: Phân vị độ trễ đầu-cuối p50/p95/p99 theo số kết nối đồng thời (RQ2)*

**Phân tích kết quả và giới hạn phép đo RQ2:** Ở cả ba mức tải 50, 200 và 500 client đồng thời, toàn bộ 22 500 lượt nhận đều thành công (**0 mất, 0 trùng**) và 90/90 bản ghi outbox được đánh dấu phát đầy đủ. Độ trễ trung vị `p50` ổn định quanh 92–102 ms và phân vị `p95` giữ vững mức **114,4–116,7 ms** (rất thấp so với ngưỡng 1 giây) vì thành phần chi phối chính là chu kỳ chờ vòng quét outbox 200 ms. Ở mức 500 client, phần đuôi `p99` tăng lên 264,8 ms (tối đa 273,6 ms) do 500 kết nối WebSocket cùng cạnh tranh vòng lặp sự kiện với tiến trình API trên một máy. Nếu cần hạ thấp độ trễ hơn nữa trong vận hành, có thể giảm `OUTBOX_POLL_MS` hoặc bổ sung kênh đánh thức `PostgreSQL LISTEN/NOTIFY` cho `OutboxRelay`.

**Giới hạn trung thực:** Phép đo được thực hiện trên máy phát triển (16 luồng, loopback), nên chưa bao gồm độ trễ mạng thực tế (Wi-Fi/4G) và chưa phản ánh điều kiện tài nguyên giới hạn của máy chủ VPS 2 vCPU như phát biểu tại `NFR-06`, đồng thời mới đo trên một tiến trình API (chưa dùng Socket.IO Redis Adapter nhiều nút). Do đó `NFR-06` được đánh giá ở mức **đạt một phần** và cần chạy lại `bench/rq2` trên VPS đã triển khai (mục 5.1) khi có tên miền và HTTPS.

### 5.4. Thực nghiệm đánh giá thuật toán điều phối — RQ3 (`bench/rq3`)

#### 5.4.1. Thiết kế mô phỏng sự kiện rời rạc

Bộ mô phỏng `bench/rq3` chạy hoàn toàn tất định và **gọi trực tiếp hàm `scoreCandidates` của API** (`apps/api/src/domain/dispatch.ts`, không thay đổi trọng số) nhằm so sánh 4 chiến lược phân công trên cùng một luồng sự cố đầu vào và cùng nhiễu thời gian sửa (*common random numbers*), đánh giá chênh lệch theo cặp với khoảng tin cậy 95 % theo phân phối $t$:
- **Bốn chiến lược:** (1) **Chấm điểm** (hệ thống đề xuất); (2) **Round-robin** (xoay vòng toàn đội); (3) **Người rảnh nhất** (ít việc đang mở nhất); (4) **Round-robin theo tổ** (xoay vòng trong nhóm kỹ thuật viên có `skill >= 0,8`).
- **Ma trận cấu hình (1 440 lượt mô phỏng):** 2 đội KTV (`seed` 5 KTV dữ liệu mẫu — không có KTV chuyên PCCC; và `mở rộng` 10 KTV đủ cả 7 danh mục) × 3 mức tải ($\rho = 0,50 / 0,70 / 0,85$, tương ứng ~205–707 sự cố trong 5 ngày × 14 giờ = 4 200 phút làm việc/lượt) × 30 hạt giống ngẫu nhiên (`seed` 101–130) × 2 mô hình tác động của tay nghề:
  - **Mô hình chính:** Hệ số thời gian sửa $= \dfrac{1}{0,25 + 0,75 \cdot \text{skill}}$ (người trái nghề `skill = 0,1` mất gấp ~3,08 lần thời gian chuẩn).
  - **Mô hình độ nhạy:** Hệ số $= \dfrac{1}{0,60 + 0,40 \cdot \text{skill}}$ (người trái nghề chỉ chậm ~1,56 lần) nhằm kiểm chứng kết luận có bị phụ thuộc vào giả định phạt tay nghề hay không.
- **Cơ chế hàng đợi & ưu tiên khẩn:** Mỗi KTV có một hàng đợi riêng xếp theo mức ưu tiên rồi thời điểm đến; sự cố khẩn cấp (`EMERGENCY`) được xử lý ngay bằng cách tạm dừng việc thường đang làm và quay lại làm tiếp phần còn lại sau khi khống chế xong sự cố khẩn.

#### 5.4.2. Kết quả thời gian hoàn thành, tỷ lệ đúng hạn xử lý và phân tích độ nhạy

Bảng 5.10 và Ảnh 5.19 tổng hợp kết quả thời gian hoàn thành trung bình, tỷ lệ đúng hạn xử lý và độ dài hàng đợi lớn nhất ở **mô hình chính** ở cả 6 cấu hình; Bảng 5.11 tổng hợp mức giảm thời gian tương đối theo cặp ở cả hai mô hình (dấu `*` biểu thị khoảng tin cậy 95 % không chứa 0, có ý nghĩa thống kê).

| Đội · Tải ($\rho$) | Chấm điểm: TB (phút) / hạn xử lý / Max Queue | Round-robin: TB / hạn xử lý / Max Queue | Người rảnh nhất: TB / hạn xử lý / Max Queue | RR theo tổ: TB / hạn xử lý / Max Queue |
| --- | --- | --- | --- | --- |
| **Seed (5) · 0,50** | **78** / **97,1 %** / **4,3** | 281 / 90,1 % / 7,4 | 248 / 89,7 % / 4,7 | 90 / 96,5 % / 5,6 |
| **Seed (5) · 0,70** | **106** / **96,7 %** / **6,0** | 901 / 84,4 % / 20,8 | 870 / 85,6 % / 17,2 | 148 / 96,6 % / 9,9 |
| **Seed (5) · 0,85** | **163** / **96,3 %** / **9,4** | 1 497 / 59,5 % / 33,1 | 1 519 / 59,8 % / 29,7 | 272 / 96,5 % / 17,0 |
| **Mở rộng (10) · 0,50** | **74** / **98,8 %** / **5,1** | 412 / 87,9 % / 12,8 | 323 / 87,4 % / 5,8 | 103 / 98,9 % / 11,0 |
| **Mở rộng (10) · 0,70** | **103** / **98,7 %** / **8,1** | 1 177 / 73,1 % / 27,7 | 1 123 / 77,0 % / 20,2 | 234 / 98,3 % / 28,8 |
| **Mở rộng (10) · 0,85** | **170** / **98,3 %** / **14,7** | 1 822 / 47,7 % / 39,8 | 1 780 / 46,5 % / 32,3 | 411 / 95,6 % / 49,7 |

*Bảng 5.10: Thời gian hoàn thành, tỷ lệ đúng hạn xử lý và hàng đợi tối đa (RQ3, mô hình chính)*

![Ảnh 5.19: Thời gian hoàn thành trung bình của 4 chiến lược điều phối (RQ3)](diagrams/svg/chart-rq3-dispatch.svg)

*Ảnh 5.19: Thời gian hoàn thành trung bình của 4 chiến lược điều phối (RQ3)*

| Mô hình tay nghề | Đội · Tải ($\rho$) | Giảm TB so với Round-robin | Giảm TB so với Người rảnh nhất | Giảm TB so với RR theo tổ |
| --- | --- | ---: | ---: | ---: |
| **Chính** | Seed (5) · 0,50 / 0,70 / 0,85 | 70,3 %* / 88,0 %* / 89,1 %* | 64,7 %* / 87,6 %* / 89,2 %* | 12,2 %* / 26,3 %* / 38,6 %* |
| **Chính** | Mở rộng (10) · 0,50 / 0,70 / 0,85 | 81,3 %* / 91,2 %* / 90,7 %* | 75,0 %* / 90,8 %* / 90,5 %* | 22,6 %* / 52,9 %* / 58,2 %* |
| **Độ nhạy** | Seed (5) · 0,50 / 0,70 / 0,85 | 7,1 %* / 23,2 %* / 56,7 %* | 2,5 %* / 11,0 %* / 49,8 %* | 10,7 %* / 24,3 %* / 40,4 %* |
| **Độ nhạy** | Mở rộng (10) · 0,50 / 0,70 / 0,85 | 4,5 %* / 30,5 %* / 60,5 %* | **−3,2 %*** / 3,9 %* / 53,6 %* | 24,9 %* / 56,2 %* / 65,2 %* |

*Bảng 5.11: Mức giảm thời gian hoàn thành theo cặp ở mô hình chính và độ nhạy (RQ3)*

Ở mô hình chính, thuật toán chấm điểm thắng tối thiểu 29/30 seed ở mọi ô cấu hình: rút ngắn **64,7–91,2 %** thời gian hoàn thành so với hai chiến lược không xét chuyên môn, rút ngắn **12,2–58,2 %** so với xoay vòng theo tổ, duy trì tỷ lệ đúng hạn xử lý **96,3–98,8 %** và giữ **hàng đợi lớn nhất mỗi KTV ngắn nhất ở cả 6 ô** (đáp ứng đầy đủ mục tiêu `NFR-08`). Khi chuyển sang mô hình độ nhạy (tay nghề ảnh hưởng ít), chấm điểm vẫn vượt trội hoàn toàn so với Round-robin (4,5–60,5 %) và Round-robin theo tổ (10,7–65,2 %); duy nhất ở cấu hình đội 10 KTV tải thấp ($\rho = 0,50$), chiến lược "Người rảnh nhất" nhanh hơn trung bình 2 phút (−3,2 ± 2,2 %) vì khi toàn đội đang rảnh và phạt trái nghề nhẹ, giao ngay cho người rảnh lợi hơn chờ đúng tổ — tuy vậy chấm điểm vẫn đạt tỷ lệ hạn xử lý chung cao hơn $+1,6$ điểm % và hạn xử lý sự cố khẩn cao hơn $+20,3$ điểm %.

#### 5.4.3. Phân tích cân bằng tải (CV), nhân sự PCCC và giới hạn mô phỏng

Bên cạnh các chỉ số vượt trội về thời gian và hàng đợi, thí nghiệm RQ3 chỉ ra ba phát hiện thực tế rất quan trọng về vận hành:
1. **Độ lệch tải tổng phút làm việc (CV):** Hệ số biến thiên tổng phút làm việc của chiến lược chấm điểm dao động từ `0,05–0,46`, thấp hơn Round-robin theo tổ (`0,20–0,51`) nhưng **cao hơn** Round-robin (`0,06–0,13`) và Người rảnh nhất (`0,02–0,09`). Nguyên nhân là các danh mục phát sinh không đều (AV 25 % so với An toàn 3 %), nên chiến lược ưu tiên đúng chuyên môn tất yếu dồn nhiều phút làm hơn cho các tổ nhiều sự cố. Thành phần $0,25\cdot(1-\text{Tải})$ có tác dụng giữ hàng đợi từng KTV ngắn khi cao điểm thay vì san bằng tuyệt đối tổng giờ làm giữa các tổ khác nghề.
2. **Bài toán nhân sự trực PCCC:** Với đội `seed` 5 KTV không có người chuyên trách PCCC/An toàn (`SAFETY`), tỷ lệ sự cố khẩn đúng hạn xử lý 30 phút chỉ đạt **58,2–63,9 %** ở mọi chiến lược; khi bổ sung KTV PCCC ở đội `mở rộng` 10 KTV, tỷ lệ này tăng ngay lên **81,3–85,3 %**. Đây là kết luận mang tính quản trị nhân sự: thuật toán điều phối không thể thay thế việc bố trí người trực chuyên trách cho nhóm sự cố an toàn khẩn cấp.
3. **Giới hạn của mô hình mô phỏng:** Bộ tham số tần suất danh mục và thời gian sửa chuẩn là giả định có căn cứ (do chưa có dữ liệu nhật ký lịch sử của Phòng Quản trị); mô phỏng chưa xét ca nghỉ, vắng mặt đột xuất, trạng thái `ON_HOLD` chờ linh kiện hay phân công lại giữa chừng khi hàng đợi dài.

## 6. Tổng kết chương

Chương V đã hiện thực hệ thống trên monorepo gồm ứng dụng Next.js 16 và dịch vụ NestJS 12 với cơ sở dữ liệu 26 bảng quản lý qua 14 migration, minh họa các đoạn mã cốt lõi của outbox, thuật toán điều phối và hàng đợi ngoại tuyến, mô tả các mô-đun ảnh hiện trường, Web Push và sáu phân hệ mở rộng, cùng giao diện thực tế cho cả ba nhóm vai trò. Bộ kiểm thử tự động gồm 132 ca đạt toàn bộ, được hệ thống hóa thành 40 kịch bản chức năng, API – độ tin cậy và phân quyền, bổ sung năm kịch bản E2E và một kịch bản kiểm tra hiển thị trên trình duyệt thật. Ba thực nghiệm định lượng cho thấy: chuỗi IndexedDB – `Idempotency-Key` – outbox – `sync` đạt 0 mất, 0 trùng (RQ1); độ trễ phát cảnh báo khẩn p95 khoảng 114–117 ms với 50–500 kết nối trên môi trường loopback (RQ2, cần đo lại trên máy chủ mục tiêu); thuật toán chấm điểm rút ngắn 64,7–91,2 % thời gian hoàn thành so với phân công tuần tự và giữ hàng đợi KTV ngắn nhất ở mọi cấu hình (RQ3). API, PostgreSQL và Redis đã chạy trên VPS với quy trình triển khai tự động; tên miền, HTTPS và việc nối ứng dụng web trên Vercel với API là phần còn lại của triển khai production.

---

<div style="page-break-before: always;"></div>

# CHƯƠNG VI: KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

## 1. Tổng kết kết quả đạt được theo các câu hỏi nghiên cứu

Đề tài đã hoàn thành việc phân tích, thiết kế, hiện thực, kiểm thử tự động và thực nghiệm đánh giá hệ thống **DAU Smart Campus** bám sát 3 câu hỏi nghiên cứu và 10 nhóm yêu cầu chức năng cốt lõi. Mức độ đáp ứng theo từng câu hỏi nghiên cứu được tổng kết trong Bảng 6.1.

| Câu hỏi nghiên cứu | Kết luận rút ra từ bằng chứng thực nghiệm | Mức độ đáp ứng |
| --- | --- | :-: |
| **RQ1** (Độ tin cậy không mất, không trùng) | Kiến trúc kết hợp IndexedDB + `Idempotency-Key` + *Transactional Outbox* + `sync` đạt **0 mất, 0 trùng** qua 100 báo cáo ngoại tuyến kèm 24 lần cắt phản hồi sau commit; 20 yêu cầu song song tạo đúng 1 bản ghi; sự kiện outbox tự phục hồi phát lại sau 2 360 ms khi API bị dừng cưỡng bức. | **Đạt** *(lưu ý: chưa đo thực nghiệm 2 relay song song và Background Sync bản prod)* |
| **RQ2** (Độ trễ thời gian thực Socket.IO) | Ở các mức 50 / 200 / 500 client đồng thời (22 500 lượt nhận), độ trễ đầu-cuối qua *Transactional Outbox* đạt **0 mất, 0 trùng** với phân vị `p95` ổn định ở **114,4–116,7 ms** (`p50` 92–102 ms) trên môi trường loopback. | **Đạt một phần** *(chưa đo trên VPS 2 vCPU có độ trễ mạng thật theo `NFR-06`)* |
| **RQ3** (Hiệu quả điều phối chấm điểm) | Mô phỏng 1 440 lượt chứng minh công thức chấm điểm 4 tiêu chí rút ngắn thời gian hoàn thành **64,7–91,2 %** so với Round-robin/Người rảnh nhất và **12,2–58,2 %** so với RR theo tổ, đúng hạn xử lý **96,3–98,8 %** và giữ hàng đợi mỗi KTV ngắn nhất ở cả 6 cấu hình (`NFR-08`). | **Đạt** *(về thời gian xử lý, hạn xử lý và độ ngắn hàng đợi; ghi nhận CV tổng phút cao hơn RR do đặc thù chuyên môn)* |

*Bảng 6.1: Tổng kết mức độ đáp ứng ba câu hỏi nghiên cứu RQ1–RQ3*

Về mặt yêu cầu phần mềm, hệ thống đã hiện thực **61/63 yêu cầu chức năng của phân hệ lõi** (`FR-DIS-05` – tự động phân công khi độ tin cậy cao – chưa làm; `FR-AUTH-07` – đăng nhập SSO của trường – được loại khỏi phạm vi) và **6/6 yêu cầu của phân hệ mở rộng** (`FR-OUT-01..06`). Toàn bộ **132 bài kiểm thử API** đạt trong lần chạy ngày 07/12/2026, và **5 kịch bản E2E cùng 1 kịch bản kiểm tra hiển thị** đều đạt khi chạy trên môi trường phát triển.

## 2. Ưu điểm và đóng góp chính của đồ án

1. **Giải quyết triệt để bài toán độ tin cậy dữ liệu ở điều kiện mạng không ổn định:** Khác với các ứng dụng CRUD đơn giản dễ mất báo cáo hoặc tạo trùng bản ghi khi mất mạng, hệ thống chứng minh bằng thực nghiệm khả năng chịu lỗi đầu-cuối xuyên suốt từ trình duyệt PWA đến giao dịch PostgreSQL và kênh Socket.IO.
2. **Thiết kế mô-đun nghiệp vụ thuần tách biệt, dễ kiểm chứng và tái sử dụng:** Toàn bộ logic vòng đời, chấm điểm điều phối, hạn xử lý giờ làm việc, kiểm tra QR có mặt, gộp trùng và lọc đối tượng nhận nằm trong 9 tệp hàm thuần, dùng chung trực tiếp giữa API vận hành và bộ mô phỏng RQ3.
3. **Bám sát đặc thù thực tế của Trường Đại học Kiến trúc Đà Nẵng:** Số hóa đồng bộ 135 phòng học và khu chức năng theo đúng sơ đồ mặt bằng 8 tầng, hỗ trợ quét QR xác nhận hiện trường cho kỹ thuật viên, in nhãn QR hàng loạt A4 và tách rạch ròi vai trò người báo đầu với người theo dõi gộp trùng.
4. **Cân bằng giữa tự động hóa thông minh và kiểm soát của con người:** AI phân loại bất đồng bộ có cơ chế suy thoái an toàn về luật từ khóa khi quá 3 giây và luôn cho phép điều phối viên duyệt/hiệu chỉnh; cảnh báo khẩn luôn đòi hỏi xác nhận tường minh từ người có thẩm quyền.
5. **Kiến trúc mở rộng được cho các nghiệp vụ khuôn viên khác:** Sáu phân hệ mở rộng (đặt phòng, bảo trì định kỳ, sự kiện, điểm danh QR, đồ thất lạc, trợ lý) được thêm vào mà không sửa lõi sự cố, tái dùng nguyên khuôn mẫu transaction – outbox – audit log, `Idempotency-Key` và hai chế độ vận hành của ứng dụng web; đặt phòng còn đọc trực tiếp trạng thái sự cố để chặn tài nguyên đang hỏng.

## 3. Hạn chế tồn tại

Báo cáo ghi nhận trung thực các hạn chế còn tồn tại ở phiên bản hiện tại:
1. **Triển khai production chưa hoàn tất (`NFR-16`):** API, PostgreSQL và Redis đã chạy trên VPS với CI/CD, nhưng chưa có tên miền và chứng chỉ HTTPS cho Nginx, và ứng dụng web trên Vercel chưa được nối với API. Vì vậy chưa có phép đo `RQ2` (`NFR-06`) trên máy chủ thật, cũng chưa đo hai `OutboxRelay` chạy song song (`NFR-04`).
2. **Kết quả thực nghiệm đo trên phiên bản trước:** RQ1–RQ3 được đo ở commit `c01b324`, trước khi bổ sung ảnh, Web Push, phân hệ mở rộng và bản sửa hàng đợi ngoại tuyến; RQ1 cần được chạy lại trên mã hiện hành.
3. **Giới hạn của phép đo offline ở chế độ `next dev`:** Kịch bản RQ1 kiểm chứng gửi lại qua `flushQueue()` khi mở lại trang, chưa đo tự động hóa Background Sync của Service Worker trên bản build production.
4. **Chưa có cơ chế đánh thức `LISTEN/NOTIFY` cho `OutboxRelay`:** Chu kỳ quét 200 ms đóng góp ~100 ms trung bình vào độ trễ đầu-cuối của RQ2.
5. **Bộ tham số mô phỏng RQ3 chưa hiệu chuẩn từ nhật ký thực tế:** Các tỷ lệ sự cố và thời gian sửa chuẩn là giả định hợp lý (đã kiểm tra độ nhạy) nhưng cần cập nhật lại khi có số liệu vận hành thật của Phòng Quản trị.
6. **Một số phần của phân hệ mở rộng còn ở mức trình diễn:** Màn dẫn đường của KTV (`/tech/[id]/navigate`) vẫn đọc sự cố từ dữ liệu mẫu; bảng `device_loans` lưu phòng và người mượn dạng văn bản, chưa có luồng duyệt; gợi ý bảo trì dựa trên luật đếm sự cố, chưa phải mô hình học máy.
7. **Ảnh tải lên lưu trên đĩa của máy chủ API:** Ảnh được ghi vào volume Docker `dau_uploads`, chưa dùng kho đối tượng (S3/MinIO) nên chưa mở rộng ngang được nhiều bản API.
8. **Các ngữ cảnh Web Push mở rộng chưa có kiểm thử tự động riêng:** Bộ kiểm thử mới kiểm chứng Web Push cho thông báo và cảnh báo khẩn; các nhánh cho KTV, chat, đặt phòng và quản lý trong Bảng 4.14 chưa có ca kiểm thử tương ứng. Hàm `onPublished` cũng chạy bất đồng bộ sau khi relay phát, nên một lần gửi lỗi chỉ được ghi log, không được thử lại.

## 4. Hướng phát triển tiếp theo

Từ các hạn chế đã phân tích, hệ thống có lộ trình mở rộng rõ ràng theo bốn hướng ưu tiên:
1. **Hoàn tất production và đo lại trên máy chủ thật:** Trỏ tên miền, cấp chứng chỉ HTTPS cho Nginx, đặt `WEB_ORIGIN` và `NEXT_PUBLIC_API_URL` để nối web Vercel với API; chạy lại `bench/rq1` trên mã hiện hành và `bench/rq2` trên VPS có độ trễ mạng thật; bổ sung PostgreSQL `LISTEN/NOTIFY` cho `OutboxRelay` và kiểm chứng hai relay song song cùng Redis Adapter.
2. **Hoàn thiện lưu trữ ảnh và thông báo đẩy:** Bổ sung kiểm thử tự động cho từng ngữ cảnh Web Push và hàng đợi thử lại khi gửi lỗi; chuyển ảnh hiện trường sang kho đối tượng S3/MinIO kèm nén ảnh phía client và URL có chữ ký.
3. **Hoàn thiện phân hệ mở rộng:** Nối API cho màn dẫn đường của KTV, chuẩn hóa `device_loans` bằng khóa ngoại tới `rooms`/`users` và thêm luồng duyệt, và nâng gợi ý bảo trì từ luật đếm sang mô hình dự báo dựa trên lịch sử `work_reports`.
4. **Tự động hiệu chuẩn điều phối:** Thu thập thời gian sửa thực tế từ bảng `work_reports` để tự động cập nhật `staff.speed`, hiệu chuẩn lại mô phỏng RQ3 trên dữ liệu lịch sử thật, và cân nhắc `FR-DIS-05` (tự động phân công khi độ tin cậy cao) sau khi có đủ số liệu.

---

<div style="page-break-before: always;"></div>

# TÀI LIỆU THAM KHẢO

<a id="ref-001"></a>
[1] Teclib' & GLPI Community, "GLPI — Free IT Asset Management & Helpdesk Software," GLPI Project. [Trực tuyến]. Địa chỉ: https://www.glpi-project.org/ [Truy cập: 06/12/2026].

<a id="ref-002"></a>
[2] Atlassian, "Set up SLAs and use queues to manage incidents in Jira Service Management," Atlassian Support Documentation. [Trực tuyến]. Địa chỉ: https://support.atlassian.com/jira-service-management-cloud/docs/set-slas-in-incidents/ [Truy cập: 06/12/2026].

<a id="ref-003"></a>
[3] MaintainX, "CMMS Work Orders, QR Codes & Mobile Offline Mode," MaintainX Help Center. [Trực tuyến]. Địa chỉ: https://www.getmaintainx.com/ [Truy cập: 06/12/2026].

<a id="ref-004"></a>
[4] C. Richardson, "Pattern: Transactional outbox," Microservices.io. [Trực tuyến]. Địa chỉ: https://microservices.io/patterns/data/transactional-outbox.html [Truy cập: 06/12/2026].

<a id="ref-005"></a>
[5] PostgreSQL Global Development Group, "PostgreSQL 16 Documentation — SELECT Locking Clauses (`FOR UPDATE SKIP LOCKED`) and Explicit Locking." [Trực tuyến]. Địa chỉ: https://www.postgresql.org/docs/16/sql-select.html#SQL-FOR-UPDATE-SHARE [Truy cập: 06/12/2026].

<a id="ref-006"></a>
[6] S. Jayadevan, J. Snell, and M. Nottingham, "The Idempotency-Key HTTP Header Field," IETF Internet-Draft (`draft-ietf-httpapi-idempotency-key-header`). [Trực tuyến]. Địa chỉ: https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/ [Truy cập: 06/12/2026].

<a id="ref-007"></a>
[7] Taskforce.sh, "BullMQ Documentation — Delayed Jobs." [Trực tuyến]. Địa chỉ: https://docs.bullmq.io/guide/jobs/delayed [Truy cập: 06/12/2026].

<a id="ref-008"></a>
[8] Socket.IO, "Socket.IO v4 Documentation — Rooms." [Trực tuyến]. Địa chỉ: https://socket.io/docs/v4/rooms [Truy cập: 06/12/2026].

<a id="ref-009"></a>
[9] Socket.IO, "Socket.IO v4 Documentation — Connection State Recovery." [Trực tuyến]. Địa chỉ: https://socket.io/docs/v4/connection-state-recovery [Truy cập: 06/12/2026].

<a id="ref-010"></a>
[10] MDN Web Docs, "Service Worker API," Mozilla Developer Network. [Trực tuyến]. Địa chỉ: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API [Truy cập: 06/12/2026].

<a id="ref-011"></a>
[11] MDN Web Docs, "IndexedDB API," Mozilla Developer Network. [Trực tuyến]. Địa chỉ: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API [Truy cập: 06/12/2026].

<a id="ref-012"></a>
[12] MDN Web Docs, "Background Synchronization API," Mozilla Developer Network. [Trực tuyến]. Địa chỉ: https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API [Truy cập: 06/12/2026].

<a id="ref-013"></a>
[13] Vercel, "Next.js Documentation," Next.js. [Trực tuyến]. Địa chỉ: https://nextjs.org/docs [Truy cập: 06/12/2026].

<a id="ref-014"></a>
[14] K. Mysliwiec et al., "NestJS — A progressive Node.js framework Documentation." [Trực tuyến]. Địa chỉ: https://docs.nestjs.com [Truy cập: 06/12/2026].

<a id="ref-015"></a>
[15] Drizzle Team, "Drizzle ORM — TypeScript ORM for PostgreSQL." [Trực tuyến]. Địa chỉ: https://orm.drizzle.team [Truy cập: 06/12/2026].

---

<div style="page-break-before: always;"></div>

# PHỤ LỤC

## PHỤ LỤC A: MA TRẬN TRUY VẾT TOÀN TRÌNH

Bảng A.1 tổng hợp liên kết truy vết hai chiều từ ba câu hỏi nghiên cứu và các nhóm yêu cầu chính sang ca sử dụng, điểm cuối API/sự kiện và bằng chứng kiểm chứng tự động trong kho mã nguồn.

| Câu hỏi / Trụ cột | Mã yêu cầu | Mã UC | API / Thành phần hiện thực | Bằng chứng kiểm chứng |
| --- | --- | --- | --- | --- |
| **RQ1 — Độ tin cậy** | `FR-REP-02..07`, `FR-LIFE-03..04`, `FR-SLA-05`, `NFR-01..05` | `UC-03`, `UC-06`, `UC-11` | `POST /incidents`, `PATCH /status`, `idempotency_keys`, `outbox_events`, `OutboxRelay`, `SlaService`, `lib/offline-queue.ts`, `public/sw.js` | `api.e2e.test.ts`, `scripts/e2e-realtime.mjs`, `bench/rq1/results/2026-12-06T06-32-36-213Z.md` |
| **RQ2 — Độ trễ Realtime** | `FR-CHAT-02`, `FR-ALERT-01..06`, `NFR-06`, `NFR-07` | `UC-04`, `UC-05`, `UC-09` | `POST /alerts`, `EventsGateway`, `sync(afterId)`, `lib/realtime.ts` | `api.e2e.test.ts`, `scripts/e2e-admin.mjs`, `bench/rq2/results/2026-12-06T06-33-34-526Z.md` |
| **RQ3 — Điều phối** | `FR-DIS-01..04`, `NFR-08` | `UC-07` | `domain/dispatch.ts`, `GET /candidates`, `POST /assign` | `domain.test.ts`, `bench/rq3/results/summary.md` & `runs.csv` |
| **Phân loại AI & hạn xử lý** | `FR-AI-01..05`, `FR-SLA-01..08` | `UC-08`, `UC-11`, `UC-10b` | `src/ai/`, `domain/sla.ts`, `PUT /sla-policies`, `PUT /sla-settings`, `POST /escalate` | `ai.test.ts`, `domain.test.ts`, `api.e2e.test.ts`, `scripts/e2e-admin.mjs` |
| **QR & CSVC 135 phòng** | `FR-ROOM-01..05`, `FR-LIFE-07..08` | `UC-02`, `UC-06`, `UC-10a` | `rooms.data.ts`, `floorplan.ts`, `/equipment`, `/r/[slug]`, `/e/[code]`, `work_reports` | `rooms-data.test.ts`, `scripts/e2e-facilities.mjs`, `scripts/e2e-tech.mjs` |
| **Bảo mật & UI** | `FR-AUTH-01..06`, `FR-ADM-01..05`, `NFR-10..17` | `UC-01`, `UC-10b` | `AuthGuard`, `rate-limit.ts`, `audit_logs`, `design-system.md` | `api.e2e.test.ts`, `scripts/check-responsive.mjs`, `.github/workflows/ci.yml` |
| **Ảnh hiện trường & Web Push** | `FR-REP-08`, `FR-ALERT-07` | `UC-03`, `UC-06` | `POST /uploads`, `photo_urls`, `/push/*`, `push_subscriptions`, `OutboxRelay.onPublished`, `PushService` (Bảng 4.14), `lib/push.ts`, `push-toggle.tsx` | `out-of-scope.e2e.test.ts` |
| **Phân hệ mở rộng** | `FR-OUT-01..06`, `FR-ADM-06` | `UC-E1`..`UC-E6`, `UC-10b` | `/bookings`, `/maintenance`, `/events`, `/attendance`, `/lost-found`, `/assistant/chat`, `/campus/loans` | `out-of-scope.e2e.test.ts` |
| **Triển khai** | `NFR-16` | — | `Dockerfile.api`, `docker-compose.prod.yml`, `deploy/nginx-api.conf`, `.github/workflows/deploy-api.yml` | Lần chạy workflow triển khai thành công, `GET /health` trên VPS |

*Bảng A.1: Ma trận truy vết câu hỏi nghiên cứu – yêu cầu – thiết kế – kiểm chứng*

## PHỤ LỤC B: DANH SÁCH 45 ROUTE ỨNG DỤNG WEB (`apps/web`)

Bảng B.1 liệt kê đầy đủ 45 đường dẫn (route) của ứng dụng Next.js 16 App Router phân theo nhóm vai trò và trạng thái kết nối API.

| Nhóm | Danh sách đường dẫn (Route) | Số lượng | Trạng thái kết nối API |
| --- | --- | :-: | --- |
| **Chung & Chuyển hướng QR** | `/`, `/offline`, `/r/[slug]`, `/e/[code]` | 4 | Nối API & IndexedDB thật |
| **Sinh viên & Giảng viên** | `/home`, `/scan`, `/rooms/[slug]`, `/report/[target]`, `/incidents`, `/incidents/[id]`, `/messages`, `/notifications`, `/emergency`, `/profile`, `/map` | 11 | Nối API & Socket.IO thật (có bản Web ≥ 1024 px) |
| **Kỹ thuật viên** | `/tech`, `/tech/[id]`, `/tech/[id]/complete`, `/tech/maintenance` | 4 | Nối API & kiểm tra QR có mặt + `work_reports`; lịch bảo trì nối `/maintenance` |
| **Kỹ thuật viên – dẫn đường** | `/tech/[id]/navigate` | 1 | Tính đường đi trên sơ đồ tầng; sự cố đọc từ dữ liệu mẫu |
| **Quản trị & Điều phối** | `/admin`, `/admin/incidents`, `/admin/dispatch`, `/admin/alerts`, `/admin/sla`, `/admin/users`, `/admin/audit`, `/admin/facilities`, `/admin/facilities/print` | 9 | Nối API thật (có xuất CSV & in nhãn A4) |
| **Phân hệ mở rộng – người dùng** | `/booking`, `/events`, `/events/[slug]`, `/attendance`, `/attendance/session`, `/lost-found`, `/assistant`, `/teaching`, `/teaching/borrow`, `/teaching/events/new`, `/utilities` | 11 | Nối API thật (chế độ API) |
| **Phân hệ mở rộng – quản trị** | `/admin/bookings`, `/admin/events`, `/admin/maintenance`, `/admin/lost-found`, `/admin/attendance` | 5 | Nối API thật (chế độ API) |

*Bảng B.1: Tổng hợp các route của ứng dụng web Next.js 16 (`apps/web`)*

## PHỤ LỤC C: SỐ LIỆU CHI TIẾT THỰC NGHIỆM RQ3

Bảng C.1 bổ sung các chỉ số phụ trợ (thời gian chờ trung bình, tỷ lệ giao đúng chuyên môn, tỷ lệ sự cố khẩn đúng hạn xử lý 30 phút và hệ số biến thiên CV tải) trích từ `bench/rq3/results/summary.md` cho mô hình chính (30 seed, 70 giờ làm việc/lượt).

| Cấu hình đội · tải ($\rho$) | Chiến lược | Chờ TB (phút) | Đúng chuyên môn (%) | Khẩn đúng hạn xử lý 30p (%) | CV tổng phút làm |
| --- | --- | ---: | ---: | ---: | ---: |
| **Seed (5 KTV) · 0,50** | Chấm điểm / RR / Rảnh nhất / RR tổ | 23 / 175 / 142 / 33 | 82 / 17 / 17 / 85 | 63,9 / 34,0 / 32,8 / 56,4 | 0,14 / 0,08 / 0,04 / 0,22 |
| **Seed (5 KTV) · 0,70** | Chấm điểm / RR / Rảnh nhất / RR tổ | 48 / 794 / 761 / 89 | 80 / 17 / 18 / 85 | 60,8 / 32,1 / 29,3 / 58,6 | 0,09 / 0,07 / 0,04 / 0,20 |
| **Seed (5 KTV) · 0,85** | Chấm điểm / RR / Rảnh nhất / RR tổ | 103 / 1 388 / 1 411 / 212 | 79 / 17 / 16 / 85 | 58,2 / 30,8 / 31,9 / 59,7 | 0,05 / 0,06 / 0,04 / 0,20 |
| **Mở rộng (10 KTV) · 0,50** | Chấm điểm / RR / Rảnh nhất / RR tổ | 25 / 298 / 210 / 53 | 95 / 15 / 15 / 100 | 85,3 / 31,3 / 31,0 / 85,5 | 0,45 / 0,13 / 0,04 / 0,51 |
| **Mở rộng (10 KTV) · 0,70** | Chấm điểm / RR / Rảnh nhất / RR tổ | 51 / 1 059 / 1 005 / 183 | 92 / 15 / 16 / 100 | 84,0 / 29,5 / 28,4 / 84,4 | 0,34 / 0,12 / 0,06 / 0,50 |
| **Mở rộng (10 KTV) · 0,85** | Chấm điểm / RR / Rảnh nhất / RR tổ | 115 / 1 702 / 1 662 / 360 | 90 / 15 / 15 / 100 | 81,3 / 29,7 / 30,8 / 84,4 | 0,22 / 0,12 / 0,07 / 0,50 |

*Bảng C.1: Các chỉ số phụ của mô phỏng điều phối RQ3 (mô hình chính)*

## PHỤ LỤC D: TỪ ĐIỂN DỮ LIỆU 26 BẢNG

Phụ lục này liệt kê đầy đủ 246 cột của 26 bảng, sinh trực tiếp từ tệp lược đồ Drizzle. Ký hiệu: PK – khóa chính, FK – khóa ngoại, `→` – bảng.cột được tham chiếu.

**D.1. Bảng `users`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `text` | PK |  | Mã tài khoản (khóa chính dạng chuỗi) |
| 2 | `email` | `text` |  | NOT NULL, UNIQUE | Email trường dùng để đăng nhập |
| 3 | `password_hash` | `text` |  | NOT NULL | Mật khẩu đã băm bcrypt (không bao giờ trả ra API) |
| 4 | `name` | `text` |  | NOT NULL | Họ tên hiển thị |
| 5 | `role` | `enum role` |  | NOT NULL | Vai trò: STUDENT, LECTURER, TECHNICIAN, MANAGER |
| 6 | `unit` | `text` |  | NOT NULL | Đơn vị: lớp, khoa, tổ kỹ thuật hoặc phòng ban |
| 7 | `active` | `boolean` |  | NOT NULL, DEFAULT true | Trạng thái tài khoản; false = đã khóa, có hiệu lực ngay |
| 8 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm tạo tài khoản |

*Bảng D.1: Từ điển dữ liệu bảng `users`*

**D.2. Bảng `staff`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `user_id` | `text` | PK, FK | → `users.id` | Tài khoản KTV tương ứng (quan hệ 1–1 với users) |
| 2 | `team` | `text` |  | NOT NULL | Tổ chuyên môn |
| 3 | `skills` | `jsonb` |  | NOT NULL | Mức thành thạo 0..1 theo danh mục, ví dụ {"AV": 1, "IT": 0,5} |
| 4 | `capacity` | `integer` |  | NOT NULL, DEFAULT 4 | Số việc mở tối đa dùng để chuẩn hóa tải |
| 5 | `floor` | `integer` |  | NOT NULL, DEFAULT 1 | Tầng trực (tính thành phần khoảng cách) |
| 6 | `speed` | `double precision` |  | NOT NULL, DEFAULT 0.7 | Chỉ số tốc độ xử lý lịch sử 0..1 |
| 7 | `on_shift` | `boolean` |  | NOT NULL, DEFAULT true | KTV đang trong ca (chỉ KTV trong ca được chấm điểm) |

*Bảng D.2: Từ điển dữ liệu bảng `staff`*

**D.3. Bảng `rooms`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `code` | `text` | PK |  | Mã phòng theo sơ đồ thật (P.302, WC 2.1…) |
| 2 | `slug` | `text` |  | NOT NULL, UNIQUE | Định danh ngắn nằm trong mã QR đã in (bất biến) |
| 3 | `floor` | `integer` |  | NOT NULL | Tầng 1–8 |
| 4 | `block` | `text` |  | NOT NULL | Khối nhà |
| 5 | `side` | `text` |  | NOT NULL | Dãy phòng |
| 6 | `kind` | `text` |  | NOT NULL | Loại phòng (phòng học, phòng chức năng, nhà vệ sinh…) |
| 7 | `capacity` | `integer` |  |  | Sức chứa (nếu có) |

*Bảng D.3: Từ điển dữ liệu bảng `rooms`*

**D.4. Bảng `equipment`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `code` | `text` | PK |  | Mã thiết bị TB-<SLUG>-NN, giữ nguyên khi chuyển phòng |
| 2 | `name` | `text` |  | NOT NULL | Tên thiết bị |
| 3 | `room_code` | `text` | FK | NOT NULL; → `rooms.code` | Phòng đặt thiết bị |
| 4 | `status` | `enum equipment_status` |  | NOT NULL, DEFAULT OK | Trạng thái OK / BROKEN / MAINTENANCE |

*Bảng D.4: Từ điển dữ liệu bảng `equipment`*

**D.5. Bảng `categories`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `code` | `enum category_code` | PK |  | Mã danh mục sự cố (7 giá trị cố định) |
| 2 | `name` | `text` |  | NOT NULL | Tên danh mục |
| 3 | `team` | `text` |  | NOT NULL | Tổ phụ trách |
| 4 | `default_priority` | `enum priority` |  | NOT NULL | Mức ưu tiên mặc định khi phân loại theo luật |
| 5 | `keywords` | `text[]` |  | NOT NULL | Từ khóa cho luật phân loại dự phòng |

*Bảng D.5: Từ điển dữ liệu bảng `categories`*

**D.6. Bảng `sla_policies`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `priority` | `enum priority` | PK |  | Mức ưu tiên |
| 2 | `minutes` | `integer` |  | NOT NULL | Thời hạn xử lý (phút) |

*Bảng D.6: Từ điển dữ liệu bảng `sla_policies`*

**D.7. Bảng `app_settings`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `key` | `text` | PK |  | Khóa cấu hình, ví dụ sla.business_hours |
| 2 | `value` | `jsonb` |  | NOT NULL | Giá trị cấu hình |
| 3 | `updated_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm cập nhật |

*Bảng D.7: Từ điển dữ liệu bảng `app_settings`*

**D.8. Bảng `incidents`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `text` | PK |  | Mã sự cố hiển thị SC-xxxx |
| 2 | `seq` | `serial` |  | NOT NULL, UNIQUE | Số thứ tự sinh mã SC-xxxx |
| 3 | `title` | `text` |  | NOT NULL | Tiêu đề ngắn |
| 4 | `description` | `text` |  | NOT NULL | Mô tả của người báo |
| 5 | `room_code` | `text` | FK | NOT NULL; → `rooms.code` | Phòng xảy ra sự cố |
| 6 | `equipment_code` | `text` | FK | → `equipment.code` | Thiết bị liên quan (nếu báo từ QR thiết bị) |
| 7 | `reporter_id` | `text` | FK | NOT NULL; → `users.id` | Người báo đầu |
| 8 | `assignee_id` | `text` | FK | → `users.id` | KTV được giao (null khi chưa phân công) |
| 9 | `category` | `enum category_code` |  | NOT NULL | Danh mục sự cố |
| 10 | `priority` | `enum priority` |  | NOT NULL | Mức ưu tiên |
| 11 | `status` | `enum incident_status` |  | NOT NULL, DEFAULT NEW | Trạng thái vòng đời (8 giá trị) |
| 12 | `ai_source` | `enum ai_source` |  | NOT NULL | Nguồn phân loại LLM / RULE_FALLBACK / MANUAL |
| 13 | `ai_confidence` | `double precision` |  | NOT NULL | Độ tin cậy của phân loại |
| 14 | `ai_note` | `text` |  | NOT NULL | Ghi chú điều phối từ bộ phân loại |
| 15 | `ai_hint` | `text` |  |  | Gợi ý xử lý cho KTV |
| 16 | `classification_reviewed_at` | `timestamptz` |  |  | Thời điểm quản lý duyệt phân loại; khác null thì AI không ghi đè |
| 17 | `classification_reviewed_by` | `text` |  |  | Người duyệt phân loại |
| 18 | `duplicates` | `integer` |  | NOT NULL, DEFAULT 0 | Số báo cáo trùng đã gộp |
| 19 | `follower_ids` | `text[]` |  | NOT NULL, DEFAULT '{}' | Người báo trùng đã gộp (xem, trao đổi, nhận realtime) |
| 20 | `photos` | `integer` |  | NOT NULL, DEFAULT 0 | Số ảnh đính kèm |
| 21 | `photo_urls` | `jsonb` |  | NOT NULL, DEFAULT [] | Đường dẫn ảnh hiện trường đã tải lên (tối đa 10) |
| 22 | `sla_deadline` | `timestamptz` |  | NOT NULL | Hạn xử lý |
| 23 | `rating` | `integer` |  |  | Đánh giá 1–5 sao của người báo đầu |
| 24 | `sla_paused_at` | `timestamptz` |  |  | Thời điểm tạm dừng hạn xử lý (ON_HOLD) |
| 25 | `sla_warned_at` | `timestamptz` |  |  | Thời điểm đã nhắc mốc 75 % |
| 26 | `escalation_level` | `integer` |  | NOT NULL, DEFAULT 0 | Bậc chuyển cấp 0 / 1 / 2 |
| 27 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm tạo |
| 28 | `updated_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm cập nhật gần nhất |
| 29 | `resolved_at` | `timestamptz` |  |  | Thời điểm hoàn thành |
| 30 | `version` | `integer` |  | NOT NULL, DEFAULT 0 | Khóa lạc quan, tăng mỗi lần đổi trạng thái/phân công |

*Bảng D.8: Từ điển dữ liệu bảng `incidents`*

**D.9. Bảng `incident_status_events`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `bigserial` | PK |  | Khóa chính tự tăng |
| 2 | `incident_id` | `text` | FK | NOT NULL; → `incidents.id (ON DELETE CASCADE)` | Sự cố |
| 3 | `from` | `enum incident_status` |  |  | Trạng thái trước (null khi tạo) |
| 4 | `to` | `enum incident_status` |  | NOT NULL | Trạng thái sau |
| 5 | `actor_id` | `text` |  |  | Người/tác nhân thực hiện (null với Bộ giám sát hạn xử lý) |
| 6 | `actor_label` | `text` |  | NOT NULL | Nhãn hiển thị của tác nhân |
| 7 | `note` | `text` |  |  | Ghi chú / lý do |
| 8 | `meta` | `jsonb` |  |  | Chứng cứ kèm theo, ví dụ presence QR |
| 9 | `at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm chuyển |

*Bảng D.9: Từ điển dữ liệu bảng `incident_status_events`*

**D.10. Bảng `work_reports`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `bigserial` | PK |  | Khóa chính tự tăng |
| 2 | `incident_id` | `text` | FK | NOT NULL; → `incidents.id (ON DELETE CASCADE)` | Sự cố |
| 3 | `technician_id` | `text` | FK | NOT NULL; → `users.id` | KTV báo cáo |
| 4 | `outcome` | `enum work_outcome` |  | NOT NULL | FIXED / ON_HOLD / RETURNED |
| 5 | `note` | `text` |  | NOT NULL | Ghi chú hoặc lý do (≥ 5 ký tự) |
| 6 | `materials` | `jsonb` |  | NOT NULL, DEFAULT [] | Danh sách vật tư [{name, qty}] |
| 7 | `photos` | `integer` |  | NOT NULL, DEFAULT 0 | Số ảnh sau xử lý |
| 8 | `photo_urls` | `jsonb` |  | NOT NULL, DEFAULT [] | Đường dẫn ảnh sau xử lý đã tải lên |
| 9 | `work_min` | `integer` |  |  | Thời gian làm (phút) |
| 10 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm báo cáo |

*Bảng D.10: Từ điển dữ liệu bảng `work_reports`*

**D.11. Bảng `messages`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `bigserial` | PK |  | Khóa chính tự tăng |
| 2 | `incident_id` | `text` | FK | NOT NULL; → `incidents.id (ON DELETE CASCADE)` | Sự cố của luồng trao đổi |
| 3 | `kind` | `enum message_kind` |  | NOT NULL, DEFAULT USER | USER / SYSTEM / SUGGESTION |
| 4 | `author_id` | `text` | FK | → `users.id` | Người gửi (null với tin hệ thống) |
| 5 | `text` | `text` |  | NOT NULL | Nội dung |
| 6 | `at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm gửi |

*Bảng D.11: Từ điển dữ liệu bảng `messages`*

**D.12. Bảng `idempotency_keys`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `key` | `text` | PK |  | Giá trị header Idempotency-Key |
| 2 | `user_id` | `text` |  | NOT NULL | Người dùng sở hữu khóa |
| 3 | `scope` | `text` |  | NOT NULL | Phạm vi: incident.create, alert.create, equipment.create… |
| 4 | `resource_id` | `text` |  | NOT NULL | Tài nguyên đã tạo/gộp ứng với khóa |
| 5 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm ghi khóa |

*Bảng D.12: Từ điển dữ liệu bảng `idempotency_keys`*

**D.13. Bảng `outbox_events`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `bigserial` | PK |  | Khóa chính tự tăng, cũng là lastEventId phía client |
| 2 | `type` | `text` |  | NOT NULL | Loại sự kiện miền (31 loại) |
| 3 | `aggregate_id` | `text` |  | NOT NULL | Mã đối tượng gốc (liên kết logic) |
| 4 | `payload` | `jsonb` |  | NOT NULL | Dữ liệu sự kiện |
| 5 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm ghi trong transaction nghiệp vụ |
| 6 | `published_at` | `timestamptz` |  |  | Thời điểm relay đã phát; null = chưa phát |
| 7 | `attempts` | `integer` |  | NOT NULL, DEFAULT 0 | Số lần relay thử phát |
| 8 | `last_error` | `text` |  |  | Lỗi phát gần nhất |

*Bảng D.13: Từ điển dữ liệu bảng `outbox_events`*

**D.14. Bảng `alerts`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `text` | PK |  | Mã thông báo ALERT-xxxx |
| 2 | `seq` | `serial` |  | NOT NULL, UNIQUE | Số thứ tự sinh mã |
| 3 | `kind` | `enum alert_kind` |  | NOT NULL | CAMPUS / FACULTY / CLASS / AREA / PERSONAL / EMERGENCY |
| 4 | `level` | `enum alert_level` |  | NOT NULL | CRITICAL / WARNING / INFO |
| 5 | `area` | `text` |  | NOT NULL | Khu vực hiển thị |
| 6 | `title` | `text` |  | NOT NULL | Tiêu đề |
| 7 | `body` | `text` |  | NOT NULL | Nội dung |
| 8 | `incident_id` | `text` | FK | → `incidents.id` | Sự cố nguồn (nếu có) |
| 9 | `require_ack` | `boolean` |  | NOT NULL, DEFAULT false | Yêu cầu người nhận phản hồi an toàn |
| 10 | `recipients` | `integer` |  | NOT NULL | Số người nhận |
| 11 | `audience_ids` | `text[]` |  |  | Danh sách người nhận; null = mọi người |
| 12 | `target` | `jsonb` |  |  | Tiêu chí chọn người nhận {zone, unit, userId} |
| 13 | `created_by` | `text` | FK | NOT NULL; → `users.id` | Người tạo |
| 14 | `confirmed_by` | `text` | FK | → `users.id` | Người có thẩm quyền xác nhận (bắt buộc với EMERGENCY) |
| 15 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm phát |
| 16 | `resolved_at` | `timestamptz` |  |  | Thời điểm kết thúc cảnh báo |

*Bảng D.14: Từ điển dữ liệu bảng `alerts`*

**D.15. Bảng `alert_acks`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `alert_id` | `text` | PK, FK | → `alerts.id` | Thông báo |
| 2 | `user_id` | `text` | PK, FK | → `users.id` | Người nhận |
| 3 | `status` | `enum ack_status` |  | NOT NULL | SEEN / SAFE / HELP (SEEN không ghi đè SAFE/HELP) |
| 4 | `at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm phản hồi |

*Bảng D.15: Từ điển dữ liệu bảng `alert_acks`*

**D.16. Bảng `audit_logs`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `bigserial` | PK |  | Khóa chính tự tăng |
| 2 | `actor_id` | `text` |  |  | Người thực hiện |
| 3 | `actor_label` | `text` |  | NOT NULL | Nhãn hiển thị người thực hiện |
| 4 | `action` | `text` |  | NOT NULL | Hành động, ví dụ incident.create |
| 5 | `object_type` | `text` |  | NOT NULL | Loại đối tượng |
| 6 | `object_id` | `text` |  | NOT NULL | Mã đối tượng (liên kết logic) |
| 7 | `diff` | `jsonb` |  |  | Nội dung thay đổi |
| 8 | `at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm ghi |

*Bảng D.16: Từ điển dữ liệu bảng `audit_logs`*

**D.17. Bảng `bookings`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `text` | PK |  | Mã đơn đặt BK-xxxx |
| 2 | `seq` | `serial` |  | NOT NULL, UNIQUE | Số thứ tự sinh mã |
| 3 | `target_type` | `enum booking_target_type` |  | NOT NULL | Đặt phòng (ROOM) hay thiết bị (EQUIPMENT) |
| 4 | `room_code` | `text` | FK | → `rooms.code` | Phòng được đặt |
| 5 | `equipment_code` | `text` | FK | → `equipment.code` | Thiết bị được đặt |
| 6 | `requester_id` | `text` | FK | NOT NULL; → `users.id` | Người gửi yêu cầu |
| 7 | `date` | `text` |  | NOT NULL | Ngày sử dụng (YYYY-MM-DD) |
| 8 | `start_min` | `integer` |  | NOT NULL | Giờ bắt đầu tính theo phút trong ngày |
| 9 | `end_min` | `integer` |  | NOT NULL | Giờ kết thúc tính theo phút trong ngày |
| 10 | `purpose` | `text` |  | NOT NULL | Mục đích sử dụng |
| 11 | `attendees` | `integer` |  | NOT NULL, DEFAULT 1 | Số người tham dự |
| 12 | `via` | `text` |  | NOT NULL, DEFAULT Web | Kênh tạo đơn (Web, trợ lý…) |
| 13 | `status` | `enum booking_status` |  | NOT NULL, DEFAULT PENDING | PENDING / APPROVED / REJECTED / CANCELLED |
| 14 | `reviewed_by` | `text` | FK | → `users.id` | Quản lý duyệt hoặc từ chối |
| 15 | `reject_reason` | `text` |  |  | Lý do từ chối |
| 16 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm gửi |
| 17 | `updated_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm cập nhật gần nhất |

*Bảng D.17: Từ điển dữ liệu bảng `bookings`*

**D.18. Bảng `maintenance_plans`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `text` | PK |  | Mã kế hoạch |
| 2 | `group_name` | `text` |  | NOT NULL | Nhóm thiết bị được bảo trì |
| 3 | `kind` | `enum maint_kind` |  | NOT NULL | Loại bảo trì: điện, lạnh, nghe nhìn, PCCC, CNTT |
| 4 | `device_count` | `integer` |  | NOT NULL, DEFAULT 1 | Số thiết bị trong nhóm |
| 5 | `cycle_days` | `integer` |  | NOT NULL | Chu kỳ bảo trì (ngày) |
| 6 | `cycle_label` | `text` |  | NOT NULL | Nhãn chu kỳ hiển thị |
| 7 | `next_date` | `text` |  | NOT NULL | Ngày bảo trì kế tiếp |
| 8 | `assignee_team` | `text` |  | NOT NULL | Tổ phụ trách |
| 9 | `progress_pct` | `integer` |  | NOT NULL, DEFAULT 0 | Tiến độ chu kỳ hiện tại (%) |
| 10 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm tạo |

*Bảng D.18: Từ điển dữ liệu bảng `maintenance_plans`*

**D.19. Bảng `maintenance_tasks`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `text` | PK |  | Mã công việc |
| 2 | `seq` | `serial` |  | NOT NULL, UNIQUE | Số thứ tự sinh mã |
| 3 | `plan_id` | `text` | FK | → `maintenance_plans.id (ON DELETE SET NULL)` | Kế hoạch sinh ra công việc (null khi tạo lẻ) |
| 4 | `title` | `text` |  | NOT NULL | Tên công việc |
| 5 | `kind` | `enum maint_kind` |  | NOT NULL | Loại bảo trì |
| 6 | `scheduled_date` | `text` |  | NOT NULL | Ngày thực hiện |
| 7 | `scheduled_time` | `text` |  | NOT NULL, DEFAULT 08:00 | Giờ thực hiện |
| 8 | `assignee_team` | `text` |  | NOT NULL | Tổ phụ trách |
| 9 | `room_code` | `text` | FK | → `rooms.code` | Phòng liên quan |
| 10 | `equipment_code` | `text` | FK | → `equipment.code` | Thiết bị liên quan |
| 11 | `status` | `enum maint_task_status` |  | NOT NULL, DEFAULT SCHEDULED | SCHEDULED / IN_PROGRESS / DONE / SKIPPED |
| 12 | `source` | `text` |  | NOT NULL, DEFAULT MANUAL | Nguồn tạo: MANUAL hoặc gợi ý từ lịch sử sự cố |
| 13 | `notes` | `text` |  |  | Ghi chú |
| 14 | `completed_at` | `timestamptz` |  |  | Thời điểm hoàn thành |
| 15 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm tạo |

*Bảng D.19: Từ điển dữ liệu bảng `maintenance_tasks`*

**D.20. Bảng `events`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `text` | PK |  | Mã sự kiện |
| 2 | `slug` | `text` |  | NOT NULL, UNIQUE | Định danh dùng trong đường dẫn |
| 3 | `type` | `enum event_type` |  | NOT NULL | Workshop / Triển lãm / Hội thảo / Cuộc thi |
| 4 | `org` | `text` |  | NOT NULL | Đơn vị tổ chức |
| 5 | `title` | `text` |  | NOT NULL | Tên sự kiện |
| 6 | `event_date` | `text` |  | NOT NULL | Ngày diễn ra |
| 7 | `time_label` | `text` |  | NOT NULL | Khung giờ hiển thị |
| 8 | `place` | `text` |  | NOT NULL | Địa điểm |
| 9 | `place_note` | `text` |  |  | Ghi chú địa điểm |
| 10 | `capacity` | `integer` |  | NOT NULL | Sức chứa; vượt thì vào danh sách chờ |
| 11 | `description` | `text` |  | NOT NULL | Mô tả |
| 12 | `status` | `text` |  | NOT NULL, DEFAULT OPEN | Trạng thái mở đăng ký |
| 13 | `ai_summary` | `text` |  |  | Tóm tắt ngắn hiển thị trên thẻ sự kiện |
| 14 | `created_by` | `text` | FK | → `users.id` | Người tạo |
| 15 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm tạo |

*Bảng D.20: Từ điển dữ liệu bảng `events`*

**D.21. Bảng `event_registrations`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `event_id` | `text` | PK, FK | → `events.id (ON DELETE CASCADE)` | Sự kiện |
| 2 | `user_id` | `text` | PK, FK | → `users.id (ON DELETE CASCADE)` | Người đăng ký |
| 3 | `status` | `enum event_reg_status` |  | NOT NULL, DEFAULT REGISTERED | REGISTERED / WAITLIST / CHECKED_IN / CANCELLED |
| 4 | `checked_in_at` | `timestamptz` |  |  | Thời điểm soát vé |
| 5 | `rating` | `integer` |  |  | Đánh giá sau sự kiện |
| 6 | `feedback` | `text` |  |  | Góp ý sau sự kiện |
| 7 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm đăng ký |

*Bảng D.21: Từ điển dữ liệu bảng `event_registrations`*

**D.22. Bảng `attendance_sessions`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `text` | PK |  | Mã buổi điểm danh |
| 2 | `seq` | `serial` |  | NOT NULL, UNIQUE | Số thứ tự sinh mã |
| 3 | `subject` | `text` |  | NOT NULL | Môn học |
| 4 | `room_code` | `text` | FK | NOT NULL; → `rooms.code` | Phòng học |
| 5 | `lecturer_id` | `text` | FK | NOT NULL; → `users.id` | Giảng viên mở buổi |
| 6 | `session_date` | `text` |  | NOT NULL | Ngày học |
| 7 | `time_label` | `text` |  | NOT NULL | Khung giờ hiển thị |
| 8 | `total_students` | `integer` |  | NOT NULL, DEFAULT 60 | Sĩ số lớp |
| 9 | `require_gps` | `boolean` |  | NOT NULL, DEFAULT true | Có yêu cầu vị trí GPS khi điểm danh |
| 10 | `anchor_lat` | `double precision` |  |  | Vĩ độ neo của phòng (mặc định tọa độ khuôn viên) |
| 11 | `anchor_lng` | `double precision` |  |  | Kinh độ neo của phòng (mặc định tọa độ khuôn viên) |
| 12 | `radius_m` | `integer` |  | NOT NULL, DEFAULT 50 | Bán kính cho phép khi xác minh GPS (mét, 10–2 000) |
| 13 | `secret` | `text` |  | NOT NULL | Khóa ký mã QR HMAC-SHA256 (128 bit ngẫu nhiên) |
| 14 | `active` | `boolean` |  | NOT NULL, DEFAULT true | Buổi đang mở điểm danh |
| 15 | `ended_at` | `timestamptz` |  |  | Thời điểm kết thúc buổi |
| 16 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm mở buổi |

*Bảng D.22: Từ điển dữ liệu bảng `attendance_sessions`*

**D.23. Bảng `attendance_records`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `session_id` | `text` | PK, FK | → `attendance_sessions.id (ON DELETE CASCADE)` | Buổi điểm danh |
| 2 | `student_id` | `text` | PK, FK | → `users.id (ON DELETE CASCADE)` | Sinh viên |
| 3 | `status` | `enum attendance_record_status` |  | NOT NULL, DEFAULT PRESENT | PRESENT / LATE / ABSENT / EXCUSED |
| 4 | `via` | `text` |  | NOT NULL, DEFAULT QR | Cách điểm danh: QR hoặc thủ công |
| 5 | `lat` | `double precision` |  |  | Vĩ độ thiết bị lúc điểm danh |
| 6 | `lng` | `double precision` |  |  | Kinh độ thiết bị lúc điểm danh |
| 7 | `distance_m` | `integer` |  |  | Khoảng cách Haversine tới tọa độ neo (mét) |
| 8 | `checked_in_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm điểm danh |

*Bảng D.23: Từ điển dữ liệu bảng `attendance_records`*

**D.24. Bảng `lost_found_items`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `text` | PK |  | Mã tin |
| 2 | `seq` | `serial` |  | NOT NULL, UNIQUE | Số thứ tự sinh mã |
| 3 | `kind` | `enum lost_found_kind` |  | NOT NULL | FOUND (nhặt được) / SEEKING (đang tìm) |
| 4 | `title` | `text` |  | NOT NULL | Tên đồ vật |
| 5 | `place` | `text` |  | NOT NULL | Nơi nhặt được hoặc nơi mất |
| 6 | `description` | `text` |  |  | Mô tả |
| 7 | `status` | `enum lost_found_status` |  | NOT NULL | KEEPING / SEEKING / RETURNED |
| 8 | `reporter_id` | `text` | FK | NOT NULL; → `users.id` | Người đăng tin |
| 9 | `resolved_by` | `text` | FK | → `users.id` | Người xác nhận đã trả |
| 10 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm đăng |
| 11 | `resolved_at` | `timestamptz` |  |  | Thời điểm trả |

*Bảng D.24: Từ điển dữ liệu bảng `lost_found_items`*

**D.25. Bảng `device_loans`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `serial` | PK |  | Khóa chính tự tăng |
| 2 | `room` | `text` |  | NOT NULL | Phòng sử dụng (văn bản tự do) |
| 3 | `receive_at` | `text` |  | NOT NULL | Thời điểm nhận thiết bị |
| 4 | `return_at` | `text` |  | NOT NULL | Thời điểm trả thiết bị |
| 5 | `items` | `jsonb` |  | NOT NULL, DEFAULT [] | Danh sách thiết bị mượn [{name, qty}] |
| 6 | `requester_name` | `text` |  | NOT NULL | Tên người mượn (văn bản tự do) |
| 7 | `status` | `text` |  | NOT NULL, DEFAULT pending | Trạng thái phiếu |
| 8 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm tạo phiếu |

*Bảng D.25: Từ điển dữ liệu bảng `device_loans`*

**D.26. Bảng `push_subscriptions`**

| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |
| :-: | --- | --- | :-: | --- | --- |
| 1 | `id` | `serial` | PK |  | Khóa chính tự tăng |
| 2 | `user_id` | `text` | FK | NOT NULL; → `users.id (ON DELETE CASCADE)` | Tài khoản sở hữu thiết bị |
| 3 | `endpoint` | `text` |  | NOT NULL, UNIQUE | Endpoint dịch vụ đẩy của trình duyệt |
| 4 | `p256dh` | `text` |  | NOT NULL | Khóa công khai ECDH của trình duyệt |
| 5 | `auth` | `text` |  | NOT NULL | Khóa xác thực của đăng ký |
| 6 | `user_agent` | `text` |  | NOT NULL, DEFAULT  | Trình duyệt đã đăng ký (tối đa 300 ký tự) |
| 7 | `created_at` | `timestamptz` |  | NOT NULL, DEFAULT now() | Thời điểm đăng ký |

*Bảng D.26: Từ điển dữ liệu bảng `push_subscriptions`*
