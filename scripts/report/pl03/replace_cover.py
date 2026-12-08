"""Thay trang bìa của báo cáo bằng bìa theo mẫu PL02_A (bìa chính có gáy + bìa phụ).

Cách dùng: python3 -I replace_cover.py <report.docx> <PL02_A.docx> <out.docx>
"""
import copy
import re
import shutil
import sys
import zipfile

from lxml import etree

SRC, TPL, OUT = sys.argv[1:4]

W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
W14 = "http://schemas.microsoft.com/office/word/2010/wordml"
WP = "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
REL = "http://schemas.openxmlformats.org/package/2006/relationships"
ns = {"w": W, "r": R, "wp": WP}
q = lambda tag: "{%s}%s" % (W, tag.split(":")[1]) if tag.startswith("w:") else tag

TITLE_1 = "XÂY DỰNG HỆ THỐNG QUẢN LÍ VÀ TỐI ƯU"
TITLE_2 = "VẬN HÀNH TRƯỜNG ĐẠI HỌC"
GVHD = "TS. NGUYỄN VĂN HƯNG"
SV = "NGUYỄN VĂN ẨN"
SV_SPINE = "Nguyễn Văn Ẩn"
MSSV = "2251220266"
LOP = "22CT3"
NGAY = "Đà Nẵng, 12/2026"
NAM = "2026"
STYLE_ID = "BiaNormal"

zin = zipfile.ZipFile(SRC)
ztpl = zipfile.ZipFile(TPL)
parts = {n: zin.read(n) for n in zin.namelist()}

doc = etree.fromstring(parts["word/document.xml"])
tpl = etree.fromstring(ztpl.read("word/document.xml"))
body = doc.find("w:body", ns)
tbody = tpl.find("w:body", ns)

# ---- 1. Phần bìa mẫu (mọi phần tử trừ sectPr cuối) -------------------------
cover = [copy.deepcopy(e) for e in tbody if e.tag != q("w:sectPr")]
tpl_sect = tbody.find("w:sectPr", ns)


def text_runs(p):
    return [r for r in p.findall("w:r", ns) if r.find("w:t", ns) is not None
            and r.find(".//w:drawing", ns) is None and r.find(".//w:pict", ns) is None]


def set_para(p, fn):
    """Áp fn lên toàn bộ chữ của đoạn, giữ định dạng của run bắt đầu chỗ đổi."""
    runs = text_runs(p)
    texts = ["".join(t.text or "" for t in r.findall("w:t", ns)) for r in runs]
    old = "".join(texts)
    new = fn(old)
    if new == old:
        return False
    k = 0
    while k < min(len(old), len(new)) and old[k] == new[k]:
        k += 1
    pos = 0
    for i, (r, t) in enumerate(zip(runs, texts)):
        if pos + len(t) > k or i == len(runs) - 1:
            break
        pos += len(t)
    keep_prefix = old[pos:k]
    first = runs[i]
    for t in first.findall("w:t", ns)[1:]:
        first.remove(t)
    tel = first.find("w:t", ns)
    tel.text = keep_prefix + new[k:]
    tel.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
    for r in runs[i + 1:]:
        r.getparent().remove(r)
    return True


def all_paras(elems):
    for e in elems:
        yield from e.iter(q("w:p"))


