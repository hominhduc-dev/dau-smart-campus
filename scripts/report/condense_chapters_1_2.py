"""Shorten repeated introductory prose while preserving the report's tables."""

from __future__ import annotations

import re
from pathlib import Path

from docx import Document


ROOT = Path(__file__).resolve().parents[2]
MARKDOWN = ROOT / "docs/report.md"
SOURCE_WORD = ROOT / "docs/bao-cao-do-an-tot-nghiep-so-do-da-sua.docx"
TARGET_WORD = ROOT / "docs/bao-cao-do-an-tot-nghiep.docx"

# Markdown line prefix, Word paragraph prefix, new Markdown line.  All edits
# are limited to the introductory prose; numbered tables, citations and
# diagrams retain their original formatting and references.
EDITS = [
    (
        "1. **Thông tin đầu vào thiếu chuẩn hóa",
        "Thông tin đầu vào thiếu chuẩn hóa",
        "1. **Thông tin đầu vào thiếu chuẩn hóa và chậm xác định vị trí:** Người báo phải nhập thủ công phòng và thiết bị; nhiều người báo cùng một sự cố có thể tạo công việc trùng.",
    ),
    (
        "2. **Rủi ro mất hoặc nhân đôi dữ liệu",
        "Rủi ro mất hoặc nhân đôi dữ liệu",
        "2. **Rủi ro mất hoặc nhân đôi dữ liệu khi mạng chập chờn:** Kết nối yếu có thể làm mất phản hồi, khiến người dùng gửi lại và tạo báo cáo trùng nếu hệ thống thiếu cơ chế lưu tạm và chống trùng.",
    ),
    (
        "3. **Điều phối cảm tính",
        "Điều phối cảm tính",
        "3. **Điều phối cảm tính và thiếu giám sát SLA:** Phân công thủ công khó xét đồng thời chuyên môn, tải việc, vị trí và tốc độ xử lý; sự cố cũng dễ bị bỏ quá hạn nếu không có cơ chế theo dõi.",
    ),
    (
        "4. **Thiếu minh bạch trong quá trình xử lý",
        "Thiếu minh bạch trong quá trình xử lý",
        "4. **Thiếu minh bạch trong quá trình xử lý:** Người báo khó theo dõi tiến độ; bộ phận quản trị thiếu xác nhận hiện trường và nhật ký thay đổi trạng thái.",
    ),
    (
        "5. **Chưa có kênh phát cảnh báo khẩn",
        "Chưa có kênh phát cảnh báo khẩn",
        "5. **Chưa có kênh cảnh báo khẩn có kiểm soát:** Cần phát cảnh báo nhanh theo khu vực, có người có thẩm quyền xác nhận và thu nhận phản hồi an toàn.",
    ),
    (
        "- **Về nghiệp vụ:**",
        "Về nghiệp vụ:",
        "- **Về nghiệp vụ:** Số hóa báo sự cố bằng QR, phân loại, điều phối, xử lý, nghiệm thu và cảnh báo khẩn; hỗ trợ quản lý phòng, thiết bị và các vai trò sử dụng chính.",
    ),
    (
        "- **Về kiến trúc và độ tin cậy:**",
        "Về kiến trúc và độ tin cậy:",
        "- **Về kiến trúc và độ tin cậy:** Bảo đảm báo cáo và sự kiện không mất, không trùng khi mạng gián đoạn; hỗ trợ đồng bộ bù, truyền thông thời gian thực và giám sát SLA chịu lỗi.",
    ),
    (
        "- **Về thuật toán và tự động hóa:**",
        "Về thuật toán và tự động hóa:",
        "- **Về thuật toán và tự động hóa:** Xây dựng, đánh giá thuật toán điều phối đa tiêu chí và cơ chế phân loại tự động có luật dự phòng, cho phép quản lý kiểm duyệt.",
    ),
    (
        "- **Về kiểm chứng thực nghiệm:**",
        "Về kiểm chứng thực nghiệm:",
        "- **Về kiểm chứng thực nghiệm:** Kiểm thử các chức năng trọng yếu và thực hiện ba bộ thực nghiệm định lượng RQ1–RQ3.",
    ),
    (
        "Từ Bảng 1.3 có thể rút ra nhận xét:",
        "Từ Bảng 1.3 có thể rút ra nhận xét:",
        "Từ Bảng 1.3 có thể thấy GLPI và Jira Service Management mạnh về quy trình ticket và SLA, còn MaintainX hỗ trợ tốt QR và thao tác hiện trường. DAU Smart Campus tập trung kết hợp báo sự cố ngoại tuyến, chống trùng, điều phối theo điều kiện phòng học nhiều tầng và cảnh báo khẩn trong một ứng dụng web dùng chung. Đây là khoảng trống mà đề tài lựa chọn giải quyết.",
    ),
    (
        "- **Khảo sát tài liệu và phân tích hướng đối tượng:**",
        "Khảo sát tài liệu và phân tích hướng đối tượng:",
        "- **Khảo sát tài liệu và phân tích hướng đối tượng:** Đối chiếu giải pháp liên quan, chuẩn hóa yêu cầu và mô hình hóa nghiệp vụ bằng UML, BFD và ERD.",
    ),
    (
        "- **Thiết kế hướng độ tin cậy",
        "Thiết kế hướng độ tin cậy",
        "- **Thiết kế hướng độ tin cậy:** Tách logic nghiệp vụ quan trọng thành các hàm thuần, kết hợp cơ chế lưu và phát sự kiện có thể phục hồi để thuận tiện kiểm chứng.",
    ),
    (
        "- **Hiện thực lặp kèm tích hợp liên tục",
        "Hiện thực lặp kèm tích hợp liên tục",
        "- **Hiện thực lặp kèm tích hợp liên tục (CI):** Phát triển theo phân hệ, kiểm tra kiểu, lint, biên dịch và chạy kiểm thử tự động thường xuyên.",
    ),
    (
        "- **Thực nghiệm định lượng và mô phỏng",
        "Thực nghiệm định lượng và mô phỏng",
        "- **Thực nghiệm định lượng và mô phỏng:** Đo độ tin cậy, độ trễ realtime và hiệu quả điều phối bằng ba kịch bản RQ1–RQ3 có thể tái lập.",
    ),
    (
        "Trong hệ thống quản lý sự cố thời gian thực, một thao tác ghi",
        "Trong hệ thống quản lý sự cố thời gian thực, một thao tác ghi",
        "Trong hệ thống quản lý sự cố thời gian thực, một thao tác ghi vừa phải lưu dữ liệu bền vững, vừa cần phát thông báo. Nếu hai việc diễn ra riêng rẽ, tiến trình có thể dừng sau khi lưu nhưng trước khi phát, hoặc phát sự kiện cho giao dịch sau đó bị hủy. Đây là bài toán ghi kép (*dual-write*) mà kiến trúc cần giải quyết [[4]](#ref-004).",
    ),
    (
        "Một tiến trình nền độc lập — gọi là",
        "Một tiến trình nền độc lập — gọi là",
        "Một tiến trình nền (*Message Relay*) đọc các sự kiện đã cam kết, phát tới kênh đích rồi đánh dấu đã xử lý. Nếu tiến trình dừng trước khi đánh dấu, sự kiện có thể được phát lại; vì vậy mô hình có ngữ nghĩa chuyển phát **ít nhất một lần**, còn bên nhận phải xử lý được sự kiện lặp.",
    ),
    (
        "Trong môi trường mạng di động chập chờn, một yêu cầu",
        "Trong môi trường mạng di động chập chờn, một yêu cầu",
        "Khi phản hồi của yêu cầu tạo sự cố bị mất sau lúc máy chủ đã lưu dữ liệu, trình duyệt có thể gửi lại. Nếu không nhận diện được yêu cầu lặp, máy chủ sẽ tạo nhiều báo cáo cho cùng một thao tác.",
    ),
    (
        "Đối với thao tác cập nhật trạng thái sự cố bởi nhiều tác nhân",
        "Đối với thao tác cập nhật trạng thái sự cố bởi nhiều tác nhân",
        "Khi nhiều người cùng cập nhật một sự cố, cần phối hợp khóa hàng trong giao dịch với kiểm tra phiên bản dữ liệu. Yêu cầu dựa trên phiên bản cũ phải bị từ chối để tránh ghi đè thay đổi của người khác.",
    ),
    (
        "Các mốc thời gian nghiệp vụ như nhắc trước hạn SLA",
        "Các mốc thời gian nghiệp vụ như nhắc trước hạn SLA",
        "Các mốc SLA cần được thực thi kể cả khi tiến trình ứng dụng khởi động lại; bộ hẹn giờ chỉ lưu trong bộ nhớ không đáp ứng được yêu cầu này.",
    ),
    (
        "Giao thức HTTP truyền thống theo mô hình hỏi – đáp",
        "Giao thức HTTP truyền thống theo mô hình hỏi – đáp",
        "Cơ chế HTTP hỏi thăm định kỳ làm tăng độ trễ và số yêu cầu khi cần đẩy sự kiện tới nhiều người dùng. WebSocket duy trì kết nối hai chiều, phù hợp với thông báo và trao đổi theo sự cố.",
    ),
    (
        "Một rào cản lớn khi triển khai phần mềm cho hàng nghìn sinh viên",
        "Một rào cản lớn khi triển khai phần mềm cho hàng nghìn sinh viên",
        "Progressive Web App (PWA) cho phép truy cập ứng dụng từ trình duyệt qua mã QR và cài lên màn hình chính khi cần, giảm yêu cầu cài ứng dụng riêng cho nhiều nhóm người dùng.",
    ),
    (
        "Mô tả sự cố do sinh viên và giảng viên nhập bằng ngôn ngữ tự nhiên",
        "Mô tả sự cố do sinh viên và giảng viên nhập bằng ngôn ngữ tự nhiên",
        "Mô tả sự cố bằng tiếng Việt có thể mơ hồ: cùng nhắc tới máy chiếu nhưng dấu hiệu khói, mùi khét đòi hỏi ưu tiên khác với hình ảnh bị mờ. Mô hình ngôn ngữ lớn (LLM) hỗ trợ nhận diện ngữ cảnh, còn kết quả vẫn cần kiểm tra cấu trúc và cho phép con người duyệt.",
    ),
    (
        "Tuy nhiên, gọi dịch vụ LLM bên ngoài luôn tiềm ẩn",
        "Tuy nhiên, gọi dịch vụ LLM bên ngoài luôn tiềm ẩn",
        "Dịch vụ LLM có thể chậm, lỗi hoặc trả sai cấu trúc. Vì vậy, phân loại cần chạy bất đồng bộ và có luật dự phòng để luồng tiếp nhận sự cố không phụ thuộc vào dịch vụ bên ngoài:",
    ),
    (
        "Để bảo đảm chất lượng và khả năng tái lập các thực nghiệm",
        "Để bảo đảm chất lượng và khả năng tái lập các thực nghiệm",
        "Dự án dùng Vitest cho kiểm thử đơn vị và tích hợp, Playwright cho E2E trình duyệt và GitHub Actions cho kiểm tra tự động. Vai trò, phiên bản và lý do chọn từng công cụ được tổng hợp trong Bảng 2.2.",
    ),
]


