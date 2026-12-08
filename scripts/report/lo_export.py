"""Mở docx trong LibreOffice, cập nhật mục lục/danh mục và trường, bỏ số trang dòng TÓM TẮT trong mục lục
(mẫu PL03_B), xuất PDF. Không lưu lại docx.

Cách dùng (cần LibreOffice + python3-uno): python3 scripts/report/lo_export.py <vào.docx> <ra.pdf>
"""
import os, subprocess, sys, time
import uno
from com.sun.star.beans import PropertyValue

src, pdf = map(os.path.abspath, sys.argv[1:3])
proc = subprocess.Popen(["soffice", "--headless", "--invisible", "--norestore",
                         "--accept=socket,host=127.0.0.1,port=2002;urp;"],
                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
ctx = None
local = uno.getComponentContext()
resolver = local.ServiceManager.createInstanceWithContext("com.sun.star.bridge.UnoUrlResolver", local)
for _ in range(60):
    try:
        ctx = resolver.resolve("uno:socket,host=127.0.0.1,port=2002;urp;StarOffice.ComponentContext"); break
    except Exception:
        time.sleep(1)
desktop = ctx.ServiceManager.createInstanceWithContext("com.sun.star.frame.Desktop", ctx)
def pv(n, v):
    p = PropertyValue(); p.Name = n; p.Value = v; return p
doc = desktop.loadComponentFromURL(uno.systemPathToFileUrl(src), "_blank", 0, (pv("Hidden", True),))
for _ in range(2):  # lần 2 để số trang ổn định sau khi mục lục đổi độ dài
    idx = doc.getDocumentIndexes()
    for i in range(idx.getCount()):
        idx.getByIndex(i).update()
    doc.getTextFields().refresh()
# Mẫu PL03: dòng "Tóm tắt" trong mục lục không ghi số trang
idx = doc.getDocumentIndexes()
for i in range(idx.getCount()):
    try:
        idx.getByIndex(i).IsProtected = False
    except Exception as e:
        print("unprotect:", e)
sd = doc.createReplaceDescriptor()
sd.SearchRegularExpression = True
sd.SearchString = "TÓM TẮT\\t[0-9]+"
sd.ReplaceString = "TÓM TẮT"
print("toc tom tat fixed:", doc.replaceAll(sd))
print("indexes:", doc.getDocumentIndexes().getCount())
doc.storeToURL(uno.systemPathToFileUrl(pdf), (pv("FilterName", "writer_pdf_Export"),))
doc.close(True)
try:
    desktop.terminate()
except Exception:
    pass
proc.wait(timeout=60)
