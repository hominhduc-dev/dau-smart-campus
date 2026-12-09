# Quy chuẩn Biểu đồ Thực thể – Liên kết (ERD · Crow's Foot)

> **Lưu ý quan trọng:** ERD là sơ đồ thiết kế cơ sở dữ liệu quan hệ, **không phải** biểu đồ UML. Không gộp lẫn ERD với Class Diagram.

## 1. Ký hiệu Crow's Foot trên Draw.io

| Thành phần | Quy chuẩn | Style Draw.io |
| --- | --- | --- |
| **Table (Bảng)** | Hộp bảng gồm tiêu đề + danh sách cột | `shape=table;startSize=30;container=1;collapsible=1;childLayout=tableLayout;fixedRows=1;rowLines=0;fontStyle=1;strokeColor=#111827;fillColor=#F1F5F9;` |
| **Row (Cột)** | Mỗi cột là 1 dòng con (`parent=tableId`): ghi `PK` / `FK` / `UK`, tên cột, kiểu dữ liệu, `NN` (Not Null) | `shape=tableRow;horizontal=0;startSize=0;swimlaneHead=0;swimlaneBody=0;fillColor=none;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;fontSize=11;` |
| **1 : 1** | Bắt buộc 1 – 1 | `startArrow=ERmandOne;endArrow=ERmandOne;html=1;` |
| **1 : N (bắt buộc / tùy chọn)** | Chân chim phía nhiều (`ERoneToMany` hoặc `ERzeroToMany`), gạch đơn phía 1 (`ERmandOne` hoặc `ERzeroToOne`) | `startArrow=ERmandOne;endArrow=ERzeroToMany;html=1;` |

> Có thể tái sử dụng script sinh từ DDL SQL (nếu có `drawio-skill/scripts/sqlerd.py`) để dựng nhanh cấu trúc bảng, rồi kiểm tra và chỉnh tay phần chú thích.

## 2. Quy tắc chuẩn hóa & đồng bộ Schema

- **Bám sát nguồn chuẩn schema:** Đọc trực tiếp tệp khai báo schema ORM (Drizzle, Prisma, TypeORM…) hoặc thư mục migration SQL của dự án. Mọi tên bảng, cột, enum, khóa ngoại (`references`) và chỉ mục phải khớp code.
- **Tách quan hệ N – N:** Quan hệ nhiều-nhiều ở mức logic phải được phân rã thành bảng trung gian (ví dụ `order_items`, `user_roles`, `event_registrations`) kèm khóa chính kép hoặc `UNIQUE`.
- **Chỉ rõ đặc trưng kiến trúc:** Đánh dấu rõ các bảng phục vụ độ tin cậy nếu hệ thống có dùng (VD: `idempotency_keys`, `outbox_events`, `audit_logs`) để người chấm thấy rõ thiết kế dữ liệu.
- **Phân cụm theo miền:** Nếu có > 15 bảng, tách thành **ERD phân hệ lõi** và **ERD phân hệ mở rộng** (thay vì nhồi chung 1 hình) để giữ cỡ chữ đọc rõ trên khổ A4.
