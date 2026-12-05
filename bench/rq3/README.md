# bench/rq3 – Thí nghiệm RQ3: điều phối chấm điểm

**Câu hỏi (RQ3, NFR-08):** điều phối chấm điểm có trọng số (`apps/api/src/domain/dispatch.ts`) có rút ngắn thời gian xử lý và cân bằng tải tốt hơn cách phân công đơn giản không?

**Cách làm:** mô phỏng sự kiện rời rạc, gọi **đúng hàm `scoreCandidates` của API**, không đổi trọng số. Kết quả: [`results/summary.md`](results/summary.md), dữ liệu thô: [`results/runs.csv`](results/runs.csv).

```bash
pnpm bench:rq3   # chạy 1 440 lượt (~2 s), ghi lại results/
pnpm test:rq3    # 12 test của mô hình
pnpm --filter api exec tsc -p ../../bench/rq3/tsconfig.json   # kiểm kiểu
```

Mô phỏng tất định: cùng mã nguồn cho ra cùng `results/` từng byte.

## Thiết kế

| | |
| --- | --- |
| Chiến lược | **Chấm điểm** (hệ thống) · **Round-robin** (xoay vòng cả đội) · **Người rảnh nhất** (ít việc đang mở nhất) · **Round-robin theo tổ** (xoay vòng trong tổ phụ trách danh mục, skill ≥ 0,8; không có tổ thì xoay cả đội) |
| Đội KTV | `seed`: 5 KTV đang trong ca của dữ liệu demo, không ai có kỹ năng SAFETY · `mở rộng`: 10 KTV, đủ 7 danh mục (`staff.ts`) |
| Mức tải | ρ = 0,5 / 0,7 / 0,85: λ = ρ × số KTV / 50,3 phút (thời gian phục vụ danh nghĩa khi giao đúng chuyên môn) |
| Lặp | 30 seed (101–130) cho mỗi ô; seed 1 chỉ dùng chạy thử kiểm tra mô hình, không có trong kết quả |
| Thời gian | 5 ngày × 14 giờ = 4 200 phút làm việc mỗi lượt |
| So sánh | Theo cặp với *common random numbers*: 4 chiến lược chạy trên cùng luồng sự cố, và thời gian sửa của cặp (sự cố, KTV) sinh từ seed của cặp đó, nên chênh lệch chỉ do cách phân công. Khoảng tin cậy 95 % theo phân phối t trên hiệu từng seed |

**Phân công lúc sự cố đến** (như quản lý bấm trên màn Điều phối). Chấm điểm nhận `openTasks` = số việc đang mở của KTV và `floor` = tầng của việc cuối trong hàng đợi.

**Mỗi KTV một hàng đợi**, xếp theo mức ưu tiên rồi thời điểm đến. Sự cố khẩn được làm ngay: KTV tạm dừng việc thường đang làm, xử lý khẩn, rồi quay lại làm **phần còn lại** của việc cũ (đi lại tính thêm).

**Chỉ số:**
- thời gian hoàn thành (từ lúc báo đến lúc xong) trung bình và p90;
- thời gian chờ;
- % đạt SLA, % sự cố khẩn đạt SLA 30 phút;
- % giao đúng chuyên môn;
- **CV tải** = độ lệch chuẩn / trung bình của tổng phút làm việc mỗi KTV (0 = đều tuyệt đối);
- hàng đợi lớn nhất.

## Giả định (chốt trước khi chạy – `params.ts`, D21)

Chưa có số liệu thật của Phòng Quản trị, nên mọi con số là giả định có lý do. Khi có dữ liệu `incidents` thật, thay các con số trong `params.ts` rồi chạy lại.

| Tham số | Giá trị | Lý do |
| --- | --- | --- |
| Tỷ lệ danh mục | AV 25 %, điện 18 %, điện lạnh 15 %, CNTT 15 %, nước 12 %, cơ sở vật chất 12 %, an toàn 3 % | Phòng học dùng máy chiếu/âm thanh nhiều nhất |
| Mức ưu tiên | khẩn 5 %, cao 25 %, trung bình 45 %, thấp 25 % | SAFETY luôn khẩn |
| Thời gian sửa chuẩn | AV 35′, điện 50′, điện lạnh 60′, CNTT 40′, nước 45′, CSVC 30′, an toàn 20′ | Khi đúng chuyên môn, tốc độ chuẩn 0,75 |
| Tay nghề (mô hình **chính**) | × 1 / (0,25 + 0,75·skill): skill 1 → ×1; 0,5 → ×1,6; 0,1 → ×3,08 | Người không đúng nghề mất nhiều thời gian tìm hiểu |
| Tay nghề (mô hình **độ nhạy**) | × 1 / (0,6 + 0,4·skill): 0,5 → ×1,25; 0,1 → ×1,56 | Kiểm tra kết luận có phụ thuộc giả định trên không |
| Tốc độ | × (1,6 − 0,8·speed): 0,9 → ×0,88; 0,6 → ×1,12 | Cột `staff.speed` |
| Nhiễu | log-normal, trung bình 1, σ = 0,35 | Thời gian sửa lệch phải |
| Sự cố khẩn | × 0,4 thời gian sửa, làm ngay | Khống chế/cách ly trước (ngắt điện, khoá van), sửa hẳn sau |
| Đi lại | 3′ + 2′ mỗi tầng chênh lệch | Cầu thang/thang máy |
| Tầng phát sinh | Tỷ lệ theo số phòng mỗi tầng trong 135 phòng cố định (D20) | |

