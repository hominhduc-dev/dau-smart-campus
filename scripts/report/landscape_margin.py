"""Trang ngang: đầu trang quay vào gáy -> lề trên = lề gáy 3 cm, lề dưới 2 cm, trái/phải 2,5 cm.
Giữ nguyên vùng chữ (14003 x 9072 twip) để bố cục không trôi. Chạy lại nhiều lần vẫn cho cùng kết quả.

Cách dùng: python3 -I scripts/report/landscape_margin.py <vào.docx> <ra.docx>
"""
import re, sys, zipfile, shutil
src, dst = sys.argv[1:3]
zin = zipfile.ZipFile(src)
x = zin.read("word/document.xml").decode("utf8")
NEW = 'w:top="1701" w:right="1418" w:bottom="1133" w:left="1417"'
n = 0
def fix(m):
    global n
    s = m.group(0)
    if 'w:orient="landscape"' not in s:
        return s
    s2 = re.sub(r'w:top="\d+" w:right="\d+" w:bottom="\d+" w:left="\d+"', NEW, s, count=1)
    n += s2 != s
    return s2
x = re.sub(r"<w:sectPr[^>]*>.*?</w:sectPr>", fix, x, flags=re.S)
with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as zout:
    for it in zin.infolist():
        data = x.encode("utf8") if it.filename == "word/document.xml" else zin.read(it.filename)
        zout.writestr(it, data)
print("landscape sections fixed:", n)
