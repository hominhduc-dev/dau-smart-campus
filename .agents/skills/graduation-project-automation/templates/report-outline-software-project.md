# Outline báo cáo đồ án CNTT — phát triển hệ thống phần mềm

> **Mẫu tham khảo:** cấu trúc này dựa trên outline người dùng cung cấp. Không phải quy định chính thức của trường. Trước khi viết, thay đổi thứ tự, tên chương, định dạng và độ dài theo đề cương/mẫu do khoa hoặc giảng viên hướng dẫn ban hành. Chỉ giữ các mục có căn cứ trong đề tài; không tạo nội dung để lấp đủ mục.

## Phần đầu báo cáo

- Trang bìa chính và phụ
- Lời cam đoan, lời cảm ơn (nếu trường yêu cầu)
- Tóm tắt đồ án
- Mục lục
- Danh mục từ viết tắt, hình/sơ đồ, bảng biểu (nếu có)

## Chương 1. Tổng quan đề tài

1.1 Giới thiệu đề tài  
1.2 Lý do chọn đề tài  
1.3 Phát biểu bài toán  
1.4 Mục tiêu: tổng quát và cụ thể  
1.5 Đối tượng và phạm vi: đối tượng nghiên cứu, người dùng, chức năng, giới hạn  
1.6 Phương pháp nghiên cứu  
1.7 Kết quả dự kiến (đổi thành kết quả đạt được khi tổng kết, dựa trên bằng chứng)  
1.8 Bố cục báo cáo

## Chương 2. Cơ sở lý thuyết và công nghệ sử dụng

2.1 Các khái niệm/ngữ cảnh liên quan  
2.2 Công nghệ và kiến trúc thực sự dùng trong đồ án (ví dụ web, client-server, nhiều lớp, REST API nếu phù hợp)  
2.3 Frontend  
2.4 Backend  
2.5 Hệ quản trị cơ sở dữ liệu  
2.6 Xác thực/phân quyền (nếu có)  
2.7 UML hoặc phương pháp mô hình hóa thực sự sử dụng  
2.8 Công cụ phát triển  
2.9 Lý do lựa chọn công nghệ

Chỉ trình bày kiến thức phục vụ thiết kế/triển khai thực tế. Không mặc định đề tài dùng toàn bộ các mục ví dụ.

## Chương 3. Khảo sát và phân tích hệ thống

3.1 Khảo sát hiện trạng: bối cảnh, quy trình hiện tại, vấn đề có bằng chứng, giải pháp đề xuất  
3.2 Yêu cầu: nghiệp vụ, chức năng, phi chức năng, ràng buộc  
3.3 Tác nhân và vai trò (theo phạm vi đã duyệt)  
3.4 Phân tích chức năng: danh sách chức năng; BFD hoặc ma trận quyền nếu hữu ích/yêu cầu  
3.5 Mô hình Use Case: tổng quát và phân rã theo vai trò/miền nghiệp vụ khi cần  
3.6 Đặc tả Use Case: mục tiêu, tác nhân, tiền/hậu điều kiện, luồng chính, luồng thay thế/ngoại lệ, quy tắc và truy vết yêu cầu  
3.7 Mô hình hóa nghiệp vụ: Activity; Flowchart hoặc DFD chỉ khi phương pháp và đề tài cần  
3.8 Tổng kết chương

## Chương 4. Thiết kế hệ thống

4.1 Kiến trúc: tổng thể và các lớp/thành phần có thật hoặc được đề xuất rõ ràng  
4.2 Tương tác: Sequence cho các luồng quan trọng  
4.3 Mô hình lớp: phạm vi mô hình, lớp và quan hệ  
4.4 Thiết kế dữ liệu: ERD, mô hình quan hệ, từ điển dữ liệu, ràng buộc/chuẩn hóa khi phù hợp  
4.5 API: quy ước, endpoint, request/response, lỗi nếu hệ thống có API  
4.6 Bảo mật và phân quyền: mô tả cơ chế đã thiết kế/triển khai, phân biệt rõ trạng thái  
4.7 Thiết kế giao diện: điều hướng, wireframe/màn hình tiêu biểu theo vai trò  
4.8 Triển khai: sơ đồ deployment và môi trường nếu có căn cứ  
4.9 Tổng kết chương

## Chương 5. Xây dựng và kiểm thử hệ thống

5.1 Môi trường phát triển  
5.2 Cấu trúc mã nguồn  
5.3 Hiện thực cơ sở dữ liệu  
5.4 Hiện thực backend  
5.5 Hiện thực frontend  
5.6 Chức năng đã xây dựng: ảnh giao diện/kết quả gắn với chức năng và vai trò  
5.7 Kiểm thử: mục tiêu, phương pháp, test case, kết quả thực chạy, kiểm thử API/phân quyền/hiệu năng nếu đã làm  
5.8 Triển khai (nếu đã triển khai)  
5.9 Đánh giá kết quả thực nghiệm, chỉ dùng số liệu có nguồn/bằng chứng  
5.10 Tổng kết chương

## Chương 6. Kết luận và hướng phát triển

6.1 Kết quả đạt được  
6.2 Mức độ đáp ứng từng mục tiêu  
6.3 Ưu điểm  
6.4 Hạn chế  
6.5 Hướng phát triển

## Cuối báo cáo

- Tài liệu tham khảo theo chuẩn trường quy định
- Phụ lục phù hợp: cài đặt, hướng dẫn sử dụng, API, test case chi tiết, tài liệu bổ trợ. Không đưa mã nguồn dài vào thân báo cáo nếu trường không yêu cầu.

## Mạch truy vết tối thiểu

Mục tiêu/phạm vi (Ch.1) → yêu cầu và Use Case (Ch.3) → thiết kế (Ch.4) → chức năng và kiểm thử thực tế (Ch.5) → đánh giá đạt/chưa đạt và hạn chế (Ch.6). Mỗi kết luận phải có bằng chứng; đề xuất trong thiết kế không được mô tả như tính năng đã hoàn thành.

## Độ dài và định dạng

Tài liệu nguồn gợi ý tổng khoảng 80–120 trang và thông số A4, Times New Roman 13–14, giãn dòng 1.5, lề cụ thể. Đây chỉ là gợi ý, không đưa làm mặc định vào báo cáo. Dùng hướng dẫn chính thức của trường cho số trang, font, cỡ chữ, lề, đánh số, trích dẫn và bìa.

## Hướng dẫn cho agent

1. Trước khi tạo mục lục, hỏi hoặc tìm trong tài liệu dự án quy định của trường, loại đề tài, trạng thái triển khai và phạm vi được duyệt. Nếu chưa có quy định trường, dùng outline này làm bản nháp và ghi rõ cần xác nhận.
2. Đề xuất giữ/bỏ/đổi từng nhóm mục dựa trên bằng chứng dự án; không tự điền actor, công nghệ, sơ đồ, kiểm thử, kết quả, hoặc số trang.
3. Gắn trạng thái cho từng mục: `planned`, `draft`, `evidence_needed`, `reviewed`, `approved`. Phân biệt kết quả dự kiến với kết quả thực đạt.
4. Kiểm tra truy vết giữa chương; phát hiện mục không có căn cứ, mục lặp, hoặc tuyên bố triển khai/kiểm thử thiếu bằng chứng.
5. Chỉ tạo DOCX sau khi outline và quy cách được người dùng/giảng viên duyệt.
