# Quy chuẩn Biểu đồ Hoạt động (UML Activity Diagram)

Dùng để mô tả **luồng xử lý nghiệp vụ từng bước**, rẽ nhánh điều kiện, xử lý song song và phân chia trách nhiệm theo **Swimlane**.

## 1. Thành phần & Ký hiệu Draw.io

| Thành phần | Ý nghĩa | Style Draw.io gợi ý |
| --- | --- | --- |
| **Initial Node** | Điểm bắt đầu (chấm tròn đen đặc, 24×24). Mỗi luồng chỉ có 1 điểm đầu | `ellipse;html=1;fillColor=#111827;strokeColor=#111827;` |
| **Activity Final** | Kết thúc toàn bộ quy trình (mắt bò tròn viền ngoài + nhân đen, 28×28) | `ellipse;shape=doubleEllipse;html=1;fillColor=#111827;strokeColor=#111827;` (hoặc 2 vòng đồng tâm) |
| **Flow Final** | Kết thúc riêng 1 nhánh song song (vòng tròn có dấu `×`) | `shape=sumEllipse;perimeter=ellipsePerimeter;html=1;fillColor=#FFFFFF;strokeColor=#111827;` |
| **Action** | Hình chữ nhật bo tròn; tên là cụm động từ (`Kiểm tra Idempotency-Key`) | `rounded=1;arcSize=20;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#111827;` |
| **Decision / Merge** | Hình thoi (44×44). Decision: 1 vào → nhiều ra có `[điều_kiện]`; Merge: nhiều vào → 1 ra | `rhombus;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#111827;` |
| **Fork / Join** | Thanh ngang/dọc đen dày (`height=6`). Fork: 1 vào → nhiều nhánh chạy đồng thời; Join: đồng bộ chờ đủ nhánh | `rounded=0;html=1;fillColor=#111827;strokeColor=#111827;` |
| **Control Flow** | Mũi tên liền nét nối tuần tự các bước | `edgeStyle=orthogonalEdgeStyle;rounded=0;endArrow=open;html=1;strokeColor=#111827;` |
| **Swimlane** | Cột phân trách nhiệm theo vai trò hoặc tầng (`Client / PWA`, `API Service`, `DB / Outbox`) | `swimlane;startSize=28;html=1;fillColor=#F8FAFC;strokeColor=#111827;` |

## 2. Quy tắc bắt buộc

- **Nhãn điều kiện `[guard]` phải đầy đủ và loại trừ nhau:** Mọi nhánh ra từ Decision đều phải ghi điều kiện trong ngoặc vuông (`[có mạng]`, `[mất mạng]`; `[hợp lệ]`, `[sai định dạng]`), tránh trường hợp nhánh cụt không phủ hết đầu vào.
- **Phân biệt Merge và Join:**
  - Dùng **Merge (hình thoi)** để gom các nhánh rẽ từ **Decision**.
  - Dùng **Join (thanh đen)** để gom các nhánh tách từ **Fork**; tuyệt đối không dùng Decision/Merge thay cho Fork/Join và ngược lại.
- **Khớp Swimlane với bằng chứng kiến trúc:** Chỉ đặt tên Swimlane theo vai trò hoặc thành phần có thật trong đặc tả Use Case / mã nguồn.
- **Không vẽ vòng lặp vô tận không có điều kiện thoát:** Mọi vòng lặp quay lại bước trước phải đi qua Decision có guard thoát rõ ràng.
