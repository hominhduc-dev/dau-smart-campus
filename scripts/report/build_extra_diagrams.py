"""Sinh hai sơ đồ draw.io bổ sung sau khi gộp main (phân hệ mở rộng + triển khai):

    python scripts/report/build_extra_diagrams.py

- docs/diagrams/dia-35b-erd-extensions.drawio – ERD 9 bảng phân hệ mở rộng + push_subscriptions
- docs/diagrams/dia-36-deployment.drawio      – sơ đồ triển khai Vercel + VPS (thay bản "kiến trúc mục tiêu")

Xuất SVG/PNG bằng draw.io CLI như các sơ đồ khác (xem HANDOFF).
"""

from __future__ import annotations

import textwrap
from pathlib import Path
from xml.sax.saxutils import escape

OUT = Path(__file__).resolve().parents[2] / "docs/diagrams"
FONT = "fontFamily=Times New Roman;fontColor=#111111;"


class Doc:
    def __init__(self, name: str, width: int, height: int) -> None:
        self.name, self.width, self.height = name, width, height
        self.cells: list[str] = []
        self.next_id = 2

    def _id(self) -> str:
        self.next_id += 1
        return str(self.next_id)

    def add(self, value: str, style: str, x: float, y: float, w: float, h: float, parent: str = "1") -> str:
        cid = self._id()
        self.cells.append(
            f'<mxCell id="{cid}" value="{escape(value, {chr(34): "&quot;", chr(10): "&#xa;"})}" style="{style}" vertex="1" parent="{parent}">'
            f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry" /></mxCell>'
        )
        return cid

    def edge(self, src: str, dst: str, style: str, label: str = "", points: list[tuple[float, float]] | None = None) -> None:
        cid = self._id()
        pts = ""
        if points:
            pts = '<Array as="points">' + "".join(f'<mxPoint x="{x}" y="{y}" />' for x, y in points) + "</Array>"
        self.cells.append(
            f'<mxCell id="{cid}" value="{escape(label, {chr(10): "&#xa;"})}" style="{style}" edge="1" parent="1" source="{src}" target="{dst}">'
            f'<mxGeometry relative="1" as="geometry">{pts}</mxGeometry></mxCell>'
        )

    def write(self, file: str) -> None:
        body = "\n".join(self.cells)
        xml = (
            '<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="drawio" version="32.8.0">\n'
            f'<diagram name="{escape(self.name)}">\n'
            f'<mxGraphModel dx="1420" dy="940" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" '
            f'pageScale="1" pageWidth="{self.width}" pageHeight="{self.height}" background="#FFFFFF">\n<root>\n'
            '<mxCell id="0" />\n<mxCell id="1" parent="0" />\n'
            f"{body}\n</root>\n</mxGraphModel>\n</diagram>\n</mxfile>\n"
        )
        (OUT / file).write_text(xml, encoding="utf-8")
        print("wrote", file)


# ---------------------------------------------------------------- ERD phân hệ mở rộng
TITLE = f"text;html=1;convertToSvg=1;align=center;verticalAlign=middle;{FONT}fontSize=13;fontStyle=1;"
NOTE = "rounded=0;whiteSpace=wrap;html=1;convertToSvg=1;fillColor=#F8F8F8;strokeColor=#555555;dashed=1;fontFamily=Times New Roman;fontSize=10;fontStyle=2;fontColor=#222222;align=left;spacingLeft=6;spacingRight=6;"


def note(d: Doc, text: str, x: float, y: float, w: float, h: float, width_chars: int) -> str:
    """Ghi chú khung nét đứt; ngắt dòng thủ công vì bản xuất PNG/SVG của draw.io không tự xuống dòng nhãn HTML."""
    return d.add("\n".join(textwrap.wrap(text, width_chars)), NOTE, x, y, w, h)


