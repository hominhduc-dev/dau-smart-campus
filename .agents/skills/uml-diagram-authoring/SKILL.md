---
name: uml-diagram-authoring
description: >-
  Author, validate, and visually QA standard UML & database diagrams plus 7-row Vietnamese
  Use Case specifications (đặc tả Use Case) for Vietnamese IT projects and graduation theses:
  Use Case (tổng quát & chi tiết), Activity, Sequence (tuần tự), Collaboration /
  Communication BCE (cộng tác), Class (lớp), State Machine (trạng thái), Component &
  Deployment (thành phần & triển khai), and ERD. Produces editable .drawio sources plus
  crisp .svg/.png outputs. Use whenever the user asks to draw, review, fix, or specify
  any UML, BCE, Use Case, or ERD artifact.
---

# UML & ERD Diagram Authoring

Quy trình chuẩn hóa để vẽ đúng ngữ nghĩa UML/ERD, đồng bộ giữa các sơ đồ trong cùng hệ thống và xuất ra file `.drawio` (chỉnh sửa được) kèm `.svg`/`.png` sắc nét, không đè chữ.

## Bộ định tuyến loại sơ đồ (chỉ đọc file cần dùng)

| Khi người dùng yêu cầu | Loại sơ đồ | Tài liệu chuẩn cần đọc |
| --- | --- | --- |
| Quy chuẩn chung về phông chữ, màu sắc, khổ A4, đặt tên file | Quy chuẩn đồ hoạ chung | [`references/visual-style-guide.md`](./references/visual-style-guide.md) |
| Tác nhân, phạm vi hệ thống, chức năng (`include`/`extend`) | Use Case (tổng quát & chi tiết) | [`references/use-case.md`](./references/use-case.md) |
| Viết bảng đặc tả Use Case (7 hạng mục, luồng phụ 3a/4a, truy vết) | Đặc tả Use Case | [`references/use-case-specification.md`](./references/use-case-specification.md) |
| Luồng xử lý, rẽ nhánh `[guard]`, song song, swimlane | Activity | [`references/activity.md`](./references/activity.md) |
| Trình tự gọi theo thời gian, lifeline, activation, `alt`/`loop` | Sequence (Tuần tự) | [`references/sequence.md`](./references/sequence.md) |
| Tương tác đối tượng BCE, link không mũi tên, thông điệp song song | Collaboration / Communication (Cộng tác) | [`references/collaboration-bce.md`](./references/collaboration-bce.md) |
| Lớp phân tích / thiết kế, thuộc tính, phương thức, kế thừa/hợp thành | Class (Lớp) | [`references/class-diagram.md`](./references/class-diagram.md) |
| Vòng đời thực thể, trạng thái, sự kiện chuyển trạng thái | State Machine (Trạng thái) | [`references/state-machine.md`](./references/state-machine.md) |
| Mô-đun phần mềm, giao diện cung cấp/yêu cầu, node triển khai VPS/Cloud | Component & Deployment | [`references/component-deployment.md`](./references/component-deployment.md) |
| Bảng CSDL, khóa chính/ngoại, Crow's Foot (không phải UML) | ERD | [`references/erd.md`](./references/erd.md) |
| Xuất ảnh, kiểm tra cấu trúc XML, QA trực quan chống đè chữ | Kiểm tra & Xuất file | [`references/visual-qa-and-export.md`](./references/visual-qa-and-export.md) |

## Quy trình thực hiện 6 bước

1. **Thu thập bằng chứng từ mã nguồn/tài liệu thật:**
   - Đọc controller, service, schema CSDL, route giao diện, hoặc đặc tả Use Case đã duyệt trước khi đặt tên đối tượng/hàm/endpoint.
   - Tuyệt đối không tự bịa API, bảng dữ liệu hay trạng thái không tồn tại trong dự án (nếu là bản đề xuất, ghi chú rõ giả định).