hits = {"title": 0, "gvhd": 0, "sv": 0, "mssv": 0, "lop": 0, "ngay": 0, "spine": 0}
for p in list(all_paras(cover)):
    txt = "".join(t.text or "" for r in text_runs(p) for t in r.findall("w:t", ns))
    if txt.startswith("TÊN ĐỀ TÀI"):
        set_para(p, lambda s: TITLE_1)
        run = text_runs(p)[0]
        br = etree.SubElement(run, q("w:br"))
        t2 = etree.SubElement(run, q("w:t"))
        t2.text = TITLE_2
        hits["title"] += 1
    elif "Người hướng dẫn" in txt:
        set_para(p, lambda s: re.sub(r"(Người hướng dẫn:\s*).*$", r"\g<1>" + GVHD, s)); hits["gvhd"] += 1
    elif "Sinh viên thực hiện" in txt:
        set_para(p, lambda s: re.sub(r"(Sinh viên thực hiện:\s*).*$", r"\g<1>" + SV, s)); hits["sv"] += 1
    elif "Mã số sinh viên" in txt:
        set_para(p, lambda s: re.sub(r"(Mã số sinh viên:\s*).*$", r"\g<1>" + MSSV, s)); hits["mssv"] += 1
    elif txt.strip().startswith("Lớp:"):
        set_para(p, lambda s: re.sub(r"(Lớp:\s*).*$", r"\g<1>" + LOP, s)); hits["lop"] += 1
    elif txt.strip().startswith("Đà Nẵng"):
        set_para(p, lambda s: re.sub(r"Đà Nẵng.*$", NGAY, s)); hits["ngay"] += 1
    elif "Trần Văn" in txt and "2017" in txt:  # chữ trên gáy (hộp văn bản xoay dọc)
        gap = " " * 14
        set_para(p, lambda s: " " * 6 + SV_SPINE + gap + TITLE_1 + " " + TITLE_2 + gap + NAM)
        hits["spine"] += 1
print("thay chữ:", hits)
assert hits == {"title": 2, "gvhd": 2, "sv": 2, "mssv": 2, "lop": 2, "ngay": 2, "spine": 2}, hits


def ptext(p):
    return "".join(t.text or "" for r in text_runs(p) for t in r.findall("w:t", ns)).strip()


def is_blank(p):
    return p.tag == q("w:p") and not ptext(p) and p.find(".//w:drawing", ns) is None and p.find(".//w:pict", ns) is None


# Mẫu không có ngắt trang giữa bìa chính và bìa phụ (chỉ dựa vào việc trang 1 đầy).
# Bỏ đoạn trống không viền ở giữa, đặt "ngắt trang trước" cho đoạn đầu bìa phụ.
sep = [i for i, e in enumerate(cover[:-1]) if e.tag == q("w:p") and e.find("w:pPr/w:pBdr", ns) is None and is_blank(e)]
assert len(sep) == 1, sep
del cover[sep[0]]
first_inner = cover[sep[0]]
pb = etree.Element(q("w:pageBreakBefore"))
first_inner.find("w:pPr", ns).insert(0, pb)

# Tên đề tài dài 2 dòng: bớt 4 dòng trống giữa tên đề tài và "Người hướng dẫn" ở mỗi trang bìa.
titles = [e for e in cover if ptext(e).startswith(TITLE_1)]
for t in titles:
    i = cover.index(t)
    j = next(k for k in range(i, len(cover)) if ptext(cover[k]).startswith("Người hướng dẫn"))
    blanks = [cover[k] for k in range(i + 1, j) if is_blank(cover[k])]
    assert len(blanks) >= 8, len(blanks)
    for b in blanks[:4]:
        cover.remove(b)

# ---- 2. Kiểu đoạn riêng cho bìa (giống Normal của mẫu, font Times New Roman) --
styles = etree.fromstring(parts["word/styles.xml"])
if styles.find(".//w:style[@w:styleId='%s']" % STYLE_ID, ns) is None:
    styles.append(etree.fromstring(
        '<w:style xmlns:w="%s" w:type="paragraph" w:customStyle="1" w:styleId="%s">'
        '<w:name w:val="Bia Normal"/><w:qFormat/>'
        '<w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>'
        '<w:ind w:left="0" w:right="0" w:firstLine="0"/><w:jc w:val="left"/></w:pPr>'
        '<w:rPr><w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>'
        '<w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>' % (W, STYLE_ID)))
parts["word/styles.xml"] = etree.tostring(styles, xml_declaration=True, encoding="UTF-8", standalone=True)

for p in all_paras(cover):
    ppr = p.find("w:pPr", ns)
    if ppr is None:
        ppr = etree.Element(q("w:pPr")); p.insert(0, ppr)
    old = ppr.find("w:pStyle", ns)
    if old is not None:
        ppr.remove(old)
    ps = etree.Element(q("w:pStyle")); ps.set(q("w:val"), STYLE_ID)
    ppr.insert(0, ps)