def table(d: Doc, name: str, rows: list[str], x: float, y: float, w: float = 215, core: bool = False) -> str:
    h_body = 13 * len(rows) + 8
    fill = "#E6E6E6" if core else "#F2F2F2"
    dash = "dashed=1;" if core else ""
    tid = d.add(name, f"swimlane;startSize=24;container=1;pointerEvents=0;fillColor={fill};strokeColor=#111111;strokeWidth=1.2;{dash}"
                f"{FONT}fontSize=10.5;fontStyle=1;html=1;convertToSvg=1;", x, y, w, 24 + h_body)
    d.add("\n".join(rows), f"rounded=0;whiteSpace=wrap;html=1;convertToSvg=1;align=left;verticalAlign=top;spacingLeft=6;spacingTop=3;"
          f"fillColor=#FFFFFF;strokeColor=#111111;{dash}{FONT}fontSize=9;", 0, 24, w, h_body, parent=tid)
    return tid


def rel(d: Doc, one: str, many: str, label: str = "", many_end: str = "ERzeroToMany", extra: str = "",
        points: list[tuple[float, float]] | None = None) -> None:
    d.edge(one, many, f"edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;convertToSvg=1;strokeColor=#111111;startArrow=ERmandOne;startFill=0;"
           f"endArrow={many_end};endFill=0;{FONT}fontSize=9;labelBackgroundColor=#FFFFFF;{extra}", label, points)