def plain(markdown: str) -> str:
    text = re.sub(r"^\d+\.\s+|^-\s+", "", markdown)
    text = text.replace("**", "").replace("*", "").replace("`", "")
    text = re.sub(r"\[\[(\d+)\]\]\(#ref-\d+\)", r"[\1]", text)
    return text


def main() -> None:
    lines = MARKDOWN.read_text(encoding="utf-8").splitlines(keepends=True)
    doc = Document(SOURCE_WORD)
    changed = 0
    for md_prefix, word_prefix, new_md in EDITS:
        hits = [i for i, line in enumerate(lines) if line.startswith(md_prefix)]
        if len(hits) != 1:
            raise RuntimeError(f"Markdown prefix not unique: {md_prefix}: {hits}")
        old_line = lines[hits[0]]
        lines[hits[0]] = new_md + ("\n" if old_line.endswith("\n") else "")
        paragraphs = [p for p in doc.paragraphs if p.text.lstrip("1234567890.•\t ").startswith(word_prefix)]
        if len(paragraphs) != 1:
            raise RuntimeError(f"Word prefix not unique: {word_prefix}: {len(paragraphs)}")
        para = paragraphs[0]
        new_text = plain(new_md)
        if para.style.name == "List Text" and len(para.runs) >= 4:
            # Retain the number/bullet, tab, and bold lead-in label.
            match = re.search(r"\*\*(.*?)\*\*", new_md)
            if match is None:
                raise RuntimeError(f"Missing list label: {new_md}")
            label = match.group(1)
            para.runs[2].text = label
            para.runs[3].text = " " + new_text[len(label):].lstrip()
            for run in para.runs[4:]:
                run.text = ""
        else:
            # Keep existing Word citation links after the rewritten prose.
            if para._p.xpath(".//w:hyperlink"):
                new_text = re.sub(r"\s*\[\d+\](?=\.?$)", "", new_text)
            para.runs[0].text = new_text
            for run in para.runs[1:]:
                run.text = ""
        changed += 1

    MARKDOWN.write_text("".join(lines), encoding="utf-8")
    doc.save(TARGET_WORD)
    print(f"Shortened {changed} paragraphs; Word: {TARGET_WORD}")


if __name__ == "__main__":
    main()
