"""Tiện ích nhỏ đọc/sửa document.xml bằng lxml."""
import re
from lxml import etree
W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
ns = {"w": W, "r": R}
def q(t): return "{%s}%s" % (W, t)
def style(p):
    s = p.find("w:pPr/w:pStyle", ns)
    return s.get(q("val")) if s is not None else None
def tnodes(p):
    """w:t của chính đoạn p (bỏ qua đoạn lồng trong hộp văn bản)."""
    out = []
    for t in p.iter(q("t")):
        a = t.getparent()
        ok = True
        while a is not None and a is not p:
            if a.tag == q("p") or a.tag == q("txbxContent"):
                ok = False; break
            a = a.getparent()
        if ok: out.append(t)
    return out
def text(e):
    if e.tag == q("p"): return "".join(t.text or "" for t in tnodes(e))
    return "".join(t.text or "" for t in e.iter(q("t")))
def sub_para(p, pattern, repl, flags=0):
    """re.sub trên chữ của đoạn, giữ định dạng run. repl: str hoặc hàm(m)->str. Trả số chỗ thay."""
    ts = tnodes(p)
    s = "".join(t.text or "" for t in ts)
    edits = []
    for m in re.finditer(pattern, s, flags):
        new = repl(m) if callable(repl) else m.expand(repl)
        if new != m.group(0): edits.append((m.start(), m.end(), new))
    if not edits: return 0
    bounds = []; pos = 0
    for t in ts:
        bounds.append((pos, pos + len(t.text or ""))); pos += len(t.text or "")
    for st, en, new in reversed(edits):
        # tìm node chứa st
        i = next(k for k, (a, b) in enumerate(bounds) if a <= st < b or (st == b and k == len(bounds) - 1))
        a, b = bounds[i]
        t = ts[i]; txt = t.text or ""
        if en <= b:
            t.text = txt[: st - a] + new + txt[en - a:]
        else:
            t.text = txt[: st - a] + new
            for k in range(i + 1, len(ts)):
                a2, b2 = bounds[k]
                if a2 >= en: break
                tk = ts[k]; tt = tk.text or ""
                tk.text = tt[max(0, en - a2):] if en < b2 else ""
        t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
        # cập nhật bounds (đơn giản: tính lại)
        bounds = []; pos = 0
        for tt in ts:
            bounds.append((pos, pos + len(tt.text or ""))); pos += len(tt.text or "")
    return len(edits)