def build_erd() -> None:
    d = Doc("DIA-35b ERD Extensions", 1360, 880)
    d.add("SƠ ĐỒ QUAN HỆ THỰC THỂ (ERD) — 9 BẢNG PHÂN HỆ MỞ RỘNG VÀ push_subscriptions · apps/api/src/db/schema.ts", TITLE, 20, 10, 1320, 26)
    xs = [25, 290, 555, 820, 1085]
    W = 240

    events = table(d, "events", ["PK id: text", "UK slug: text", "   type: event_type", "   org, title: text", "   event_date, time_label: text",
                                 "   place, place_note: text", "   capacity: int", "   description, status: text", "   ai_summary: text",
                                 "FK created_by: text", "   created_at: timestamptz"], xs[0], 50, W)
    regs = table(d, "event_registrations", ["PK,FK event_id: text", "PK,FK user_id: text", "   status: event_reg_status",
                                            "   checked_in_at: timestamptz", "   rating: int", "   feedback: text", "   created_at: timestamptz"], xs[1], 50, W)
    push = table(d, "push_subscriptions", ["PK id: serial", "FK user_id: text", "UK endpoint: text", "   p256dh, auth: text",
                                           "   user_agent: text", "   created_at: timestamptz"], xs[2], 50, W)
    lost = table(d, "lost_found_items", ["PK id: text", "UK seq: serial", "   kind: lost_found_kind", "   title, place: text", "   description: text",
                                         "   status: lost_found_status", "FK reporter_id: text", "FK resolved_by: text",
                                         "   created_at, resolved_at: timestamptz"], xs[3], 50, W)
    loans = table(d, "device_loans", ["PK id: serial", "   room: text", "   receive_at, return_at: text", "   items: jsonb",
                                      "   requester_name: text", "   status: text", "   created_at: timestamptz"], xs[4], 50, W)

    recs = table(d, "attendance_records", ["PK,FK session_id: text", "PK,FK student_id: text", "   status: attendance_record_status",
                                           "   via: text", "   checked_in_at: timestamptz"], xs[0], 330, W)
    sess = table(d, "attendance_sessions", ["PK id: text", "UK seq: serial", "   subject: text", "FK room_code: text", "FK lecturer_id: text",
                                            "   session_date, time_label: text", "   total_students: int", "   require_gps, active: bool",
                                            "   secret: text", "   ended_at, created_at: timestamptz"], xs[1], 330, W)
    users = table(d, "users (bảng lõi)", ["PK id: text", "UK email: text", "   password_hash: text", "   name, role, unit: text",
                                          "   active: bool", "   created_at: timestamptz"], xs[2], 340, W, core=True)
    book = table(d, "bookings", ["PK id: text", "UK seq: serial", "   target_type: booking_target_type", "FK room_code: text",
                                 "FK equipment_code: text", "FK requester_id: text", "   date: text", "   start_min, end_min: int",
                                 "   purpose, via: text", "   attendees: int", "   status: booking_status", "FK reviewed_by: text",
                                 "   reject_reason: text", "   created_at, updated_at: timestamptz"], xs[3], 330, W)

    plans = table(d, "maintenance_plans", ["PK id: text", "   group_name: text", "   kind: maint_kind", "   device_count, cycle_days: int",
                                           "   cycle_label, next_date: text", "   assignee_team: text", "   progress_pct: int",
                                           "   created_at: timestamptz"], xs[0], 620, W)
    tasks = table(d, "maintenance_tasks", ["PK id: text", "UK seq: serial", "FK plan_id: text (SET NULL)", "   title: text", "   kind: maint_kind",
                                           "   scheduled_date, scheduled_time: text", "   assignee_team: text", "FK room_code: text",
                                           "FK equipment_code: text", "   status: maint_task_status", "   source, notes: text",
                                           "   completed_at, created_at: timestamptz"], xs[1], 620, W)
    rooms = table(d, "rooms (bảng lõi)", ["PK code: text", "UK slug: text", "   floor, block, side, …"], xs[2], 680, W, core=True)
    equip = table(d, "equipment (bảng lõi)", ["PK code: text", "   name: text", "FK room_code: text", "   status: equipment_status"], xs[3], 680, W, core=True)

    # Hành lang ngang: y≈255–315 (giữa hàng 1 và 2), y≈575–600 (giữa hàng 2 và 3)
    rel(d, events, regs)
    rel(d, users, regs, "user_id", extra="exitX=0.2;exitY=0;entryX=0.5;entryY=1;", points=[(603, 290), (410, 290)])
    rel(d, users, events, "created_by", extra="exitX=0.1;exitY=0;entryX=0.5;entryY=1;", points=[(579, 270), (145, 270)])
    rel(d, users, push, "user_id", extra="exitX=0.5;exitY=0;entryX=0.5;entryY=1;")
    rel(d, users, lost, "reporter / resolved_by", extra="exitX=0.85;exitY=0;entryX=0.5;entryY=1;", points=[(759, 290), (940, 290)])
    rel(d, sess, recs, "session_id")
    rel(d, users, recs, "student_id", extra="exitX=0.25;exitY=1;entryX=0.5;entryY=1;", points=[(615, 590), (145, 590)])
    rel(d, users, sess, "lecturer_id", extra="exitX=0;exitY=0.4;entryX=1;entryY=0.2;")
    rel(d, rooms, sess, "room_code", extra="exitX=0.15;exitY=0;entryX=0.8;entryY=1;", points=[(591, 610), (482, 610)])
    rel(d, users, book, "requester / reviewed_by", extra="exitX=1;exitY=0.4;entryX=0;entryY=0.2;")
    rel(d, rooms, book, "room_code", extra="exitX=0.85;exitY=0;entryX=0.2;entryY=1;", points=[(759, 610), (868, 610)])
    rel(d, equip, book, "equipment_code", extra="exitX=0.75;exitY=0;entryX=0.75;entryY=1;")
    rel(d, plans, tasks, "plan_id", many_end="ERzeroToMany", extra="startArrow=ERzeroToOne;exitX=1;exitY=0.3;entryX=0;entryY=0.15;")
    rel(d, rooms, tasks, "room_code", extra="exitX=0;exitY=0.5;entryX=1;entryY=0.45;")
    rel(d, equip, tasks, "equipment_code", extra="exitX=0.5;exitY=1;entryX=0.5;entryY=1;", points=[(940, 855), (410, 855)])
    rel(d, rooms, equip, extra="exitX=1;exitY=0.5;entryX=0;entryY=0.5;")

    note(d, "Ghi chú: bảng nền viền nét đứt (users, rooms, equipment) thuộc phân hệ sự cố, chi tiết ở Ảnh 4.27. "
          "device_loans không có khóa ngoại (phòng và người mượn lưu dạng văn bản). "
          "event_registrations, attendance_records và push_subscriptions xóa theo bảng cha (ON DELETE CASCADE); "
          "maintenance_tasks.plan_id về NULL khi xóa kế hoạch (ON DELETE SET NULL).", xs[4], 330, W, 170, 46)
    d.write("dia-35b-erd-extensions.drawio")