2. **Đọc đúng tài liệu tham chiếu:**
   - Chỉ mở file tương ứng trong `./references/` cho loại sơ đồ đang vẽ.
3. **Giữ nhất quán xuyên suốt các sơ đồ:**
   - Tên Actor, Use Case, lớp/đối tượng (`:AuthService`, `:OrderService`, `:NotificationRelay`), thông điệp và trạng thái phải khớp 1-1 giữa **Use Case ↔ Sequence ↔ Collaboration (BCE) ↔ Class ↔ State ↔ ERD**.
   - Văn bản tiếng Việt giữ thuật ngữ nhất quán; từ khóa kỹ thuật/endpoint/hàm giữ nguyên tên thật trong code dự án.
4. **Sinh cặp file `.drawio` + `.svg` sạch, đủ khoảng trống:**
   - Với **Collaboration (BCE)**: ưu tiên viết script Python sinh đồng thời cả `.drawio` và `.svg` từ cùng cấu trúc dữ liệu đặc tả, tự kiểm tra 4 cặp liên kết BCE.
   - Với **Sequence**: nếu có `drawio-skill` (`seqlayout.py`), tận dụng để tính tọa độ lifeline/activation bar tự động rồi thu gọn kích thước đầu lifeline về tỉ lệ chuẩn (tránh bị kéo bẹt ngang).
   - Đặt nền trắng `#FFFFFF`, giãn khoảng cách ngang `≥ 220–320 px`, dọc `≥ 160–240 px`; tránh đường cắt chéo và không đặt chữ đè lên đường nối.
5. **Kiểm tra cấu trúc & quy tắc tự động:**
   - Chạy kiểm tra XML (thêm `--bce`, `--erd` hoặc `--mono` tùy loại sơ đồ):
     ```bash
     python .agents/skills/uml-diagram-authoring/scripts/validate_drawio.py <duong_dan_file.drawio> [--bce] [--erd] [--mono]
     ```
   - Xuất ảnh PNG kiểm tra (dùng Chromium/Edge để hiển thị chuẩn nét đứt, tiếng Việt có dấu và hộp chữ nền trắng):
     ```bash
     node .agents/skills/uml-diagram-authoring/scripts/render_svg_to_png.mjs <file_hoac_thu_muc_svg> <thu_muc_png_ra>
     ```
6. **Kiểm tra trực quan từng ảnh PNG (bắt buộc):**
   - Dùng `read_file` mở **từng ảnh `.png` đã xuất** theo checklist trong [`references/visual-qa-and-export.md`](./references/visual-qa-and-export.md).
   - Nếu thấy chữ bị cắt, đè viền/đường nối, sai hướng mũi tên hoặc thiếu nét BCE → sửa script/XML, sinh lại, xuất lại PNG và mở xem lại cho tới khi sạch lỗi mới được báo xong.

## Các lỗi cấm kỵ (Anti-patterns)

- **Không nhầm lẫn Class Diagram với ERD:** Class có phương thức và quan hệ OOP (`kế thừa`, `hợp thành`, `phụ thuộc`); ERD dùng bảng/cột/`PK`/`FK` và chân chim Crow's Foot.
- **Không vẽ mũi tên ngay trên đường liên kết (Link) của Collaboration Diagram:** Đường nối là nét thẳng không mũi tên; mũi tên thông điệp phải đặt nhỏ, **song song bên cạnh** đường nối.
- **Không phá vỡ 3 cặp kết nối BCE:** Cấm nối trực tiếp `Actor ↔ Entity` hoặc `Boundary ↔ Entity`.
- **Không vẽ sai chiều `<<extend>>` trong Use Case:** `<<extend>>` đi từ Use Case mở rộng **trỏ về** Use Case gốc (ngược chiều với `<<include>>`).
- **Không báo "đã kiểm tra" nếu chưa mở xem PNG thật** sau lần chỉnh sửa cuối cùng.
