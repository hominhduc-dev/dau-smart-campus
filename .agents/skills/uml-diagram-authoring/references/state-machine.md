# Quy chuẩn Biểu đồ Trạng thái (UML State Machine Diagram)

Dùng để mô tả **vòng đời và các trạng thái hợp lệ** của một đối tượng có trạng thái phức tạp (ví dụ: đơn hàng/yêu cầu xử lý, phiên kết nối WebSocket, hoặc bản ghi trong hàng đợi đồng bộ).

## 1. Thành phần & Ký hiệu Draw.io

| Thành phần | Ý nghĩa | Style Draw.io gợi ý |
| --- | --- | --- |
| **Initial Pseudostate** | Chấm tròn đen đặc chỉ trạng thái khởi tạo | `ellipse;html=1;fillColor=#111827;strokeColor=#111827;` |
| **Final State** | Mắt bò tròn đồng tâm chỉ trạng thái kết thúc (không còn chuyển tiếp ra) | `ellipse;shape=doubleEllipse;html=1;fillColor=#111827;strokeColor=#111827;` |
| **State** | Hình chữ nhật bo góc (`arcSize=16`). Có thể liệt kê `entry / ...`, `do / ...`, `exit / ...` bên trong | `rounded=1;arcSize=16;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#111827;strokeWidth=1.4;` |
| **Composite State** | Trạng thái cha chứa nhiều trạng thái con lồng nhau | `swimlane;rounded=1;startSize=26;html=1;fillColor=#F8FAFC;strokeColor=#111827;` |
| **Transition** | Mũi tên liền nét đầu mở nối trạng thái nguồn → đích | `edgeStyle=orthogonalEdgeStyle;rounded=1;endArrow=open;html=1;strokeColor=#111827;` |

## 2. Cú pháp nhãn chuyển trạng thái bắt buộc

```text
sự_kiện [điều_kiện_guard] / hành_động
```

- Ví dụ chuẩn:
  - `gửi yêu cầu / sinh mã giao dịch`
  - `bắt đầu xử lý [đủ điều kiện] / ghi nhận thời điểm bắt đầu`
  - `bộ đếm thời gian [quá hạn & chưa xong] / đánh dấu OVERDUE`
  - `người duyệt [chưa đạt] / trả về PROCESSING`

## 3. Quy tắc kiểm tra logic máy trạng thái

- **Không có trạng thái mồ côi (unreachable):** Mọi trạng thái đều phải đi tới được từ Initial State.
- **Không có bẫy kẹt (deadlock) ngoài ý muốn:** Mọi trạng thái chưa phải Final State đều phải có đường chuyển ra hợp lệ.
- **Đối chiếu 1-1 với code:** Đọc trực tiếp tệp máy trạng thái/enum của dự án (VD: `DRAFT`, `PENDING`, `PROCESSING`, `ON_HOLD`, `COMPLETED`, `CANCELLED`) để kiểm tra đủ mọi trạng thái và mọi cạnh chuyển hợp lệ, kể cả nhánh trả lại hoặc tạm hoãn.