# ---- 3. Logo của mẫu → media mới + quan hệ mới ------------------------------
rels = etree.fromstring(parts["word/_rels/document.xml.rels"])
used = {r.get("Id") for r in rels}
new_rid = "rIdBiaLogo"
assert new_rid not in used
tpl_rels = etree.fromstring(ztpl.read("word/_rels/document.xml.rels"))
tpl_img = {r.get("Id"): r.get("Target") for r in tpl_rels if r.get("Type").endswith("/image")}
assert len(tpl_img) == 1
(tpl_rid, tpl_target), = tpl_img.items()
parts["word/media/bia_logo_dau.png"] = ztpl.read("word/" + tpl_target)
el = etree.SubElement(rels, "{%s}Relationship" % REL)
el.set("Id", new_rid); el.set("Type", R + "/image"); el.set("Target", "media/bia_logo_dau.png")
for e in cover:
    for node in e.iter():
        for attr in ("{%s}embed" % "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
                     "{%s}id" % R):
            if node.get(attr) == tpl_rid:
                node.set(attr, new_rid)

# ---- 4. id hình vẽ duy nhất, bỏ paraId trùng --------------------------------
max_id = max(int(d.get("id")) for d in doc.iter("{%s}docPr" % WP))
for e in cover:
    for d in e.iter("{%s}docPr" % WP):
        max_id += 1; d.set("id", str(max_id))
    for node in e.iter():
        for a in ("{%s}paraId" % W14, "{%s}textId" % W14):
            node.attrib.pop(a, None)

# ---- 5. Bỏ bìa cũ, chèn bìa mới, giữ sectPr của section 0 -------------------
children = list(body)
end = next(i for i, e in enumerate(children) if e.tag == q("w:p") and e.find("w:pPr/w:sectPr", ns) is not None)
old_sect = children[end].find("w:pPr/w:sectPr", ns)
old_rids = set()
for e in children[: end + 1]:
    for node in e.iter():
        for k, v in node.attrib.items():
            if k.startswith("{%s}" % R):
                old_rids.add(v)
    body.remove(e)
for i, e in enumerate(cover):
    body.insert(i, e)

# lề theo mẫu bìa: trên/dưới/phải 2,5 cm, trái 3,5 cm
pgmar = old_sect.find("w:pgMar", ns)
for k, v in {"top": "1418", "right": "1418", "bottom": "1418", "left": "1985", "header": "720", "footer": "720"}.items():
    pgmar.set(q("w:" + k), v)
last = cover[-1]
lppr = last.find("w:pPr", ns)
lppr.append(old_sect)

# section ngay sau bìa: sang trang mới thay vì trang lẻ (in một mặt)
for p in body.iterfind("w:p", ns):
    s = p.find("w:pPr/w:sectPr", ns)
    if s is not None and s is not old_sect:
        t = s.find("w:type", ns)
        if t is not None and t.get(q("w:val")) == "oddPage":
            t.set(q("w:val"), "nextPage")
        break

# ---- 6. Dọn quan hệ ảnh của bìa cũ không còn dùng ---------------------------
xml_now = etree.tostring(doc).decode("utf8")
removed = []
for r in list(rels):
    rid = r.get("Id")
    if rid in old_rids and ('"%s"' % rid) not in xml_now and r.get("Type").endswith("/image"):
        target = "word/" + r.get("Target")
        rels.remove(r)
        others = [n for n, d in parts.items() if n.endswith(".rels") and n != "word/_rels/document.xml.rels"
                  and r.get("Target").encode() in d]
        if not others and target in parts:
            del parts[target]
        removed.append((rid, target))
print("gỡ ảnh bìa cũ:", removed)
parts["word/_rels/document.xml.rels"] = etree.tostring(rels, xml_declaration=True, encoding="UTF-8", standalone=True)
parts["word/document.xml"] = etree.tostring(doc, xml_declaration=True, encoding="UTF-8", standalone=True)

# ---- 7. In một mặt: tắt lề đối xứng (mirror margins) ------------------------
settings = parts["word/settings.xml"].decode("utf8")
settings2 = re.sub(r"<w:mirrorMargins/>", "", settings)
print("tắt mirrorMargins:", settings2 != settings)
parts["word/settings.xml"] = settings2.encode("utf8")

with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    for n in zin.namelist():
        if n in parts:
            z.writestr(zin.getinfo(n), parts[n])
    for n in parts:
        if n not in zin.namelist():
            z.writestr(n, parts[n])
print("ghi", OUT)