# ---------------------------------------------------------------- Triển khai
def build_deploy() -> None:
    d = Doc("DIA-36 Deployment", 1360, 880)
    d.add("SƠ ĐỒ TRIỂN KHAI (UML DEPLOYMENT DIAGRAM) — VERCEL, VPS VÀ SUPABASE", TITLE, 20, 10, 1320, 26)
    node = f"shape=cube;whiteSpace=wrap;html=1;convertToSvg=1;boundedLbl=1;backgroundOutline=1;size=12;fillColor=#F2F2F2;strokeColor=#111111;{FONT}fontSize=11;fontStyle=1;verticalAlign=top;align=left;spacingLeft=10;spacingTop=4;"
    env = f"rounded=0;whiteSpace=wrap;html=1;convertToSvg=1;fillColor=#FFFFFF;strokeColor=#111111;{FONT}fontSize=10;align=left;verticalAlign=top;spacingLeft=8;spacingTop=4;"
    art = f"shape=note;size=12;whiteSpace=wrap;html=1;convertToSvg=1;fillColor=#FFFFFF;strokeColor=#111111;{FONT}fontSize=10;align=left;verticalAlign=top;spacingLeft=8;spacingTop=4;"
    cloud = f"rounded=1;arcSize=18;whiteSpace=wrap;html=1;convertToSvg=1;fillColor=#FFFFFF;strokeColor=#111111;dashed=1;{FONT}fontSize=10;align=center;verticalAlign=middle;"
    link = f"edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;convertToSvg=1;strokeColor=#111111;endArrow=open;endFill=0;{FONT}fontSize=9;labelBackgroundColor=#FFFFFF;"
    dashed_link = link + "dashed=1;"

    dev = d.add("«device» Thiết bị người dùng (điện thoại / máy tính)", node, 25, 60, 300, 330)
    d.add("«execution environment»\nTrình duyệt di động (PWA)\n• Service Worker + IndexedDB\n• Quét QR bằng camera\n• Nhận Web Push", env, 45, 110, 260, 110)
    d.add("«execution environment»\nTrình duyệt máy tính\n• Giao diện web SV/GV\n• Cổng Quản trị, in nhãn QR", env, 45, 250, 260, 100)

    d.add("«cloud» Vercel", node, 400, 60, 300, 190)
    web = d.add("«artifact» Ứng dụng web Next.js 16\n• Build: pnpm build:web\n• Phục vụ HTML/JS qua HTTPS + CDN\n• NEXT_PUBLIC_API_URL → API", art, 420, 105, 260, 115)

    d.add("«cloud» Supabase · ap-southeast-1 (Singapore)", node, 790, 60, 545, 215)
    pooler = d.add("«execution environment»\nSupavisor – Session pooler\n• Cổng 5432 · IPv4\n• sslmode=require\n• API giữ tối đa 5 kết nối", env, 810, 105, 240, 145)
    pg = d.add("«artifact» PostgreSQL 17.12\n• 26 bảng · 14 migration\n• outbox_events, idempotency_keys\n• Giao dịch, FOR UPDATE\n  SKIP LOCKED, LISTEN/NOTIFY", art, 1075, 105, 240, 145)

    d.add("«device» VPS Linux · Docker Compose", node, 400, 300, 620, 560)
    nginx = d.add("«execution environment» Nginx reverse proxy\n• TLS/HTTPS :443 (tên miền – đang chờ cấu hình)\n• Upgrade WebSocket /socket.io/\n• client_max_body_size 10m", env, 420, 345, 290, 95)
    api = d.add("«artifact» Container api (Dockerfile.api)\nNode 22-alpine · NestJS 12\n• Chạy migrate.js rồi main.js\n• REST + Socket.IO + OutboxRelay\n• Bộ giám sát hạn xử lý (BullMQ)\nCổng 127.0.0.1:4100 → :4000", art, 420, 485, 340, 130)
    rd = d.add("«artifact» Container redis\nRedis 7-alpine\nBullMQ + giới hạn tần suất", art, 420, 665, 185, 75)
    vol = d.add("«artifact» Volume dau_uploads\nẢnh hiện trường\n/app/uploads", art, 620, 665, 185, 75)
    d.add("«artifact» Container postgres\n(profile local-db – dự phòng,\nkhông chạy ở production)", art + "dashed=1;fontColor=#555555;", 820, 665, 185, 75)
    note(d, "Hiện trạng (07/12/2026): container api, redis chạy trên VPS; CSDL production trên Supabase, "
            "migration qua migrate-db.yml; chưa trỏ tên miền/HTTPS và web trên Vercel chưa đặt NEXT_PUBLIC_API_URL (đang ở chế độ trình diễn).",
         420, 765, 585, 70, 100)

    gh = d.add("«cloud service»\nGitHub Actions → GHCR\ndeploy-api.yml: build ảnh, SSH: pull + up -d api\nmigrate-db.yml: thử migration rồi\nchạy migrate.js trên VPS", cloud, 1090, 320, 245, 110)
    gem = d.add("«cloud service»\nGoogle Gemini API\nHTTPS (phân loại 3 s, trợ lý 4 s)", cloud, 1090, 470, 245, 75)
    wp = d.add("«cloud service»\nDịch vụ Web Push của trình duyệt\n(ký VAPID)", cloud, 1090, 575, 245, 75)

    d.edge(dev, web, link + "exitX=1;exitY=0.25;entryX=0;entryY=0.5;", "HTTPS (tải giao diện)")
    d.edge(dev, nginx, link + "exitX=1;exitY=0.85;entryX=0;entryY=0.5;", "HTTPS REST\nWSS /socket.io")
    d.edge(nginx, api, link, "HTTP/WS :4100")
    d.edge(api, pooler, link + "exitX=0.94;exitY=0;entryX=0;entryY=0.5;", "", points=[(740, 178)])
    d.add("TLS :5432\n(~10 ms/truy vấn)", f"text;html=1;convertToSvg=1;align=left;verticalAlign=middle;{FONT}fontSize=9;", 748, 400, 120, 32)
    d.edge(pooler, pg, link + "exitX=1;exitY=0.5;entryX=0;entryY=0.5;", "")
    d.edge(api, rd, link + "exitX=0.25;exitY=1;entryX=0.5;entryY=0;", "TCP :6379")
    d.edge(api, vol, link + "exitX=1;exitY=0.85;entryX=0.5;entryY=0;", "ghi/đọc tệp")
    d.edge(gh, api, dashed_link + "exitX=0;exitY=0.5;entryX=1;entryY=0.1;", "triển khai")
    d.edge(api, gem, link + "exitX=1;exitY=0.4;entryX=0;entryY=0.5;", "HTTPS JSON")
    d.edge(api, wp, link + "exitX=1;exitY=0.65;entryX=0;entryY=0.5;", "HTTPS")
    d.edge(wp, dev, dashed_link + "exitX=0.5;exitY=1;entryX=0;entryY=0.5;", "thông báo đẩy", points=[(1212, 880), (12, 880), (12, 225)])
    d.write("dia-36-deployment.drawio")


if __name__ == "__main__":
    build_erd()
    build_deploy()
