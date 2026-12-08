# Viết và xuất báo cáo đồ án

Áp dụng khi sửa `docs/bao-cao-do-an-tot-nghiep.docx`, `docs/bao-cao-do-an-tot-nghiep.pdf` hoặc `docs/report.md`.
Mẫu của Khoa: **PL02_A** (bìa) và **PL03_B** (ruột thuyết minh). Quyết định liên quan: D39 (ghi đủ MSSV), D40 (bản Word là nguồn chuẩn).

## 1. Nguồn chuẩn

- **`docs/bao-cao-do-an-tot-nghiep.docx` là nguồn chuẩn.** Mọi sửa nội dung làm trực tiếp trên file này.
- `docs/report.md` là bản chữ để đọc và so diff. Sửa chữ trong Word thì sửa đoạn tương ứng trong `report.md` ở cùng commit. Bìa trong `report.md` để chỗ trống (`[Họ và tên sinh viên]`…), thông tin thật chỉ có trong bản Word/PDF.
- **Không** dựng lại Word từ `report.md` bằng `scripts/report/build_docx.py`. Script đó là bản cũ: ra định dạng trước PL03_B (CHƯƠNG I, giãn dòng 1,5, lề gương), mất bìa PL02_A, trang nhận xét và cấu trúc section.
- `docs/bao-cao-do-an-tot-nghiep.pdf` là bản in cuối, luôn xuất lại sau khi sửa Word.
- Hai file báo cáo ghi đủ họ tên, MSSV, lớp, GVHD (D39). Quy tắc không commit dữ liệu cá nhân vẫn áp dụng cho mọi file khác.

## 2. Quy chuẩn trình bày (PL03_B)

| Mục | Quy định |
| --- | --- |
| Trang dọc | A4, lề trái 3 cm, phải 2 cm, trên/dưới 2,5 cm; header/footer cách mép 1,6 cm |
| Trang ngang | Lề trên 3 cm (đầu trang quay vào gáy khi đóng cuốn), dưới 2 cm, trái/phải 2,5 cm. Không xoay trang |
| In | Một mặt. Không chèn trang trắng bù cho trang lẻ |
| Chữ thân bài | Times New Roman 13, giãn dòng 1,3, thụt đầu dòng 1 cm, sau đoạn 6 pt, căn đều hai bên. Phụ lục cỡ 12 |
| Header / footer thân bài | Header: tên đề tài, cỡ 10, căn giữa. Footer: `Sinh viên thực hiện: … ⇥ Hướng dẫn: … ⇥ số trang`, cỡ 10 |
| Đánh số trang | Bìa, nhận xét, TÓM TẮT: không số. Phần đầu (Lời nói đầu → Ký hiệu): số La Mã. Trang 1 bắt đầu từ MỞ ĐẦU |
| Phần đầu | Bìa chính (có gáy) → bìa phụ → NHẬN XÉT CỦA NGƯỜI HƯỚNG DẪN → NHẬN XÉT CỦA NGƯỜI PHẢN BIỆN → TÓM TẮT → LỜI NÓI ĐẦU VÀ LỜI CẢM ƠN → CAM ĐOAN → MỤC LỤC → DANH SÁCH CÁC BẢNG, HÌNH VẼ (bảng trước, hình sau) → DANH SÁCH CÁC KÝ HIỆU, CHỮ VIẾT TẮT |
| Trang nhận xét | Dòng thông tin SV/lớp/người nhận xét, 17 dòng chấm để viết tay, khối "Đà Nẵng, ngày … tháng … năm 2026" và ký tên lệch phải |
| TÓM TẮT | Mở đầu bằng tên đề tài, sinh viên, MSSV, lớp. Trong MỤC LỤC, dòng TÓM TẮT **không ghi số trang** |
| Thân bài | MỞ ĐẦU → Chương 1…4 → KẾT LUẬN → TÀI LIỆU THAM KHẢO → PHỤ LỤC 1…4. Mỗi phần bắt đầu trang mới |
| Tiêu đề | Heading 1: `Chương n: TÊN CHƯƠNG` (tên viết hoa). Chương đi thẳng vào mục n.1, không có đoạn dẫn. Mục: `n.k.`, `n.k.m.`, tối đa `n.k.m.p.` (Heading 2–4). MỞ ĐẦU đánh `1.`, `2.1.` |
| Bảng | Chú thích **trên** bảng, style `Caption Bang`: `Bảng n.k Tên bảng` (không dấu hai chấm, chữ đứng cỡ 13). MỞ ĐẦU dùng `0.k` |
| Hình | Chú thích **dưới** hình, style `Caption Anh`: `Hình n.k Tên hình`. Viết "Hình", không viết "Ảnh" |
| Công thức | Style `Math`, số `(n.k)` sát lề phải |
| Trích dẫn | IEEE `[n]`, đánh số theo thứ tự xuất hiện lần đầu, danh mục ở TÀI LIỆU THAM KHẢO |

Danh sách bảng/hình là trường `TOC \t "Caption Bang,4"` và `TOC \t "Caption Anh,4"`, nên chú thích phải đúng style thì mới vào danh sách. Số chú thích là chữ gõ tay (không dùng trường SEQ): thêm hoặc xoá một bảng/hình thì phải đánh lại số các chú thích sau nó **và** mọi chỗ trong bài nhắc tới chúng ("xem Bảng 3.4").

