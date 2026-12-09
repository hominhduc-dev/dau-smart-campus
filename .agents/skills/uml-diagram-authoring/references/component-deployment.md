# Quy chuẩn Biểu đồ Thành phần & Triển khai (Component & Deployment Diagram)

Dùng để mô tả **kiến trúc mô-đun phần mềm** (Component) và **hạ tầng vật lý / container khi triển khai** (Deployment).

## 1. Biểu đồ Thành phần (UML Component Diagram)

- **Component:** Hình chữ nhật có biểu tượng component ở góc trên phải hoặc nhãn `«component»` (`rounded=0;html=1;shape=component;` hoặc `swimlane` kèm `«component»`).
- **Provided Interface (kẹo mút - lollipop):** Vòng tròn nhỏ đầu thanh nối ra ngoài (`«REST API»`, `«Socket.IO»`) chỉ giao diện component **cung cấp**.
- **Required Interface (ổ cắm - socket):** Hình bán nguyệt ôm vào lollipop chỉ giao diện component **phụ thuộc vào**.
- **Dependency:** Mũi tên nét đứt đầu mở `--->` nối từ bên gọi tới bên được gọi.
- **Nhóm theo tầng:** Có thể gom các component trong các gói/container như `Client / Frontend`, `Backend API Modules`, `Persistence & Infra`.

## 2. Biểu đồ Triển khai (UML Deployment Diagram)

- **Node (thiết bị / môi trường thực thi):** Hình khối hộp 3D (`shape=cube;` trong Draw.io) gắn stereotype:
  - `«device»` cho phần cứng / máy khách / VPS (`Trình duyệt / PWA`, `VPS Ubuntu`).
  - `«executionEnvironment»` cho runtime / container (`Next.js Server`, `Docker · NestJS API`, `Docker · Redis 7`, `Supabase PostgreSQL 17`).
- **Artifact:** Tài liệu/gói chạy nằm trong Node (`«artifact» dist/main.js`, `«artifact» public/sw.js`).
- **Communication Path:** Đường thẳng nối giữa 2 Node (không lồng nhiều mũi tên rối), gắn **giao thức & cổng** (`«HTTPS · REST»`, `«WSS · Socket.IO»`, `«TLS :5432 · Session Pooler»`, `«TCP :6379»`).

## 3. Quy tắc kiểm tra

- **Đúng thực tế triển khai:** Không vẽ thành phần hoặc dịch vụ không có trong kiến trúc thực (kiểm tra tệp cấu hình triển khai thực tế của dự án như `docker-compose*.yml`, cấu hình Nginx/reverse proxy, và tài liệu deploy).
- **Phân biệt Component và Deployment:** Component nói về **mã nguồn/mô-đun logic**; Deployment nói về **nút mạng/container/máy chủ vật lý**.
