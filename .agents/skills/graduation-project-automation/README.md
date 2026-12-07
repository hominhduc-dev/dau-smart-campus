# IT Graduation Thesis — AI Agent Guide

Bộ hướng dẫn tái sử dụng cho AI agent hỗ trợ báo cáo đồ án tốt nghiệp ngành CNTT. Dùng cùng project context, quyết định đã duyệt, mã nguồn/schema và quy định chính thức của trường. Mục tiêu là tạo tài liệu có căn cứ, truy vết được và phản ánh trung thực thiết kế cũng như hiện trạng triển khai.

> Đây là framework hướng dẫn, không phải bảo đảm chất lượng học thuật. Sinh viên và người hướng dẫn chịu trách nhiệm xem xét, xác nhận tính đúng và tuân thủ quy định của trường.

## Bắt đầu nhanh

1. Cài `skills/graduation-project-automation/` theo hướng dẫn cài đặt bên dưới.
2. Tạo bản sao `templates/project/` cho mỗi đề tài; lưu đầu vào nguyên gốc trong `inputs/`.
3. Đưa mẫu báo cáo, rubric, quyết định đã xác nhận và tài liệu dự án vào đúng thư mục.
4. Mở phiên agent mới, yêu cầu kiểm kê nguồn và lập baseline yêu cầu. Chưa yêu cầu viết báo cáo hoặc vẽ sơ đồ trước khi duyệt yêu cầu.
5. Duyệt từng cổng: requirements → use cases → diagrams → report outline → chapters/DOCX → final review.

Prompt khởi đầu gợi ý:

> Dùng skill `graduation-project-automation` cho dự án này. Đọc hướng dẫn trường và toàn bộ tài liệu trong `inputs/`. Hãy liệt kê nguồn, phân biệt dữ kiện, suy luận, giả định, mâu thuẫn và câu hỏi còn thiếu. Tạo baseline yêu cầu nháp kèm nguồn và chờ tôi duyệt; chưa tạo nội dung downstream.

## Nguồn thông tin và quy tắc cốt lõi

Ưu tiên quyết định/yêu cầu người dùng xác nhận; tài liệu đặc tả đã duyệt; tài liệu phân tích/thiết kế; mã nguồn và schema để mô tả trạng thái triển khai; tài liệu công nghệ chính thức; nguồn tham khảo đã kiểm chứng. Khi thiết kế khác hiện trạng code, ghi nhận khác biệt thay vì làm cho chúng trông nhất quán giả tạo.

- Không tự phát sinh nghiệp vụ, dữ liệu, kết quả kiểm thử, khảo sát, hiệu năng, trích dẫn hoặc tính năng đã triển khai.
- Đánh dấu nội dung thiếu là `TBD`/`evidence_needed`; phân biệt draft, assumption, proposed, implemented và approved.
- Giữ một nguồn dữ liệu chuẩn và ID ổn định: `REQ-###`, `UC-###`, `DIA-###`, `TC-###`, `FIG-###`.
- Không tự duyệt các cổng cần người dùng, giảng viên hoặc chủ nghiệp vụ phê duyệt.
- Kiểm tra sơ đồ bằng cấu trúc + render + xem ảnh thực tế + so khớp nghiệp vụ; không tuyên bố đã xem hoặc đã sửa nếu chưa làm.
- Chạy kiểm tra truy vết và so sánh với mã nguồn/schema trước khi chốt mô tả hiện trạng.

## Cấu trúc báo cáo tham khảo

Outline 6 chương trong `templates/report-outline-software-project.md` gồm tổng quan; cơ sở lý thuyết/công nghệ; khảo sát/phân tích; thiết kế; xây dựng/kiểm thử; kết luận/hướng phát triển. Đây chỉ là điểm xuất phát cho đề tài phát triển phần mềm. Mẫu và hướng dẫn chính thức của trường có quyền ưu tiên. Loại bỏ mục không phù hợp thay vì viết nội dung chung chung để lấp mục.

## Các tài liệu điều phối

- Orchestrator: `skills/graduation-project-automation/SKILL.md`.
- Yêu cầu, duyệt: `references/requirements-and-approval.md`.
- Đặc tả Use Case: `references/use-case-specification.md`.
- UML: `references/academic-uml.md`.
- QA sơ đồ: `references/diagram-qa.md`.
- Viết học thuật: `references/academic-writing.md`.
- Định dạng báo cáo: `references/report-formatting.md`.
- Ghép và kiểm tra DOCX: `references/docx-assembly.md`.
- Truy vết và review: `references/traceability-and-review.md`.
- Mẫu project, login minh họa: `templates/project/`, `templates/login-example/`.

`drawio-skill` là dependency tách rời để tạo sơ đồ editable. Cài và kiểm tra nó theo README; không có nghĩa là UML tự động đúng.

## Định dạng báo cáo

Luôn lấy mẫu/handbook chính thức của trường làm chuẩn. Không có mẫu thì hỏi xin; nếu cần tiến hành, tạo bản nháp với giả định định dạng được ghi rõ. A4, Times New Roman 13–14, giãn dòng 1.5, lề trái 3–3.5 cm, lề phải 2 cm, lề trên/dưới 2–2.5 cm và IEEE chỉ là gợi ý tham khảo, không phải tiêu chuẩn mặc định.

Dùng Word styles cho heading và nội dung; tạo mục lục, caption, số trang và tham chiếu chéo có thể cập nhật. Render DOCX ra PDF/ảnh và kiểm tra trang thực tế, kể cả ảnh/sơ đồ ở kích thước A4. Tham khảo `references/report-formatting.md`.

## Kiểm tra và bàn giao

Các script trong skill kiểm tra một phần cấu trúc JSON và ID tham chiếu; chúng không chứng minh yêu cầu đầy đủ, traceability coverage, đúng nghiệp vụ, UML chuẩn, văn phong tốt hay định dạng Word đạt chuẩn. Mỗi báo cáo QA phải nêu rõ công cụ/lệnh đã chạy và kiểm tra nào chưa làm.

Trước khi bàn giao: cập nhật field/mục lục; kiểm tra citations; rà soát mọi claim theo evidence; xác nhận ảnh render và DOCX cùng phiên bản; ghi lỗi còn lại và người duyệt.

## Cài đặt và gọi skill

Copy thư mục `skills/graduation-project-automation` vào:

- Codex: `~/.agents/skills/graduation-project-automation/` (hoặc `.agents/skills/` trong project).
- Claude Code: `~/.claude/skills/graduation-project-automation/` (hoặc `.claude/skills/` trong project).

Mở phiên mới, gọi: “Dùng skill `graduation-project-automation` để [nhiệm vụ], chỉ dựa vào tài liệu đã duyệt tại [đường dẫn], ghi rõ giả định và chờ duyệt ở [cổng].”

Xem `outputs` của bộ đóng gói để biết chi tiết cách cài và kiểm tra dependency Draw.io.