## Kết quả chính (mô hình chính, 30 seed)

Thời gian hoàn thành trung bình (phút):

| Đội · tải | Chấm điểm | Round-robin | Người rảnh nhất | RR theo tổ |
| --- | ---: | ---: | ---: | ---: |
| seed · 0,5 | **78** | 281 | 248 | 90 |
| seed · 0,7 | **106** | 901 | 870 | 148 |
| seed · 0,85 | **163** | 1 497 | 1 519 | 272 |
| mở rộng · 0,5 | **74** | 412 | 323 | 103 |
| mở rộng · 0,7 | **103** | 1 177 | 1 123 | 234 |
| mở rộng · 0,85 | **170** | 1 822 | 1 780 | 411 |

Chấm điểm nhanh hơn ở **cả 6 cấu hình**, CI 95 % không chứa 0.
- So với round-robin và người rảnh nhất: giảm 65–91 %.
- So với round-robin theo tổ: giảm 12–58 %.
- Thắng ≥ 29/30 seed ở mọi ô.
- Đạt SLA 96–99 %, so với 46–90 % ở hai chiến lược không xét chuyên môn.

**Kiểm tra độ nhạy** (tay nghề ảnh hưởng ít): chấm điểm vẫn tốt hơn round-robin và round-robin theo tổ ở cả 6 ô. Mức chênh nhỏ hơn: 4–61 % với round-robin, 11–65 % với theo tổ.

## Điều cần nói rõ khi bảo vệ

1. **Không phải lúc nào cũng thắng.** Ở mô hình độ nhạy, đội 10 KTV tải thấp, "người rảnh nhất" nhanh hơn chấm điểm 2 phút (3,2 ± 2,2 %), chỉ thua 10/30 seed.
   - Lý do: khi đội rảnh và tay nghề ít ảnh hưởng, giao ngay cho người rảnh có lợi hơn chờ đúng người.
   - Dù vậy, chấm điểm vẫn đạt SLA cao hơn (+1,6 điểm %) và sự cố khẩn đạt SLA nhiều hơn (+20 điểm %).
2. **Cân bằng tải: NFR-08 chỉ đạt một nửa.** Đo bằng phút làm việc thực, CV tải của chấm điểm (0,05–0,46) thường **cao hơn** round-robin (0,06–0,13) và luôn cao hơn người rảnh nhất (0,02–0,09), nhưng thấp hơn round-robin theo tổ (0,20–0,51).
   - Lý do: chấm điểm dồn việc về người đúng nghề. Danh mục hiếm (an toàn 3 %) khiến KTV PCCC ít việc hơn hẳn.
   - Hai chiến lược "đều" kia đều tải đều nhưng chậm gấp nhiều lần.
   - Thành phần `0,25·(1 − Tải)` giữ hàng đợi ngắn, không san đều tổng giờ làm. Ở mô hình chính, hàng đợi lớn nhất của chấm điểm thấp nhất ở cả 6 ô.
   - Đề xuất cho báo cáo: diễn đạt lại NFR-08 thành "giảm thời gian xử lý và giữ hàng đợi mỗi KTV ngắn", hoặc giữ nguyên và ghi là đạt một phần. Chủ dự án quyết định.
3. **Sự cố khẩn với đội seed chỉ đạt SLA ~60 %**, ở mọi chiến lược. Lý do: đội seed không ai có kỹ năng SAFETY. Đội mở rộng có KTV PCCC thì lên 81–85 %.
   - Đây là kết luận về **nhân sự**, không phải thuật toán: cần người trực PCCC trong ca.
   - Ở đội mở rộng tải 0,85, round-robin theo tổ có SLA khẩn cao hơn 3,1 ± 2,1 điểm %. Lý do: đội PCCC chỉ nhận việc an toàn, còn chấm điểm đôi khi giao việc điện cho KTV PCCC (skill điện 0,4).
4. **Độ lớn chênh lệch phụ thuộc giả định tay nghề.** Mô hình chính phạt người trái nghề ×3, nên với round-robin, tải thực vượt 1 và hàng đợi phình ra. Vì vậy con số "giảm 90 %" chỉ đúng trong giả định đó; kết luận chắc chắn là **chiều** của chênh lệch, đúng ở cả hai mô hình.
5. **Giới hạn mô hình:**
   - không có ca/giờ nghỉ, KTV không vắng mặt;
   - quản lý luôn chọn người điểm cao nhất (thực tế có thể chọn khác);
   - không phân công lại khi hàng đợi dài;
   - không mô phỏng ON_HOLD hay chờ vật tư.

## Tệp

| Tệp | Nội dung |
| --- | --- |
| `params.ts` | Tham số đã chốt |
| `staff.ts` | Hai đội KTV |
| `rng.ts` | Số ngẫu nhiên tất định (mulberry32, băm seed, Box–Muller) |
| `stats.ts` | Trung bình, phân vị, CI 95 % (t) |
| `sim.ts` | Luồng sự cố, 4 chiến lược, vòng lặp sự kiện |
| `run.ts` | Chạy toàn bộ thí nghiệm, ghi `results/` |
| `sim.test.ts` | Test: tất định, luồng Poisson, thời gian sửa, chiến lược, tạm dừng khi khẩn |
