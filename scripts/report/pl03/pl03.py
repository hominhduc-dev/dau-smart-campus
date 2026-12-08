"""Chuẩn hoá phần ruột báo cáo theo mẫu PL03_B.

Cách dùng: python3 -I pl03.py <vào.docx> <ra.docx>
"""
import copy
import re
import sys
import zipfile

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from dx import W, R, ns, q, style, tnodes, text, sub_para, etree  # noqa: E402

SRC, OUT = sys.argv[1:3]
zin = zipfile.ZipFile(SRC)
parts = {n: zin.read(n) for n in zin.namelist()}
root = etree.fromstring(parts["word/document.xml"])
body = root.find("w:body", ns)
log = []

TITLE = "Xây dựng Hệ thống quản lí và tối ưu vận hành trường Đại học"
SV, MSSV, LOP = "Nguyễn Văn Ẩn", "2251220266", "22CT3"
TEXT_W = 9071  # bề rộng vùng chữ dọc (twip): 11906 - 1701 - 1134
ROMAN = {"I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6}


def P(txt="", st=None, jc=None, bold=False, sz=None, pbb=None, ind0=False, after=None):
    p = etree.Element(q("p"))
    ppr = etree.SubElement(p, q("pPr"))
    if st:
        etree.SubElement(ppr, q("pStyle")).set(q("val"), st)
    if pbb is not None:
        e = etree.SubElement(ppr, q("pageBreakBefore"))
        if not pbb:
            e.set(q("val"), "0")
    if after is not None:
        etree.SubElement(ppr, q("spacing")).set(q("after"), str(after))
    if ind0:
        etree.SubElement(ppr, q("ind")).set(q("firstLine"), "0")
    if jc:
        etree.SubElement(ppr, q("jc")).set(q("val"), jc)
    if txt:
        add_run(p, txt, bold=bold, sz=sz)
    return p


def add_run(p, txt, bold=False, sz=None, italic=False, sub=False):
    r = etree.SubElement(p, q("r"))
    rpr = etree.SubElement(r, q("rPr"))
    if bold:
        etree.SubElement(rpr, q("b"))
    if italic:
        etree.SubElement(rpr, q("i"))
    if sz:
        etree.SubElement(rpr, q("sz")).set(q("val"), str(sz))
        etree.SubElement(rpr, q("szCs")).set(q("val"), str(sz))
    if sub:
        etree.SubElement(rpr, q("vertAlign")).set(q("val"), "subscript")
    t = etree.SubElement(r, q("t"))
    t.text = txt
    t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
    return r


def set_pbb(p, on):
    ppr = p.find("w:pPr", ns)
    old = ppr.find("w:pageBreakBefore", ns)
    if old is not None:
        ppr.remove(old)
    e = etree.Element(q("pageBreakBefore"))
    if not on:
        e.set(q("val"), "0")
    st = ppr.find("w:pStyle", ns)
    ppr.insert(1 if st is not None else 0, e)


def is_p(e, st=None):
    return e.tag == q("p") and (st is None or style(e) == st)


def h1(prefix):
    for e in body:
        if is_p(e, "Heading1") and text(e).startswith(prefix):
            return e
    raise KeyError(prefix)


def fld_balanced(elems):
    b = sum(1 for e in elems for f in e.iter(q("fldChar")) if f.get(q("fldCharType")) == "begin")
    en = sum(1 for e in elems for f in e.iter(q("fldChar")) if f.get(q("fldCharType")) == "end")
    return b == en


# =====================================================================
# 0. Ghi nhận chương cũ của từng phần tử thân bài (trước khi di chuyển)
# =====================================================================
def chapter_of_h1(t):
    m = re.match(r"CHƯƠNG ([IVX]+):", t)
    if m:
        return ROMAN[m.group(1)]
    if t.startswith("PHỤ LỤC"):
        return "PL"
    return None  # phần đầu, TLTK


old_chap = {}
cur = None
for e in body:
    if is_p(e, "Heading1"):
        cur = chapter_of_h1(text(e))
    old_chap[e] = cur
NEWNUM = {2: 1, 3: 2, 4: 3, 5: 4}  # chương cũ -> chương mới

# =====================================================================
# 1. Bản đồ đánh số lại chú thích Hình / Bảng
# =====================================================================
caps = []  # (element, kind, oldchap, k)
for e in body.iter(q("p")):
    if style(e) in ("CaptionAnh", "CaptionBang"):
        m = re.match(r"(Ảnh|Bảng) ([0-9A-D])\.(\d+)", text(e))
        assert m, text(e)
        caps.append((e, m.group(1), m.group(2), int(m.group(3))))
n_ch5_tables = sum(1 for c in caps if c[1] == "Bảng" and c[2] == "5")
MAP = {}
for e, kind, ch, k in caps:
    old = f"{kind} {ch}.{k}"
    nk = "Hình" if kind == "Ảnh" else "Bảng"
    if ch == "0":
        new = None  # bảng chữ viết tắt: bỏ chú thích
    elif ch == "1":
        new = f"{nk} 0.{k}"  # MỞ ĐẦU
    elif ch in "2345":
        new = f"{nk} {NEWNUM[int(ch)]}.{k}"
    elif ch == "6":
        assert kind == "Bảng" and k == 1
        new = f"Bảng 4.{n_ch5_tables + 1}"  # chuyển về cuối Chương 4
    else:
        new = f"{nk} PL{'ABCD'.index(ch) + 1}.{k}"
    MAP[old] = new
log.append(f"chú thích: {sum(1 for c in caps if c[1]=='Ảnh')} hình, {sum(1 for c in caps if c[1]=='Bảng')} bảng; Bảng 6.1 -> {MAP['Bảng 6.1']}")
assert len(MAP) == len(caps), "nhãn chú thích bị trùng"


def map_label(m):
    key = f"{m.group(1)} {m.group(2)}.{m.group(3)}"
    if key not in MAP:
        return m.group(0)
    return MAP[key] or key


# =====================================================================
# 2. Cấu trúc: MỞ ĐẦU, Chương 1–4, KẾT LUẬN, Phụ lục 1–4
# =====================================================================
# 2a. Bảng 6.1 (bảng + chú thích) -> cuối mục Tổng kết của Chương 4 (Chương V cũ)
cap61 = next(c[0] for c in caps if c[1] == "Bảng" and c[2] == "6")
tbl61 = cap61.getprevious()
assert tbl61.tag == q("tbl")
kl = h1("CHƯƠNG VI")
# đoạn cuối có chữ của Chương V cũ (trước đoạn mang sectPr)
ch5_last = kl.getprevious()
while not text(ch5_last).strip():
    ch5_last = ch5_last.getprevious()
assert text(ch5_last).startswith("Chương V đã hiện thực"), text(ch5_last)[:40]
intro = P(f"Mức độ đáp ứng của từng câu hỏi nghiên cứu được tổng hợp trong {MAP['Bảng 6.1']}.")
ch5_last.addnext(intro)
intro.addnext(tbl61)
tbl61.addnext(cap61)  # chú thích sẽ được đưa lên trên ở bước 3
old_chap[intro] = 5
for x in (tbl61, cap61):
    old_chap[x] = 5

# 2b. Tiêu đề chương
for e in list(body):
    if not is_p(e, "Heading1"):
        continue
    t = text(e)
    m = re.match(r"CHƯƠNG ([IVX]+): (.*)", t)
    if m:
        n = ROMAN[m.group(1)]
        new = {1: "MỞ ĐẦU", 6: "KẾT LUẬN"}.get(n) or f"Chương {NEWNUM[n]}: {m.group(2)}"
        sub_para(e, r"^.*$", lambda _m, new=new: new)

# 2c. Phụ lục: bỏ tiêu đề chung "PHỤ LỤC", mỗi phụ lục thành Heading1 "PHỤ LỤC n: ..."
pl = h1("PHỤ LỤC")
assert text(pl).strip() == "PHỤ LỤC"
nxt = pl.getnext()
body.remove(pl)
for e in list(body):
    if is_p(e, "Heading2") and text(e).startswith("PHỤ LỤC "):
        e.find("w:pPr/w:pStyle", ns).set(q("val"), "Heading1")
        old_chap[e] = "PL"
first_pl = nxt
assert text(first_pl).startswith("PHỤ LỤC A")

# =====================================================================
# 3. Chú thích bảng lên trên bảng; định dạng chú thích
# =====================================================================
moved = 0
for e, kind, ch, k in caps:
    if kind != "Bảng" or MAP[f"{kind} {ch}.{k}"] is None:
        continue
    prev = e.getprevious()
    if prev is not None and prev.tag == q("tbl"):
        prev.addprevious(e)
        moved += 1
    ppr = e.find("w:pPr", ns)
    if ppr.find("w:keepNext", ns) is None:
        kn = etree.Element(q("keepNext"))
        ppr.insert(1, kn)
log.append(f"chú thích bảng đưa lên trên: {moved}")
# bỏ chú thích "Bảng 0.1" của bảng chữ viết tắt
for e, kind, ch, k in caps:
    if ch == "0":
        e.getparent().remove(e)
for e in list(body.iter(q("p"))):
    if style(e) == "TOC4" and text(e).startswith("Bảng 0.1") and fld_balanced([e]):
        e.getparent().remove(e)
for e, *_ in caps:
    for r in e.iter(q("rPr")):
        for tag in ("i", "iCs"):
            for x in r.findall("w:" + tag, ns):
                r.remove(x)

# =====================================================================
# 4. Đánh số lại tiêu đề mục, chú thích và mọi tham chiếu trong bài
# =====================================================================
REF = re.compile(
    r"(?P<chap>Chương (?P<roman>VI|IV|V|III|II|I)\b(?:(?P<sep>,? )mục (?P<cm>\d+(?:\.\d+)*))?)"
    r"|(?P<muc>(?<![\w])mục (?P<m1>\d+(?:\.\d+)*)(?:–(?P<m2>\d+(?:\.\d+)*))?)"
    r"|(?P<pl>(?P<plw>Phụ lục|PHỤ LỤC) (?P<pll>[A-D])\b)"
    r"|(?P<cap>(?P<k>Ảnh|Bảng) (?P<c>[0-9A-D])\.(?P<n>\d+))"
)


def make_ref(ctx):
    def fn(m):
        if m.group("chap"):
            n = ROMAN[m.group("roman")]
            if n in (1, 6):
                base = "phần Mở đầu" if n == 1 else "phần Kết luận"
                return base + (f", mục {m.group('cm')}" if m.group("cm") else "")
            nn = NEWNUM[n]
            return f"Chương {nn}" + (f", mục {nn}.{m.group('cm')}" if m.group("cm") else "")
        if m.group("muc"):
            if ctx in NEWNUM:
                nn = NEWNUM[ctx]
                s = f"mục {nn}.{m.group('m1')}"
                if m.group("m2"):
                    s += f"–{nn}.{m.group('m2')}"
                return s
            return m.group(0)
        if m.group("pl"):
            return f"{m.group('plw')} {'ABCD'.index(m.group('pll')) + 1}"
        if m.group("cap"):
            key = f"{m.group('k')} {m.group('c')}.{m.group('n')}"
            if key in MAP and MAP[key]:
                return MAP[key]
            return m.group(0)
        return m.group(0)
    return fn


HEAD = {"Heading2": 1, "Heading3": 2, "Heading4": 3, "TOC2": 1, "TOC3": 2}
cnt = {"head": 0, "ref": 0}
toc_ctx = None
for e in body.iter(q("p")):
    st = style(e)
    t = text(e)
    # ngữ cảnh chương: tiêu đề thật dùng old_chap; mục lục dùng mục TOC1 gần nhất
    if st == "TOC1":
        m = re.match(r"CHƯƠNG ([IVX]+):", t)
        toc_ctx = ROMAN[m.group(1)] if m else None
    top = e
    while top.getparent() is not body:
        top = top.getparent()
    ctx = toc_ctx if (st or "").startswith("TOC") else old_chap.get(top)
    # bố cục báo cáo trong MỞ ĐẦU
    if re.match(r"•?\s*Chương (I|VI) — ", t):
        sub_para(e, r"Chương I — ", "Mở đầu — ")
        sub_para(e, r"Chương VI — ", "Kết luận — ")
    if t.startswith("Bố cục báo cáo gồm 6 chương"):
        sub_para(e, r"Bố cục báo cáo gồm 6 chương:",
                 "Bố cục báo cáo gồm phần Mở đầu, bốn chương nội dung và phần Kết luận:")
    # tiêu đề con trong phụ lục: "D.7." -> "PL4.7."
    if ctx == "PL":
        sub_para(e, r"^([A-D])\.(\d+)\.", lambda m: f"PL{'ABCD'.index(m.group(1)) + 1}.{m.group(2)}.")
    # số tiêu đề mục trong Chương 1–4
    if st in HEAD and ctx in NEWNUM and re.match(r"\d+\.", t):
        cnt["head"] += sub_para(e, r"^(\d+\.)", lambda m, n=NEWNUM[ctx]: f"{n}.{m.group(1)}")
    if st and st.startswith("TOC1"):
        m = re.match(r"CHƯƠNG ([IVX]+): ", t)
        if m:
            n = ROMAN[m.group(1)]
            sub_para(e, r"^CHƯƠNG [IVX]+: [^\t]*?(?=\t|\d+$|$)",
                     lambda _m, n=n, rest=t[m.end():]: {1: "MỞ ĐẦU", 6: "KẾT LUẬN"}.get(n)
                     or f"Chương {NEWNUM[n]}: " + _m.group(0)[m.end():])
    cnt["ref"] += sub_para(e, REF, make_ref(ctx))
    # chú thích: bỏ dấu ":" sau số (mẫu: "Bảng 1.2 Tên bảng")
    if st in ("CaptionAnh", "CaptionBang", "TOC4"):
        sub_para(e, r"^((?:Hình|Bảng) (?:PL)?\d+\.\d+):\s*", r"\1 ")
log.append(f"tiêu đề mục đánh lại: {cnt['head']}, tham chiếu thay: {cnt['ref']}")

# =====================================================================
# 5. Đánh số công thức (n.k) ở lề phải
# =====================================================================
eq_count = {}
for e in list(body):
    if not is_p(e, "Math"):
        continue
    ch = old_chap[e]
    nn = NEWNUM.get(ch, 0)
    eq_count[nn] = eq_count.get(nn, 0) + 1
    label = f"({nn}.{eq_count[nn]})"
    ppr = e.find("w:pPr", ns)
    for x in ppr.findall("w:jc", ns):
        ppr.remove(x)
    tabs = etree.Element(q("tabs"))
    for val, pos in (("center", TEXT_W // 2), ("right", TEXT_W)):
        tb = etree.SubElement(tabs, q("tab"))
        tb.set(q("val"), val)
        tb.set(q("pos"), str(pos))
    ppr.insert(1, tabs)
    etree.SubElement(ppr, q("jc")).set(q("val"), "left")
    r0 = etree.Element(q("r"))
    etree.SubElement(r0, q("tab"))
    first_r = e.find("w:r", ns)
    first_r.addprevious(r0)
    r1 = etree.SubElement(e, q("r"))
    etree.SubElement(r1, q("tab"))
    t1 = etree.SubElement(r1, q("t"))
    t1.text = label
    # câu dẫn ngay trước công thức
    prev = e.getprevious()
    sub_para(prev, r"công thức:\s*$", f"công thức {label}:")
    log.append(f"công thức {label}: {text(e)[:40]}")

# =====================================================================
# 6. Phần đầu: nhận xét, TÓM TẮT, CAM ĐOAN, danh sách bảng/hình, ký hiệu
# =====================================================================
tt = h1("TÓM TẮT ĐỀ TÀI")
sub_para(tt, r"TÓM TẮT ĐỀ TÀI", "TÓM TẮT")
cover_end = tt.getprevious()
assert cover_end.find("w:pPr/w:sectPr", ns) is not None
nx1 = P("NHẬN XÉT CỦA NGƯỜI HƯỚNG DẪN", jc="center", bold=True, sz=28, ind0=True, pbb=False)
nx2 = P("NHẬN XÉT CỦA NGƯỜI PHẢN BIỆN", jc="center", bold=True, sz=28, ind0=True, pbb=True)
cover_end.addnext(nx1)
nx1.addnext(nx2)
set_pbb(tt, True)
info = [
    P(f"Tên đề tài: {TITLE}", ind0=True, after=0),
    P(f"Sinh viên thực hiện: {SV}", ind0=True, after=0),
    P(f"Mã số SV: {MSSV}\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0Lớp: {LOP}", ind0=True, after=0),
    P("", ind0=True, after=0),
]
anchor = tt
for x in info:
    anchor.addnext(x)
    anchor = x
# đoạn cuối của TÓM TẮT mang sectPr mới (trang nhận xét + tóm tắt: không header, không số trang)
lnd = h1("LỜI NÓI ĐẦU")
tt_last = lnd.getprevious()
front_sect = None
for e in body:
    if e.find("w:pPr/w:sectPr", ns) is not None and e is not cover_end:
        front_sect = e.find("w:pPr/w:sectPr", ns)
        break
new_sect = copy.deepcopy(front_sect)
for x in new_sect.findall("w:headerReference", ns) + new_sect.findall("w:footerReference", ns) + new_sect.findall("w:pgNumType", ns):
    new_sect.remove(x)
if tt_last.find("w:pPr", ns) is None:
    tt_last.insert(0, etree.Element(q("pPr")))
tt_last.find("w:pPr", ns).append(new_sect)
assert tt_last.find("w:pPr/w:sectPr", ns) is not None, "không gắn được sectPr cho TÓM TẮT"
set_pbb(lnd, False)

camdoan = h1("LỜI CAM ĐOAN")
sub_para(camdoan, r"^LỜI CAM ĐOAN", "CAM ĐOAN")

# danh sách bảng, hình: một tiêu đề, bảng trước, hình sau
dh = h1("DANH MỤC HÌNH ẢNH VÀ SƠ ĐỒ")
db = h1("DANH MỤC BẢNG BIỂU")
dk = h1("DANH MỤC TỪ VIẾT TẮT VÀ THUẬT NGỮ")


def between(a, b):
    out, x = [], a.getnext()
    while x is not b:
        out.append(x)
        x = x.getnext()
    return out


hinh = between(dh, db)
bang = between(db, dk)
assert fld_balanced(hinh) and fld_balanced(bang)
sub_para(dh, r"^.*$", "DANH SÁCH CÁC BẢNG, HÌNH VẼ")
body.remove(db)
anchor = dh
for x in bang + hinh:
    anchor.addnext(x)
    anchor = x

# ký hiệu + chữ viết tắt
sub_para(dk, r"^.*$", "DANH SÁCH CÁC KÝ HIỆU, CHỮ VIẾT TẮT")
abbr = dk.getnext()
assert abbr.tag == q("tbl")
sym = copy.deepcopy(abbr)
rows = sym.findall("w:tr", ns)
for r in rows[2:]:
    sym.remove(r)
hdr, tmpl = rows[0], rows[1]
sym.remove(tmpl)


def fill_cell(tc, segs):
    ps = tc.findall("w:p", ns)
    for p in ps[1:]:
        tc.remove(p)
    p = ps[0]
    for r in p.findall("w:r", ns):
        p.remove(r)
    rpr_src = tmpl.find(".//w:r/w:rPr", ns)
    for txt, subs in segs:
        r = add_run(p, txt, sub=subs)
        if rpr_src is not None:
            base = copy.deepcopy(rpr_src)
            for tag in ("b", "bCs"):
                for x in base.findall("w:" + tag, ns):
                    base.remove(x)
            if subs:
                etree.SubElement(base, q("vertAlign")).set(q("val"), "subscript")
            r.replace(r.find("w:rPr", ns), base)


def segs(s):
    """'w_i' -> chữ i hạ chỉ số."""
    out = []
    for part in re.split(r"(_\w)", s):
        if part.startswith("_") and len(part) == 2:
            out.append((part[1], True))
        elif part:
            out.append((part, False))
    return out


hc = hdr.findall("w:tc", ns)
sub_para(hc[0].find(".//w:p", ns), r"^.*$", "Ký hiệu")
SYMS = [
    ("S(k, e)", "Điểm tổng hợp của kỹ thuật viên k đối với sự cố e trong thuật toán điều phối, công thức (1.1)"),
    ("k", "Ứng viên kỹ thuật viên đang trong ca trực"),
    ("e", "Sự cố cần điều phối"),
    ("w_i", "Trọng số của thành phần thứ i (w_1 = 0,35; w_2 = 0,25; w_3 = 0,20; w_4 = 0,20), tổng bằng 1"),
    ("f_i(k, e)", "Hàm thành phần thứ i, chuẩn hoá trong đoạn [0, 1]: chuyên môn, dư địa tải (1 − Tải), độ gần theo tầng, tốc độ xử lý"),
    ("ρ", "Hệ số tải (cường độ phát sinh sự cố so với năng lực xử lý của đội) trong mô phỏng RQ3"),
    ("p50, p95, p99", "Phân vị thứ 50, 95, 99 của độ trễ đo được"),
]
for a, b in SYMS:
    tr = copy.deepcopy(tmpl)
    tcs = tr.findall("w:tc", ns)
    fill_cell(tcs[0], segs(a))
    fill_cell(tcs[1], segs(b))
    sym.append(tr)
lbl1 = P("KÝ HIỆU:", bold=True, ind0=True)
lbl2 = P("CHỮ VIẾT TẮT:", bold=True, ind0=True)
lblsp = P("", ind0=True)
dk.addnext(lbl1)
lbl1.addnext(sym)
sym.addnext(lblsp)
lblsp.addnext(lbl2)
ah = abbr.find("w:tr", ns).findall("w:tc", ns)[0].find(".//w:p", ns)
sub_para(ah, r"Từ viết tắt", "Chữ viết tắt")

# mục lục: đổi tên mục phần đầu cho khớp
for e in body.iter(q("p")):
    if (style(e) or "").startswith("TOC1"):
        sub_para(e, r"^TÓM TẮT ĐỀ TÀI", "TÓM TẮT")
        sub_para(e, r"^LỜI CAM ĐOAN", "CAM ĐOAN")
        sub_para(e, r"^DANH MỤC HÌNH ẢNH VÀ SƠ ĐỒ", "DANH SÁCH CÁC BẢNG, HÌNH VẼ")
        sub_para(e, r"^DANH MỤC TỪ VIẾT TẮT VÀ THUẬT NGỮ", "DANH SÁCH CÁC KÝ HIỆU, CHỮ VIẾT TẮT")
for e in list(body.iter(q("p"))):
    if (style(e) or "").startswith("TOC1") and text(e).startswith("DANH MỤC BẢNG BIỂU") and fld_balanced([e]):
        e.getparent().remove(e)

# =====================================================================
# 7. Section: in một mặt, header/footer, đánh số trang
# =====================================================================
rels = etree.fromstring(parts["word/_rels/document.xml.rels"])
ct = parts["[Content_Types].xml"].decode("utf8")
HDR_T = "application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"
FTR_T = "application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"
NSDECL = f'xmlns:w="{W}" xmlns:r="{R}"'


def add_part(name, xml, ctype, rtype):
    global ct
    parts["word/" + name] = xml.encode("utf8")
    rid = "rIdPL03" + name.split(".")[0]
    el = etree.SubElement(rels, "{http://schemas.openxmlformats.org/package/2006/relationships}Relationship")
    el.set("Id", rid)
    el.set("Type", R + "/" + rtype)
    el.set("Target", name)
    ct = ct.replace("</Types>", f'<Override PartName="/word/{name}" ContentType="{ctype}"/></Types>')
    return rid


RPR10 = '<w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr>'
PAGE = f'<w:fldSimple w:instr=" PAGE "><w:r>{RPR10}<w:t>1</w:t></w:r></w:fldSimple>'
h_empty = add_part("header_trong.xml", f'<w:hdr {NSDECL}><w:p><w:pPr><w:pStyle w:val="Header"/></w:pPr></w:p></w:hdr>', HDR_T, "header")
f_empty = add_part("footer_trong.xml", f'<w:ftr {NSDECL}><w:p><w:pPr><w:pStyle w:val="Footer"/></w:pPr></w:p></w:ftr>', FTR_T, "footer")
f_roman = add_part("footer_lama.xml", f'<w:ftr {NSDECL}><w:p><w:pPr><w:pStyle w:val="Footer"/><w:jc w:val="center"/></w:pPr>{PAGE}</w:p></w:ftr>', FTR_T, "footer")
f_pl = add_part(
    "footer_phuluc.xml",
    f'<w:ftr {NSDECL}><w:p><w:pPr><w:pStyle w:val="Footer"/><w:pBdr><w:top w:val="single" w:sz="4" w:space="1" w:color="auto"/></w:pBdr>'
    f'<w:tabs><w:tab w:val="clear" w:pos="4680"/><w:tab w:val="clear" w:pos="9360"/><w:tab w:val="right" w:pos="{TEXT_W}"/></w:tabs></w:pPr><w:r>{RPR10}<w:t>Phụ lục</w:t></w:r><w:r>{RPR10}<w:tab/></w:r>{PAGE}</w:p></w:ftr>',
    FTR_T, "footer")


def set_refs(sp, hid, fid):
    for x in sp.findall("w:headerReference", ns) + sp.findall("w:footerReference", ns):
        sp.remove(x)
    for x in sp.findall("w:titlePg", ns):
        sp.remove(x)
    for tag, rid in (("footerReference", fid), ("headerReference", hid)):
        el = etree.Element(q(tag))
        el.set(q("type"), "default")
        el.set("{%s}id" % R, rid)
        sp.insert(0, el)


sects = [e.find("w:pPr/w:sectPr", ns) for e in body if e.find("w:pPr/w:sectPr", ns) is not None] + [body.find("w:sectPr", ns)]
cover_sp, tom_sp, front_sp = sects[0], sects[1], sects[2]
assert tom_sp is new_sect and front_sp is front_sect
set_refs(tom_sp, h_empty, f_empty)
set_refs(front_sp, h_empty, f_roman)
set_refs(sects[-1], h_empty, f_pl)
pg = sects[-1].find("w:pgNumType", ns)
if pg is None:
    pg = etree.Element(q("pgNumType"))
    sects[-1].find("w:cols", ns).addprevious(pg)
pg.attrib.clear()
pg.set(q("start"), "1")
last_refs = None
odd = 0
for sp in sects[3:-1]:
    h = sp.find("w:headerReference[@w:type='default']", ns)
    f = sp.find("w:footerReference[@w:type='default']", ns)
    if h is not None and f is not None:
        last_refs = (h.get("{%s}id" % R), f.get("{%s}id" % R))
    else:
        assert last_refs, "section thân bài đầu tiên thiếu header/footer"
        set_refs(sp, *last_refs)
for sp in sects:
    t = sp.find("w:type", ns)
    if t is not None and t.get(q("val")) == "oddPage":
        t.set(q("val"), "nextPage")
        odd += 1
    if sp is not cover_sp:
        mar = sp.find("w:pgMar", ns)
        mar.set(q("header"), "907")
        mar.set(q("footer"), "907")
log.append(f"ngắt trang lẻ -> trang mới: {odd}; số section: {len(sects)}")

# Tiêu đề đầu tiên sau mỗi ngắt section: không thêm ngắt trang trước (tránh trang trắng)
for e in body:
    if e.find("w:pPr/w:sectPr", ns) is not None:
        x = e.getnext()
        while x is not None and is_p(x) and not text(x).strip() and x.find(".//w:drawing", ns) is None and x.find("w:pPr/w:sectPr", ns) is None:
            x = x.getnext()
        if x is not None and is_p(x) and style(x) in ("Heading1", "FrontHeading"):
            set_pbb(x, False)

# header/footer thân bài: cỡ 10, header canh giữa, "Hướng dẫn:"
for n in list(parts):
    if re.match(r"word/(header|footer)\d+\.xml$", n):
        s = parts[n].decode("utf8")
        s2 = re.sub(r'<w:sz w:val="19"/>', '<w:sz w:val="20"/>', s)
        s2 = re.sub(r'<w:szCs w:val="19"/>', '<w:szCs w:val="20"/>', s2)
        s2 = s2.replace("GV hướng dẫn:", "Hướng dẫn:")
        if n.startswith("word/header"):
            s2 = s2.replace('<w:jc w:val="left"/>', '<w:jc w:val="center"/>')
        parts[n] = s2.encode("utf8")

# =====================================================================
# 8. Phụ lục: chữ cỡ 12
# =====================================================================
on = False
n12 = 0
for e in list(body):
    if e is first_pl:
        on = True
    if not on:
        continue
    for p in e.iter(q("p")):
        if style(p) in ("Heading1", "CaptionBang", "CaptionAnh"):
            continue
        for r in p.findall(".//w:r", ns):
            if r.find("w:t", ns) is None:
                continue
            rpr = r.find("w:rPr", ns)
            if rpr is None:
                rpr = etree.Element(q("rPr"))
                r.insert(0, rpr)
            sz = rpr.find("w:sz", ns)
            cur = int(sz.get(q("val"))) if sz is not None else 26
            if cur > 24:
                for tag in ("sz", "szCs"):
                    x = rpr.find("w:" + tag, ns)
                    if x is None:
                        x = etree.SubElement(rpr, q(tag))
                    x.set(q("val"), "24")
                n12 += 1
log.append(f"phụ lục: {n12} đoạn chữ về cỡ 12")

# =====================================================================
# 9. Kiểu chữ: giãn dòng 1,3; chú thích cỡ 13 thường; tiêu đề chương cách 2 dòng
# =====================================================================
stx = parts["word/styles.xml"].decode("utf8")


def edit_style(sid, fn):
    global stx
    m = re.search(r'<w:style [^>]*w:styleId="%s".*?</w:style>' % sid, stx, re.S)
    stx = stx[: m.start()] + fn(m.group(0)) + stx[m.end():]


edit_style("Normal", lambda s: s.replace('w:line="360"', 'w:line="312"'))
for sid in ("CaptionAnh", "CaptionBang"):
    edit_style(sid, lambda s: re.sub(r'<w:sz w:val="\d+"/>', '<w:sz w:val="26"/>',
                                     re.sub(r'<w:szCs w:val="\d+"/>', '<w:szCs w:val="26"/>',
                                            s.replace("<w:i/>", "").replace("<w:iCs/>", "").replace('w:line="276"', 'w:line="312"'))))
for sid in ("Heading1", "FrontHeading"):
    edit_style(sid, lambda s: s.replace('<w:spacing w:after="360"/>', '<w:spacing w:after="600"/>'))
parts["word/styles.xml"] = stx.encode("utf8")

# =====================================================================
# 10. Sắp lại thứ tự phần tử con trong pPr / rPr theo lược đồ OOXML (Word khắt khe hơn LibreOffice)
# =====================================================================
PPR = ("pStyle keepNext keepLines pageBreakBefore framePr widowControl numPr suppressLineNumbers pBdr shd tabs "
       "suppressAutoHyphens kinsoku wordWrap overflowPunct topLinePunct autoSpaceDE autoSpaceDN bidi adjustRightInd "
       "snapToGrid spacing ind contextualSpacing mirrorIndents suppressOverlap jc textDirection textAlignment "
       "textboxTightWrap outlineLvl divId cnfStyle rPr sectPr pPrChange").split()
RPR = ("ins del moveFrom moveTo rStyle rFonts b bCs i iCs caps smallCaps strike dstrike outline shadow emboss imprint noProof "
       "snapToGrid vanish webHidden color spacing w kern position sz szCs highlight u effect bdr shd fitText vertAlign "
       "rtl cs em lang eastAsianLayout specVanish oMath rPrChange").split()


def reorder(el, order):
    kids = list(el)
    def key(c):
        nm = c.tag.split("}")[1] if c.tag.startswith("{%s}" % W) else None
        return order.index(nm) if nm in order else len(order)
    srt = sorted(kids, key=key)
    if srt != kids:
        for c in kids:
            el.remove(c)
        for c in srt:
            el.append(c)
        return 1
    return 0


fixed = sum(reorder(e, PPR) for e in root.iter(q("pPr"))) + sum(reorder(e, RPR) for e in root.iter(q("rPr")))
log.append(f"sắp lại thứ tự thẻ: {fixed}")

# =====================================================================
parts["word/_rels/document.xml.rels"] = etree.tostring(rels, xml_declaration=True, encoding="UTF-8", standalone=True)
parts["[Content_Types].xml"] = ct.encode("utf8")
parts["word/document.xml"] = etree.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    names = zin.namelist()
    for n in names:
        z.writestr(zin.getinfo(n), parts[n])
    for n in parts:
        if n not in names:
            z.writestr(n, parts[n])
print("\n".join(log))
print("ghi", OUT)
