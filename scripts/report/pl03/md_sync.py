"""Đồng bộ docs/report.md với bản Word đã chuẩn hoá theo PL03_B (đánh số, tên phần, vị trí chú thích bảng)."""
import re
import sys

path = sys.argv[1]
L = open(path, encoding="utf8").read().split("\n")
# Bảng 0.1 cũ (danh mục viết tắt) không còn đánh số: bỏ chú thích và dòng trong danh sách trước khi đánh số lại
L = [l for l in L if not l.startswith("*Bảng 0.1:") and not l.startswith("- **Bảng 0.1:**")]
HDR = {
    "       - Khổ A4, Mirror margins (Inside 3 cm, Outside 2 cm, Top/Bottom 2,5 cm)": "       - Khổ A4, lề trái 3 cm, phải 2 cm, trên/dưới 2,5 cm; header/footer 1,6 cm; in một mặt",
    "       - Chương: CHƯƠNG I, CHƯƠNG II… (số La Mã, trang mới)": "       - Phần: MỞ ĐẦU, Chương 1…4, KẾT LUẬN, PHỤ LỤC 1…4 (trang mới)",
    "       - Mục trong chương: bắt đầu lại từ 1., 1.1., 1.1.1.": "       - Mục: 1.1., 1.1.1. (đánh số theo chương)",
    "       - Caption Ảnh và Bảng: đặt BÊN DƯỚI, in nghiêng, số chương Ả Rập": "       - Chú thích: Bảng n.k đặt TRÊN bảng, Hình n.k đặt DƯỚI hình, cỡ 13 đứng; công thức (n.k)",
}
L = [HDR.get(l, l) for l in L]
ROMAN = {"I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6}
NEWNUM = {2: 1, 3: 2, 4: 3, 5: 4}

# ---- bản đồ chú thích (từ chú thích trong thân bài: dòng *Ảnh x.y: ...* / *Bảng x.y: ...*) ----
body_start = next(i for i, l in enumerate(L) if l.startswith("# CHƯƠNG I:"))
caps = []
for i in range(body_start, len(L)):
    m = re.match(r"^\*(Ảnh|Bảng) ([0-9A-D])\.(\d+):", L[i])
    if m:
        caps.append((m.group(1), m.group(2), int(m.group(3))))
for i in range(0, body_start):
    m = re.match(r"^\*(Bảng) (0)\.(\d+):", L[i])
    if m:
        caps.append((m.group(1), m.group(2), int(m.group(3))))
n5 = sum(1 for k, c, n in caps if k == "Bảng" and c == "5")
MAP = {}
for k, c, n in caps:
    nk = "Hình" if k == "Ảnh" else "Bảng"
    if c == "0":
        new = None
    elif c == "1":
        new = f"{nk} 0.{n}"
    elif c in "2345":
        new = f"{nk} {NEWNUM[int(c)]}.{n}"
    elif c == "6":
        new = f"Bảng 4.{n5 + 1}"
    else:
        new = f"{nk} PL{'ABCD'.index(c) + 1}.{n}"
    MAP[f"{k} {c}.{n}"] = new

REF = re.compile(
    r"(?P<chap>Chương (?P<roman>VI|IV|V|III|II|I)\b(?:(?P<sep>,? )mục (?P<cm>\d+(?:\.\d+)*))?)"
    r"|(?P<muc>(?<![\w])mục (?P<m1>\d+(?:\.\d+)*)(?:–(?P<m2>\d+(?:\.\d+)*))?)"
    r"|(?P<pl>(?P<plw>Phụ lục|PHỤ LỤC) (?P<pll>[A-D])\b)"
    r"|(?P<cap>(?P<k>Ảnh|Bảng) (?P<c>[0-9A-D])\.(?P<n>\d+))"
)


def ref(ctx):
    def fn(m):
        if m.group("chap"):
            n = ROMAN[m.group("roman")]
            if n in (1, 6):
                return ("phần Mở đầu" if n == 1 else "phần Kết luận") + (f", mục {m.group('cm')}" if m.group("cm") else "")
            nn = NEWNUM[n]
            return f"Chương {nn}" + (f", mục {nn}.{m.group('cm')}" if m.group("cm") else "")
        if m.group("muc"):
            if ctx in NEWNUM:
                nn = NEWNUM[ctx]
                return f"mục {nn}.{m.group('m1')}" + (f"–{nn}.{m.group('m2')}" if m.group("m2") else "")
            return m.group(0)
        if m.group("pl"):
            return f"{m.group('plw')} {'ABCD'.index(m.group('pll')) + 1}"
        key = f"{m.group('k')} {m.group('c')}.{m.group('n')}"
        return MAP.get(key) or m.group(0)
    return fn


out = []
ctx = None
in_toc = False
for i, l in enumerate(L):
    if l.startswith("## MỤC LỤC"):
        in_toc = True
    elif l.startswith("## ") and in_toc:
        in_toc = False
    m = re.search(r"CHƯƠNG ([IVX]+):", l)
    if m and (l.startswith("# ") or in_toc):
        ctx = ROMAN[m.group(1)]
    if l.startswith("# PHỤ LỤC") or l.startswith("# TÀI LIỆU"):
        ctx = "PL" if "PHỤ LỤC" in l else None
    # bố cục báo cáo
    l = l.replace("**Chương I — ", "**Mở đầu — ").replace("**Chương VI — ", "**Kết luận — ")
    l = l.replace("Bố cục báo cáo gồm 6 chương:", "Bố cục báo cáo gồm phần Mở đầu, bốn chương nội dung và phần Kết luận:")
    # số tiêu đề mục
    if ctx in NEWNUM and (re.match(r"^#{2,4} \d+\.", l) or (in_toc and re.match(r"^\s+- \d+\.", l))):
        l = re.sub(r"^(#{2,4} |\s+- )(\d+\.)", lambda mm: f"{mm.group(1)}{NEWNUM[ctx]}.{mm.group(2)}", l)
    if ctx == "PL":
        l = re.sub(r"^(#{2,5} )([A-D])\.(\d+)\.", lambda mm: f"{mm.group(1)}PL{'ABCD'.index(mm.group(2)) + 1}.{mm.group(3)}.", l)
    # tiêu đề chương / phần
    mm = re.match(r"^(#\s|\s*- \*\*)CHƯƠNG ([IVX]+): (.*?)(\*\*)?$", l)
    if mm:
        n = ROMAN[mm.group(2)]
        name = {1: "MỞ ĐẦU", 6: "KẾT LUẬN"}.get(n) or f"Chương {NEWNUM[n]}: {mm.group(3)}"
        l = f"{mm.group(1)}{name}{mm.group(4) or ''}"
    l = REF.sub(ref(ctx), l)
    # chú thích: bỏ dấu ":" sau số
    l = re.sub(r"^(\*|- \*\*|!\[)((?:Hình|Bảng) (?:PL)?\d+\.\d+):(\*\*)?", lambda mm: f"{mm.group(1)}{mm.group(2)}{mm.group(3) or ''}", l)
    out.append(l)
L = out

# ---- tên các phần đầu, phụ lục ----
REN = {
    "## TÓM TẮT ĐỀ TÀI": "## TÓM TẮT",
    "## LỜI CAM ĐOAN": "## CAM ĐOAN",
    "## DANH MỤC HÌNH ẢNH VÀ SƠ ĐỒ": "## DANH SÁCH CÁC BẢNG, HÌNH VẼ",
    "## DANH MỤC TỪ VIẾT TẮT VÀ THUẬT NGỮ": "## DANH SÁCH CÁC KÝ HIỆU, CHỮ VIẾT TẮT",
    "- **TÓM TẮT ĐỀ TÀI**": "- **TÓM TẮT**",
    "- **LỜI CAM ĐOAN**": "- **CAM ĐOAN**",
    "- **DANH MỤC HÌNH ẢNH VÀ SƠ ĐỒ**": "- **DANH SÁCH CÁC BẢNG, HÌNH VẼ**",
    "- **DANH MỤC TỪ VIẾT TẮT VÀ THUẬT NGỮ**": "- **DANH SÁCH CÁC KÝ HIỆU, CHỮ VIẾT TẮT**",
}
L = [REN.get(l, l) for l in L]
L = [l for l in L if l not in ("- **DANH MỤC BẢNG BIỂU**",)]


def find(pred, start=0):
    return next(i for i in range(start, len(L)) if pred(L[i]))


# Phụ lục: bỏ "# PHỤ LỤC" chung, "## PHỤ LỤC n" -> "# PHỤ LỤC n"
i = find(lambda l: l.strip() == "# PHỤ LỤC")
del L[i]
L = [re.sub(r"^## (PHỤ LỤC \d)", r"# \1", l) for l in L]

# Danh sách bảng trước, hình sau
a = find(lambda l: l == "## DANH SÁCH CÁC BẢNG, HÌNH VẼ")
b = find(lambda l: l == "## DANH MỤC BẢNG BIỂU")
c = find(lambda l: l.startswith("## DANH SÁCH CÁC KÝ HIỆU"))
hinh = L[a + 1:b]
bang = L[b + 1:c]
# bỏ dòng ghi chú / ngăn cách thừa ở cuối khối hình
while hinh and hinh[-1].strip() in ("", "---", '<div style="page-break-before: always;"></div>'):
    hinh.pop()
while bang and bang[-1].strip() in ("", "---", '<div style="page-break-before: always;"></div>'):
    bang.pop()
L = L[:a + 1] + bang + [""] + [x for x in hinh if not x.startswith("*(")] + ["", "---", "", '<div style="page-break-before: always;"></div>', ""] + L[c:]

# Ký hiệu + chữ viết tắt; bỏ chú thích Bảng 0.1
c = find(lambda l: l.startswith("## DANH SÁCH CÁC KÝ HIỆU"))
t = find(lambda l: l.startswith("| Từ viết tắt"), c)
L[t] = L[t].replace("| Từ viết tắt", "| Chữ viết tắt")
SYM = [
    "**KÝ HIỆU:**", "",
    "| Ký hiệu | Diễn giải |", "| --- | --- |",
    "| S(k, e) | Điểm tổng hợp của kỹ thuật viên k đối với sự cố e trong thuật toán điều phối, công thức (1.1) |",
    "| k | Ứng viên kỹ thuật viên đang trong ca trực |",
    "| e | Sự cố cần điều phối |",
    "| w<sub>i</sub> | Trọng số của thành phần thứ i (w<sub>1</sub> = 0,35; w<sub>2</sub> = 0,25; w<sub>3</sub> = 0,20; w<sub>4</sub> = 0,20), tổng bằng 1 |",
    "| f<sub>i</sub>(k, e) | Hàm thành phần thứ i, chuẩn hoá trong đoạn [0, 1]: chuyên môn, dư địa tải (1 − Tải), độ gần theo tầng, tốc độ xử lý |",
    "| ρ | Hệ số tải (cường độ phát sinh sự cố so với năng lực xử lý của đội) trong mô phỏng RQ3 |",
    "| p50, p95, p99 | Phân vị thứ 50, 95, 99 của độ trễ đo được |",
    "", "**CHỮ VIẾT TẮT:**", "",
]
L = L[:t] + SYM + L[t:]

# Công thức: gắn số (n.k)
L = [l + "  (1.1)" if l.startswith("$$S(k, e)") else l for l in L]
L = [l + "  (3.1)" if l.startswith("$$\\text{Điểm} = 0,35") else l for l in L]

# ---- chú thích bảng lên trên bảng ----
i = 0
moved = 0
while i < len(L):
    if re.match(r"^\*Bảng (PL)?\d+\.\d+ ", L[i]):
        j = i - 1
        while j >= 0 and not L[j].strip():
            j -= 1
        if j >= 0 and L[j].startswith("|"):
            s = j
            while s - 1 >= 0 and L[s - 1].startswith("|"):
                s -= 1
            cap = L[i]
            del L[i]
            if i - 1 < len(L) and not L[i - 1].strip() and i - 1 > j:
                del L[i - 1]
            L[s:s] = [cap, ""]
            moved += 1
            i += 2
    i += 1

# ---- Bảng 6.1 (đã thành Bảng 4.x) -> cuối Chương 4 ----
lbl = MAP["Bảng 6.1"]
ci = find(lambda l: l.startswith(f"*{lbl} "))
s = ci
e = ci + 2
while e < len(L) and L[e].startswith("|"):
    e += 1
block = L[ci:e]
del L[ci:e]
kl = find(lambda l: l == "# KẾT LUẬN")
j = kl - 1
while j > 0 and (not L[j].strip() or L[j].strip() == "---" or "page-break" in L[j]):
    j -= 1
L[j + 1:j + 1] = ["", f"Mức độ đáp ứng của từng câu hỏi nghiên cứu được tổng hợp trong {lbl}.", ""] + block

# ---- MỞ ĐẦU: thêm trang nhận xét và thông tin ở TÓM TẮT ----
tt = find(lambda l: l == "## TÓM TẮT")
L[tt:tt] = ["## NHẬN XÉT CỦA NGƯỜI HƯỚNG DẪN", "", "*(Trang để dán bản nhận xét của người hướng dẫn.)*", "",
            "## NHẬN XÉT CỦA NGƯỜI PHẢN BIỆN", "", "*(Trang để dán bản nhận xét của người phản biện.)*", "", "---", ""]
tt = find(lambda l: l == "## TÓM TẮT")
L[tt + 1:tt + 1] = ["", "Tên đề tài: Xây dựng Hệ thống quản lí và tối ưu vận hành trường Đại học  ",
                    "Sinh viên thực hiện: `[Họ và tên sinh viên]`  ",
                    "Mã số SV: `[Mã số sinh viên]` · Lớp: `[Tên lớp]`"]

open(path, "w", encoding="utf8").write("\n".join(L))
print("chú thích:", len(MAP), "· chú thích bảng đưa lên trên:", moved, "· Bảng 6.1 ->", lbl)
