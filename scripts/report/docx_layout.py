"""In bố cục từng section (khổ, lề, header/footer) và kiểu chữ chính của file Word.

Cách dùng: python3 -I scripts/report/docx_layout.py docs/bao-cao-do-an-tot-nghiep.docx
"""
import sys,docx
from docx.shared import Emu
d=docx.Document(sys.argv[1])
cm=lambda v: None if v is None else round(Emu(v).cm,2)
for i,s in enumerate(d.sections):
    print(f"SEC{i} start={s.start_type} page={cm(s.page_width)}x{cm(s.page_height)} L{cm(s.left_margin)} R{cm(s.right_margin)} T{cm(s.top_margin)} B{cm(s.bottom_margin)} hdr{cm(s.header_distance)} ftr{cm(s.footer_distance)} diffFirst={s.different_first_page_header_footer}")
    for nm,hf in (('H',s.header),('F',s.footer)):
        t=' | '.join(p.text for p in hf.paragraphs if p.text.strip())
        x=hf._element.xml
        print(f"   {nm} linked={hf.is_linked_to_previous} text={t[:150]!r} PAGEfld={'PAGE' in x}")
st=d.styles
for n in ['Normal','Heading 1','Heading 2','Heading 3','Caption','Title']:
    try:
        s=st[n]; f=s.font; pf=s.paragraph_format
        print(n, f.name, f.size.pt if f.size else None, 'b',f.bold,'i',f.italic, 'align',pf.alignment,'ls',pf.line_spacing)
    except KeyError: pass