## 3. Văn phong và số liệu

- Tiếng Việt có dấu, câu ngắn. Thân bài viết khách quan, không xưng "em"; xưng "em" chỉ ở Lời nói đầu và Cam đoan.
- Số thập phân dùng dấu phẩy (`0,86`), nghìn tách bằng dấu cách (`1 822`). Đơn vị đi sau số có dấu cách (`115 ms`, `30 phút`).
- Mọi API, bảng, sự kiện, trạng thái FR/NFR, con số phải kiểm tra trực tiếp trong code, `docs/srs.md`, `docs/system-design.md` hoặc `bench/rq*/results/` trước khi viết. Số đo trên loopback/máy dev phải ghi rõ như vậy.
- Mã phòng theo sơ đồ thật (`P.302`), không viết "A302/Nhà A". Thuật ngữ không có từ Việt rõ ràng thì giữ tiếng Anh, lần đầu kèm giải thích.
- Sơ đồ lấy từ `docs/diagrams/*.drawio` (xuất SVG/PNG vào `docs/diagrams/svg/`); sửa sơ đồ thì sửa file `.drawio`, không sửa ảnh xuất.

## 4. Quy trình sửa báo cáo

1. Sửa nội dung trong Word (`docs/bao-cao-do-an-tot-nghiep.docx`) theo mục 2. Thêm bảng/hình: chép một chú thích có sẵn để giữ style rồi đổi chữ, đánh lại số và tham chiếu phía sau.
2. Sửa đoạn tương ứng trong `docs/report.md` cho khớp chữ và số thứ tự.
3. Thêm trang ngang mới (section `orient="landscape"`) thì chạy lại để đặt lề trên 3 cm:
   `python3 -I scripts/report/landscape_margin.py docs/bao-cao-do-an-tot-nghiep.docx /tmp/ra.docx` rồi chép đè lại.
4. Cập nhật mục lục, danh sách và xuất PDF, chọn một trong hai:
   - Windows có Word (bố cục chuẩn nhất): đóng file rồi chạy `powershell scripts/report/word_post.ps1`.
   - Linux (LibreOffice + python3-uno): `python3 scripts/report/lo_export.py docs/bao-cao-do-an-tot-nghiep.docx docs/bao-cao-do-an-tot-nghiep.pdf`. LibreOffice thiếu font Times New Roman thì dùng Liberation Serif (cùng kích thước chữ), số trang có thể lệch 1–2 trang so với Word.
5. Kiểm tra:
   - `python3 -I scripts/report/docx_layout.py docs/bao-cao-do-an-tot-nghiep.docx`: lề, header/footer từng section.
   - Mở PDF: mục lục khớp số trang, dòng TÓM TẮT không số trang, không có trang trắng thừa, chú thích không tách khỏi bảng/hình.
   - `python3 -I scripts/report/color_pages.py docs/bao-cao-do-an-tot-nghiep.pdf`: danh sách trang in màu.
6. Commit `docx`, `pdf` và `report.md` trong cùng một commit: `docs(report): …`.

## 5. In và đóng cuốn

- In một mặt, khổ 100 % (tắt "Fit to page").
- Chỉ in màu các trang `color_pages.py` liệt kê (bìa, ảnh chụp giao diện, biểu đồ); còn lại in đen trắng.
- Trang ngang: đặt cạnh có lề 3 cm (đầu trang) về phía gáy.
- Đóng cuốn gáy bên trái, bìa gương màu xanh dương theo yêu cầu của Khoa; GVHD ký trên bìa chính.
- Trang 3–4 là hai trang nhận xét, in như trong file để người hướng dẫn và người phản biện viết tay.

## 6. Công cụ trong `scripts/report/`

| Script | Dùng khi | Chạy lại được |
| --- | --- | --- |
| `word_post.ps1` | Cập nhật mục lục, danh sách, trường và xuất PDF bằng Word | Có |
| `lo_export.py` | Như trên, bằng LibreOffice trên Linux | Có |
| `landscape_margin.py` | Đặt lề trang ngang (trên 3 cm) | Có |
| `docx_layout.py` | In bố cục section và kiểu chữ để kiểm tra | Có |
| `color_pages.py` | Liệt kê trang PDF có màu | Có |
| `pl03/replace_cover.py` | Thay bìa bằng mẫu PL02_A | **Không** – đã chạy một lần |
| `pl03/pl03.py` | Chuyển ruột từ định dạng cũ sang PL03_B (đánh số, section, chú thích) | **Không** – chỉ nhận đầu vào định dạng cũ |
| `pl03/nhanxet_lines.py` | Thêm dòng chấm, khối ký tên trang nhận xét | **Không** – chạy lại sẽ nhân đôi |
| `pl03/md_sync.py` | Đồng bộ đánh số `report.md` theo PL03_B | **Không** – đã áp dụng |
| `build_docx.py`, `restore_docx_svgs.py`, `update_docx_*.py`, … | Quy trình cũ dựng Word từ `report.md` | **Không** dùng nữa (D40) |

Các script trong `pl03/` giữ lại để truy vết cách bản Word hiện tại được tạo ra, không phải để chạy lại.
