# Quy chuẩn Biểu đồ Lớp (UML Class Diagram)

Dùng để mô hình hóa **cấu trúc tĩnh của hệ thống**: các lớp, thuộc tính, phương thức và quan hệ hướng đối tượng. Cần phân tách rõ **Lớp mức phân tích** (thực thể miền nghiệp vụ) và **Lớp mức thiết kế** (service, controller, store, gateway bám sát mã nguồn).

## 1. Cấu trúc hộp lớp (3 ngăn)

1. **Ngăn 1 (Tên lớp):** In đậm, căn giữa; dùng stereotype nếu cần (`«service»`, `«gateway»`, `«interface»`, `«store»`, `«abstract»`).
2. **Ngăn 2 (Thuộc tính):** `phạmVi tênThuộcTính : KiểuDữLiệu [= giáTrịMặcĐịnh]`.
3. **Ngăn 3 (Phương thức):** `phạmVi tênPhươngThức(thamSố : Kiểu) : KiểuTrảVề`.
   - Ký hiệu phạm vi (Visibility): `+` public · `-` private · `#` protected · `~` package.

## 2. Quan hệ & Ký hiệu Draw.io

| Quan hệ | Ý nghĩa | Style Draw.io |
| --- | --- | --- |
| **Association** | Liên kết giữa hai lớp (kèm bội số `1`, `0..1`, `1..*`, `0..*`) | `endArrow=none;html=1;strokeColor=#111827;` (hoặc `endArrow=open;` nếu có hướng điều hướng) |
| **Aggregation** | Tập hợp lỏng (phần tử có thể tồn tại độc lập với toàn thể) | `startArrow=diamondThin;startFill=0;endArrow=none;html=1;` (thoi rỗng ở phía toàn thể) |
| **Composition** | Hợp thành chặt (toàn thể xóa thì thành phần mất theo, VD: `Order` ↔ `OrderItem`) | `startArrow=diamondThin;startFill=1;endArrow=none;html=1;` (thoi đặc ở phía toàn thể) |
| **Generalization** | Kế thừa (`is-a`). Tam giác rỗng trỏ về lớp cha | `endArrow=block;endFill=0;html=1;` |
| **Realization / Implementation** | Cài đặt interface. Nét đứt + tam giác rỗng trỏ về interface | `endArrow=block;endFill=0;dashed=1;html=1;` |
| **Dependency** | Phụ thuộc tạm thời / gọi dịch vụ (`OrderService` → `NotificationService`). Nét đứt + đầu mở | `endArrow=open;endFill=0;dashed=1;html=1;` |

## 3. Quy tắc kiểm tra chất lượng

- **Không đánh đồng Class Diagram với ERD:** Bảng CSDL, cột `FK`/`PK`, kiểu SQL `varchar`/`uuid` thuộc về **ERD**, không thuộc Class Diagram.
- **Mọi phương thức ở lớp thiết kế phải khớp** với các thông điệp trong Sequence Diagram và Collaboration Diagram (VD: `validateInput()`, `calculateScore()`, `emitEvent()`, `syncState()`).
- **Tránh vẽ lớp "vạn năng":** Nhóm lớp theo gói (Package) hoặc tách riêng theo lớp kiến trúc: mức phân tích miền, gói Backend/API, gói Frontend/Client.
