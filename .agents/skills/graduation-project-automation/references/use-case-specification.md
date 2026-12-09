# Use-case specification
One record per user goal; unique `UC-###`, trace links to approved requirements. Include name, scope/boundary, primary/supporting actors, goal, trigger, preconditions, minimal and success guarantees, numbered main flow, alternate/exception flows with stable IDs and return/termination point, business rules, requirement IDs, priority, questions, assumptions, status/version.

Write observable behavior. Avoid unsupported internals and vague steps. Mark missing details unresolved. Review actor goal, boundary, trigger/outcome, branches, errors, requirement coverage, terminology, and unsupported behavior. Obtain human approval before deriving artifacts.

---

## Khung bảng 7 hạng mục chuẩn báo cáo đồ án (tiếng Việt)

Khi xuất bảng đặc tả Use Case đưa vào báo cáo đồ án (`docs/report.md` / Word), trình bày gọn trong **1 bảng 2 cột (`Hạng mục` | `Nội dung đặc tả`)** gồm đúng **7 hàng**:

| Hạng mục | Nội dung chuẩn |
| --- | --- |
| **Ca sử dụng** | `UC-xx — Tên ca sử dụng` (cụm động từ đơn mục tiêu) |
| **Tác nhân** | Tác nhân chính (và tác nhân cùng thực hiện / phụ trợ nếu có) |
| **Điều kiện trước** | `TĐK-...` và điều kiện tiên quyết đã kiểm chứng |
| **Điều kiện sau** | Kết quả ghi nhận / sự kiện phát ra khi hoàn tất |
| **Luồng sự kiện chính** | Các bước đánh số `1.`, `2.`, `3.`… |
| **Luồng sự kiện phụ** | Nhánh thay thế & ngoại lệ đánh số theo bước rẽ nhánh (`3a.`, `3b.`, `4a.`, `4b.`, `5a.`…) |
| **Truy vết** | **Yêu cầu:** `FR-...`, `NFR-...` · **Quy tắc:** `BR-...` · **API:** `...` · **Sơ đồ:** `Hình ...` |

- Luôn đối chiếu lại tài liệu SRS và mã nguồn hiện tại của dự án trước khi chốt dòng **Truy vết** (không bỏ sót yêu cầu hay endpoint mới bổ sung).
- Quy tắc đặt tên Use Case đơn mục tiêu và sơ đồ Use Case đồng bộ xem thêm ở `.agents/skills/uml-diagram-authoring/references/use-case.md`.
