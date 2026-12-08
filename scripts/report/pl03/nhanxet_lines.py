"""Thêm dòng chấm kẻ + khối ký tên vào 2 trang Nhận xét (người hướng dẫn, người phản biện)."""
import sys, zipfile
src, dst = sys.argv[1:3]
zin = zipfile.ZipFile(src)
x = zin.read("word/document.xml").decode("utf8")
POS = 9071  # bề rộng vùng chữ trang dọc A4 (11906 - 1701 - 1134)
NLINES = 17

def ppr(extra="", jc=None, ind='<w:ind w:firstLine="0"/>', line=454):
    j = f'<w:jc w:val="{jc}"/>' if jc else ""
    return (f'<w:pPr>{extra}<w:spacing w:before="0" w:after="0" w:line="{line}" w:lineRule="exact"/>'
            f'{ind}{j}</w:pPr>')

TABS = f'<w:tabs><w:tab w:val="clear" w:pos="4680"/><w:tab w:val="clear" w:pos="9360"/><w:tab w:val="right" w:leader="dot" w:pos="{POS}"/></w:tabs>'

def run(t, b=False, i=False):
    rp = ("<w:b/>" if b else "") + ("<w:i/>" if i else "")
    return f'<w:r><w:rPr>{rp}</w:rPr><w:t xml:space="preserve">{t}</w:t></w:r>'

def dots(label=""):
    # cần một ký tự trước tab: LibreOffice bỏ qua line exact với dòng chỉ có tab
    return f'<w:p>{ppr(TABS)}{run(label if label else " ")}<w:r><w:rPr><w:sz w:val="26"/></w:rPr><w:tab/></w:r></w:p>'

def empty():
    return f'<w:p>{ppr()}</w:p>'

def block(name_label, name, role):
    sig_ind = '<w:ind w:left="4253" w:firstLine="0"/>'
    out = [empty()]
    out.append(f'<w:p>{ppr()}{run("Sinh viên thực hiện: Nguyễn Văn Ẩn          Lớp: 22CT3")}</w:p>')
    if name:
        out.append(f'<w:p>{ppr()}{run(name_label + name)}</w:p>')
    else:
        out.append(dots(name_label))
    out.append(empty())
    out += [dots() for _ in range(NLINES)]
    out.append(empty())
    out.append(f'<w:p>{ppr(ind=sig_ind, jc="center")}{run("Đà Nẵng, ngày …… tháng …… năm 2026", i=True)}</w:p>')
    out.append(f'<w:p>{ppr(ind=sig_ind, jc="center")}{run(role, b=True)}</w:p>')
    out.append(f'<w:p>{ppr(ind=sig_ind, jc="center")}{run("(Ký và ghi rõ họ tên)", i=True)}</w:p>')
    return "".join(out)

def insert_after(head, content):
    global x
    i = x.index(head)
    end = x.index("</w:p>", i) + len("</w:p>")
    assert x.count(head) == 1
    x = x[:end] + content + x[end:]

insert_after("NHẬN XÉT CỦA NGƯỜI HƯỚNG DẪN</w:t>",
             block("Người hướng dẫn: ", "TS. Nguyễn Văn Hưng", "NGƯỜI HƯỚNG DẪN"))
insert_after("NHẬN XÉT CỦA NGƯỜI PHẢN BIỆN</w:t>",
             block("Người phản biện: ", "", "NGƯỜI PHẢN BIỆN"))
with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as zout:
    for it in zin.infolist():
        zout.writestr(it, x.encode("utf8") if it.filename == "word/document.xml" else zin.read(it.filename))
print("ok")
