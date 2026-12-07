"""Build one editable UML sequence diagram per project operation.

The messages below are derived from docs/report.md UC specifications and the
existing dia-17..25 sequences. API names match apps/api/src controllers.
"""

from __future__ import annotations

import importlib.util
from pathlib import Path
from lxml import etree

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/diagrams"
SKILL = ROOT / ".agents/skills/drawio-skill/scripts/seqlayout.py"
module_spec = importlib.util.spec_from_file_location("seqlayout", SKILL)
assert module_spec and module_spec.loader
seqlayout = importlib.util.module_from_spec(module_spec)
module_spec.loader.exec_module(seqlayout)


def part(pid, label, kind="control"):
    return {"id": pid, "label": label, "kind": kind, "actor": kind == "actor"}


def call(src, dst, label, ret=False, **kw):
    return {"from": src, "to": dst, "label": label, **({"return": True} if ret else {}), **kw}


SPECS = [
    ("m1-01-login", "M1 · Đăng nhập", "UC-01 / FR-AUTH-01", [part("u","Người dùng","actor"),part("web","Web PWA","boundary"),part("auth","AuthService"),part("redis","Redis","entity"),part("db","PostgreSQL (users)","entity")], [
        call("u","web","Nhập email, mật khẩu"),call("web","auth","POST /auth/login"),call("auth","redis","Kiểm tra giới hạn 5 lần sai/15 phút"),call("redis","auth","Cho phép / 429 Retry-After",True),call("auth","db","Tìm user theo email"),call("db","auth","active, password_hash / rỗng",True),call("auth","auth","bcrypt.compare hoặc DUMMY_HASH"),call("auth","redis","Đúng: xóa bộ đếm sai"),call("auth","web","200 { token, user } / 401 chung",True),call("web","u","Mở giao diện theo vai trò",True)]),
    ("m1-02-socket-session", "M1 · Thiết lập phiên thời gian thực", "UC-01 / FR-AUTH-04", [part("u","Người dùng","actor"),part("web","Web PWA","boundary"),part("gw","EventsGateway"),part("db","PostgreSQL (users)","entity")], [
        call("u","web","Mở ứng dụng sau đăng nhập"),call("web","gw","Socket.IO connect { auth: token }"),call("gw","db","Đọc users.active và role theo id"),call("db","gw","Tài khoản còn hoạt động / bị khóa",True),call("gw","gw","Hợp lệ: join user:{id}, role:{role}"),call("gw","web","emit ready / auth_error + disconnect",True),call("web","u","Hiển thị phiên hoặc đưa về đăng nhập",True)]),
    ("m1-03-lock-account", "M1 · Khóa tài khoản tức thời", "UC-10b / FR-AUTH-06", [part("ql","Quản lý","actor"),part("web","Web Admin","boundary"),part("api","UsersService"),part("db","PostgreSQL","entity"),part("relay","OutboxRelay"),part("gw","EventsGateway"),part("target","Web PWA bị khóa","boundary")], [
        call("ql","web","Chọn khóa tài khoản"),call("web","api","PATCH /users/:id { active: false }"),call("api","api","Kiểm tra không tự khóa / không còn việc mở"),call("api","db","Ghi users.active=false, audit, outbox user.updated"),call("db","api","COMMIT",True),call("api","web","200 OK",True),call("web","ql","Hiển thị trạng thái đã khóa",True),call("relay","db","Poll outbox chưa phát (SKIP LOCKED)"),call("db","relay","Sự kiện user.updated (active=false)",True),call("relay","gw","publish(user.updated)",**{"async":True}),call("gw","gw","disconnectSockets(user:{id})"),call("gw","target","Ngắt Socket.IO; AuthGuard từ chối 401",**{"async":True,"deactivate":True}),call("relay","db","Cập nhật outbox_events.published_at"),call("db","relay","COMMIT",True)]),
    ("m2-01-report", "M2 · Báo sự cố từ mã QR", "UC-03 / FR-REP-01..07", [part("u","Sinh viên / Giảng viên","actor"),part("web","Web PWA","boundary"),part("queue","IndexedDB / Service Worker","entity"),part("api","IncidentsService"),part("db","PostgreSQL","entity")], [
        call("u","web","Quét QR, nhập mô tả và gửi"),call("web","web","Sinh Idempotency-Key"),call("web","queue","Nếu mất mạng: lưu báo cáo chờ gửi"),call("queue","web","Có mạng: phát lại cùng khóa",True),call("web","api","POST /incidents + Idempotency-Key"),call("api","db","BEGIN; khóa idempotency_keys và rooms"),call("api","db","Kiểm tra gộp trùng 120 phút"),call("api","db","Ghi incidents, events, outbox, audit; COMMIT"),call("db","api","Mã SC-xxxx / trùng khóa / gộp trùng",True),call("api","web","201 / 200 duplicate / 200 merged",True),call("web","u","Hiển thị mã sự cố và trạng thái gửi",True)]),
    ("m2-02-ai-classify", "M2 · Phân loại sự cố tự động", "UC-08 / FR-AI-01..03", [part("relay","OutboxRelay"),part("ai","AiService"),part("gemini","Gemini API"),part("db","PostgreSQL","entity")], [
        call("relay","ai","incident.created → job ai-classify"),call("ai","gemini","generateContent (timeout 3 giây)"),call("gemini","ai","JSON đề xuất / lỗi, timeout",True),call("ai","ai","Kiểm tra Zod; lỗi → RULE_FALLBACK"),call("ai","db","Nếu chưa duyệt tay: ghi category, priority, outbox"),call("db","ai","COMMIT / bỏ qua khi đã duyệt",True)]),
    ("m2-03-confirm-classify", "M2 · Duyệt phân loại AI", "UC-08 / FR-AI-04", [part("ql","Quản lý","actor"),part("web","Web Admin","boundary"),part("api","IncidentsService"),part("db","PostgreSQL","entity")], [
        call("ql","web","Xem đề xuất AI; chọn Duyệt"),call("web","api","POST /incidents/:id/classification/confirm"),call("api","db","FOR UPDATE; kiểm tra bản ghi chưa được duyệt"),call("db","api","Bản ghi hiện tại / 409 xung đột",True),call("api","db","Ghi reviewed_at, outbox; COMMIT"),call("api","web","200 OK / 409",True),call("web","ql","Hiển thị đã duyệt",True)]),
    ("m2-04-edit-classify", "M2 · Sửa phân loại AI", "UC-08 / FR-AI-04", [part("ql","Quản lý","actor"),part("web","Web Admin","boundary"),part("api","IncidentsService"),part("db","PostgreSQL","entity")], [
        call("ql","web","Đổi danh mục hoặc mức ưu tiên"),call("web","api","PATCH /incidents/:id/classification { expected }"),call("api","db","FOR UPDATE; so khớp expected"),call("db","api","Bản ghi hiện tại / 409 xung đột",True),call("api","api","Tính lại hạn xử lý nếu đổi mức ưu tiên"),call("api","db","Ghi MANUAL, reviewed_at, outbox; COMMIT"),call("api","web","200 OK / 409 nếu hạn đã qua",True),call("web","ql","Hiển thị phân loại mới",True)]),
    ("m3-01-score-candidates", "M3 · Chấm điểm ứng viên kỹ thuật viên", "UC-07 / FR-DIS-01", [part("ql","Quản lý","actor"),part("web","Web Admin","boundary"),part("api","IncidentsService"),part("db","PostgreSQL","entity")], [
        call("ql","web","Chọn sự cố chờ điều phối"),call("web","api","GET /incidents/:id/candidates"),call("api","db","Đọc KTV trong ca, chuyên môn và tải việc"),call("db","api","Danh sách ứng viên",True),call("api","api","scoreCandidates: 4 tiêu chí có trọng số"),call("api","web","200 OK: bảng điểm xếp giảm dần",True),call("web","ql","Hiển thị điểm và thứ hạng",True)]),
    ("m3-02-assign", "M3 · Phân công kỹ thuật viên", "UC-07 / FR-DIS-02", [part("ql","Quản lý","actor"),part("web","Web Admin","boundary"),part("api","IncidentsService"),part("db","PostgreSQL","entity"),part("relay","OutboxRelay")], [
        call("ql","web","Chọn KTV và bấm Phân công"),call("web","api","POST /incidents/:id/assign { staffId }"),call("api","db","BEGIN; FOR UPDATE; kiểm tra trạng thái, KTV trong ca"),call("api","db","Ghi ASSIGNED, version, events, outbox, audit; COMMIT"),call("db","api","Thành công / 409, 422",True),call("api","web","200 OK / lỗi nghiệp vụ",True),call("relay","web","incident.assigned tới KTV và người báo")]),
    ("m3-03-accept", "M3 · Kỹ thuật viên nhận việc", "UC-06a / FR-LIFE-01..04", [part("ktv","Kỹ thuật viên","actor"),part("web","Web PWA (/tech)","boundary"),part("api","IncidentsService"),part("db","PostgreSQL","entity")], [
        call("ktv","web","Bấm Nhận việc"),call("web","api","PATCH /incidents/:id/status { to: ACCEPTED, version }"),call("api","db","FOR UPDATE; kiểm tra checkTransition, version"),call("db","api","Bản ghi / 409 nếu phiên bản cũ",True),call("api","db","Ghi ACCEPTED, version+1, outbox; COMMIT"),call("api","web","200 OK / 409",True),call("web","ktv","Hiển thị đã nhận việc",True)]),
    ("m3-04-start-work", "M3 · Quét QR và bắt đầu xử lý", "UC-06b / FR-LIFE-07", [part("ktv","Kỹ thuật viên","actor"),part("web","Web PWA (/tech)","boundary"),part("api","IncidentsService"),part("db","PostgreSQL","entity")], [
        call("ktv","web","Tới phòng; quét QR phòng hoặc thiết bị"),call("web","api","PATCH /status { to: IN_PROGRESS, version, presence: { qr } }"),call("api","api","verifyPresence: so đúng phòng/thiết bị"),call("api","db","FOR UPDATE; kiểm tra version và trạng thái"),call("db","api","Bản ghi hiện tại",True),call("api","db","Ghi IN_PROGRESS, meta.presence, outbox; COMMIT"),call("api","web","200 OK / 422 WRONG_ROOM / 409",True),call("web","ktv","Hiển thị đang xử lý hoặc lỗi QR",True)]),
    ("m3-05-work-report", "M3 · Báo kết quả xử lý", "UC-06c / FR-LIFE-08", [part("ktv","Kỹ thuật viên","actor"),part("web","Web PWA (/tech)","boundary"),part("api","IncidentsService"),part("db","PostgreSQL","entity")], [
        call("ktv","web","Nhập ghi chú, vật tư, phút làm và ảnh"),call("web","api","PATCH /status { to: AWAITING_CONFIRMATION, version, report }"),call("api","api","checkReport: ghi chú và ảnh bắt buộc"),call("api","db","FOR UPDATE; kiểm tra version"),call("api","db","Ghi work_reports, dừng hạn xử lý, outbox; COMMIT"),call("api","web","200 OK / 422 REPORT_INCOMPLETE",True),call("web","ktv","Hiển thị chờ người báo xác nhận",True)]),
    ("m3-06-confirm", "M3 · Xác nhận hoàn thành", "UC-04 / FR-LIFE-05", [part("u","Người báo đầu","actor"),part("web","Web PWA","boundary"),part("api","IncidentsService"),part("db","PostgreSQL","entity")], [
        call("u","web","Xem báo cáo; chọn Xác nhận"),call("web","api","PATCH /status { to: RESOLVED, version }"),call("api","db","Kiểm tra reporter_id, version; FOR UPDATE"),call("db","api","Hợp lệ / 403 người theo dõi / 409",True),call("api","db","Ghi RESOLVED, resolved_at, outbox, audit; COMMIT"),call("api","web","200 OK / 403 / 409",True),call("web","u","Hiển thị hoàn thành",True)]),
    ("m3-06b-return", "M3 · Trả lại để tiếp tục xử lý", "UC-04 / FR-LIFE-05", [part("u","Người báo đầu","actor"),part("web","Web PWA","boundary"),part("api","IncidentsService"),part("db","PostgreSQL","entity")], [
        call("u","web","Xem báo cáo; chọn Chưa đạt"),call("web","api","PATCH /status { to: IN_PROGRESS, version }"),call("api","db","Kiểm tra reporter_id, version; FOR UPDATE"),call("db","api","Hợp lệ / 403 người theo dõi / 409",True),call("api","db","Ghi IN_PROGRESS, outbox, audit; COMMIT"),call("api","web","200 OK / 403 / 409",True),call("web","u","Hiển thị đang tiếp tục xử lý",True)]),
    ("m3-07-rating", "M3 · Chấm sao sau khi hoàn thành", "UC-04 / FR-LIFE-06", [part("u","Người báo đầu","actor"),part("web","Web PWA","boundary"),part("api","IncidentsService"),part("db","PostgreSQL","entity")], [
        call("u","web","Chọn 1–5 sao"),call("web","api","POST /incidents/:id/rating { stars }"),call("api","db","Kiểm tra RESOLVED và reporter_id"),call("db","api","Hợp lệ / 403 người theo dõi",True),call("api","db","Ghi rating, outbox incident.rated; COMMIT"),call("api","web","200 OK / lỗi nghiệp vụ",True),call("web","u","Hiển thị số sao đã ghi nhận",True)]),
    ("m4-01-deadline-monitor", "M4 · Giám sát hạn và chuyển cấp tự động", "UC-11 / FR-SLA-01..05", [part("relay","OutboxRelay"),part("scheduler","SlaScheduler"),part("queue","BullMQ / Redis"),part("service","SlaService"),part("db","PostgreSQL","entity")], [
        call("relay","scheduler","incident.created / status_changed / reclassified"),call("scheduler","db","Đọc hạn xử lý và trạng thái"),call("db","scheduler","created_at, deadline, status",True),call("scheduler","queue","Đặt mốc nhắc 75%, quá hạn, chuyển cấp +2 giờ"),call("queue","service","Job đến hạn: run(incidentId)"),call("service","db","FOR UPDATE; dueStep(state, now)"),call("db","service","Còn hiệu lực / ON_HOLD",True),call("service","db","Ghi cảnh báo, OVERDUE hoặc bậc chuyển cấp; outbox"),call("service","service","Vòng quét đối soát xử lý khi job bị lỡ")]),
    ("m4-02-manual-escalate", "M4 · Chuyển cấp thủ công", "UC-11d / FR-SLA-08", [part("ql","Quản lý","actor"),part("web","Web Admin","boundary"),part("api","IncidentsService"),part("db","PostgreSQL","entity")], [
        call("ql","web","Nhập lý do và chọn chuyển cấp"),call("web","api","POST /incidents/:id/escalate { reason, expectedLevel }"),call("api","db","FOR UPDATE; đọc escalation_level"),call("db","api","Bậc hiện tại",True),call("api","api","nextEscalationLevel (0→1→2); kiểm tra lý do"),call("api","db","Ghi bậc mới, outbox, audit; COMMIT"),call("api","web","200 OK / 409 khi bậc đã đổi",True),call("web","ql","Hiển thị bậc chuyển cấp mới",True)]),
    ("m5-01-publish-alert", "M5 · Phát cảnh báo khẩn", "UC-09 / FR-ALERT", [part("ql","Quản lý","actor"),part("web","Web Admin","boundary"),part("api","AlertsModule"),part("db","PostgreSQL","entity"),part("relay","OutboxRelay")], [
        call("ql","web","Chọn khu vực, nội dung cảnh báo"),call("web","api","GET /alerts/audience"),call("api","web","Số người nhận dự kiến",True),call("ql","web","Xác nhận phát cảnh báo"),call("web","api","POST /alerts { kind: EMERGENCY, confirm: true } + Idempotency-Key"),call("api","db","Ghi alerts, audience_ids, outbox, audit; COMMIT"),call("api","web","201 Created",True),call("relay","web","Socket.IO alert.emergency tới đúng người nhận")]),
    ("m5-02-alert-response", "M5 · Phản hồi an toàn", "UC-05 / FR-ALERT", [part("u","Người nhận","actor"),part("web","Web PWA","boundary"),part("api","AlertsModule"),part("db","PostgreSQL","entity"),part("ql","Quản lý","actor")], [
        call("u","web","Mở cảnh báo khẩn"),call("web","api","POST /alerts/:id/ack { SEEN }"),call("u","web","Chọn Tôi đã an toàn / Cần hỗ trợ"),call("web","api","POST /alerts/:id/ack { SAFE | HELP }"),call("api","db","Upsert alert_acks; SEEN không ghi đè SAFE/HELP"),call("api","web","200 OK",True),call("ql","api","GET /alerts/:id/stats"),call("api","ql","Số người an toàn / cần hỗ trợ",True)]),
    ("cross-01-event-sync", "Toàn hệ thống · Đồng bộ bù sau mất kết nối", "FR-ALERT-03 / RQ1", [part("web","Web Client","boundary"),part("local","localStorage","entity"),part("gw","EventsGateway"),part("db","PostgreSQL (outbox)","entity"),part("store","Zustand Store","boundary")], [
        call("web","local","Đọc lastEventId"),call("web","gw","connect { auth: token }; emitWithAck('sync', afterId)"),call("gw","db","SELECT outbox_events đã phát, id > afterId LIMIT 500"),call("db","gw","Danh sách sự kiện",True),call("gw","gw","Lọc theo audienceOf(event, user)"),call("gw","web","ack(sự kiện còn thiếu)",True),call("web","local","Cập nhật lastEventId"),call("web","store","applyEvents; làm mới dữ liệu liên quan")]),
]


if len(SPECS) != 20:
    raise RuntimeError(f"Expected 20 atomic sequence specs, found {len(SPECS)}")
# Chương IV: sơ đồ tuần tự bắt đầu ở Ảnh 4.3.
NUMBER = {stem: i for i, (stem, *_rest) in enumerate(SPECS, start=3)}


def _span(first: str, last: str) -> str:
    a, b = NUMBER[first], NUMBER[last]
    return f"Ảnh 4.{a}" if a == b else f"Ảnh 4.{a}–4.{b}"


# Hình tuần tự gộp cũ 4.3..4.11 → các hình tách thao tác thay thế (dùng cho dòng truy vết UC).
OLD_TO_NEW = {
    3: _span("m1-01-login", "m1-03-lock-account"),
    4: _span("cross-01-event-sync", "cross-01-event-sync"),
    5: _span("m2-01-report", "m2-01-report"),
    6: _span("m2-02-ai-classify", "m2-04-edit-classify"),
    7: _span("m3-01-score-candidates", "m3-02-assign"),
    8: _span("m3-03-accept", "m3-05-work-report"),
    9: _span("m3-06-confirm", "m3-07-rating"),
    10: _span("m4-01-deadline-monitor", "m4-02-manual-escalate"),
    11: _span("m5-01-publish-alert", "m5-02-alert-response"),
}
ADDED = len(SPECS) - len(OLD_TO_NEW)


# Kích thước phần đầu lifeline theo tỉ lệ chuẩn của ký hiệu UML (rộng, cao). draw.io vẽ biểu tượng
# lấp đầy ô rộng × size, nên để rộng 100 như seqlayout mặc định thì hình bị kéo bẹt ngang.
PARTICIPANT_BOX = {"umlActor": (22, 40), "umlBoundary": (50, 40), "umlControl": (40, 40), "umlEntity": (40, 40)}


def fix_participant_shapes(graph: etree._Element) -> int:
    """Thu ô lifeline về tỉ lệ chuẩn, giữ nguyên trục giữa; tên đặt ngay dưới biểu tượng."""
    n = 0
    for cell in graph.findall("mxCell"):
        style = cell.get("style") or ""
        kind = next((k for k in PARTICIPANT_BOX if f"participant={k};" in style), None)
        geo = cell.find("mxGeometry")
        if "shape=umlLifeline" not in style or kind is None or geo is None:
            continue
        w, size = PARTICIPANT_BOX[kind]
        old_w = float(geo.get("width"))
        if old_w == w:
            continue
        center = float(geo.get("x")) + old_w / 2
        geo.set("x", f"{center - w / 2:g}")
        geo.set("width", str(w))
        keep = [kv for kv in style.split(";") if kv and kv.split("=")[0] not in
                ("size", "verticalAlign", "spacingTop", "spacingBottom", "whiteSpace", "labelBackgroundColor")]
        keep += [f"size={size}", "verticalAlign=top", f"spacingTop={size - 2}", "whiteSpace=nowrap",
                 "labelBackgroundColor=#ffffff"]
        cell.set("style", ";".join(keep) + ";")
        for child in graph.findall("mxCell"):  # thanh kích hoạt: con của lifeline, toạ độ tương đối
            cg = child.find("mxGeometry")
            if child.get("parent") == cell.get("id") and cg is not None and cg.get("width"):
                cg.set("x", f"{w / 2 - float(cg.get('width')) / 2:g}")
        n += 1
    return n


def fix_existing() -> None:
    """Áp fix_participant_shapes lên các tệp dia-seq-*.drawio đã sinh (giữ các chỉnh tay khác)."""
    for path in sorted(OUT.glob("dia-seq-*.drawio")):
        root = etree.parse(str(path)).getroot()
        graph = root.find("diagram/mxGraphModel/root")
        if graph is not None and fix_participant_shapes(graph):
            path.write_bytes(etree.tostring(root, encoding="utf-8", xml_declaration=True, pretty_print=True))
            print("fixed", path.name)


def main(only: set[str] | None = None) -> None:
    for stem, title, source, participants, messages in SPECS:
        if only and stem not in only:
            continue
        spec = {"title": title, "participants": participants, "messages": messages}
        root = etree.fromstring(seqlayout.layout(spec).encode())
        diagram = root.find("diagram")
        assert diagram is not None
        diagram.set("name", stem)
        model = diagram.find("mxGraphModel")
        assert model is not None
        model.set("background", "#FFFFFF")
        graph = model.find("root")
        assert graph is not None
        for p in participants:
            cell = next(c for c in graph.findall("mxCell") if c.get("id") == p["id"])
            style = cell.get("style", "")
            if p["kind"] == "boundary":
                style += "participant=umlBoundary;"
            elif p["kind"] == "control":
                style += "participant=umlControl;"
            elif p["kind"] == "entity":
                style += "participant=umlEntity;"
            cell.set("style", style + "fontFamily=Times New Roman;fontSize=11;fillColor=#FFFFFF;strokeColor=#111111;")
        for c in graph.iter("mxCell"):  # thông điệp, ghi chú: cũng dùng Times New Roman như thân bài
            if (c.get("value") or "").strip() and "fontFamily=" not in (c.get("style") or ""):
                c.set("style", (c.get("style") or "") + "fontFamily=Times New Roman;")
        title_cell = etree.Element("mxCell", id="report-title", value=f"SƠ ĐỒ TUẦN TỰ — {title.upper()}\n{source}", style="text;html=1;align=center;verticalAlign=middle;fontFamily=Times New Roman;fontSize=13;fontStyle=1;whiteSpace=wrap;fontColor=#111111;", vertex="1", parent="1")
        etree.SubElement(title_cell, "mxGeometry", x="20", y="4", width=str(120 + 200 * (len(participants)-1)), height="36", **{"as":"geometry"})
        graph.insert(2, title_cell)
        fix_participant_shapes(graph)
        path = OUT / f"dia-seq-{stem}.drawio"
        path.write_bytes(etree.tostring(root, encoding="utf-8", xml_declaration=True, pretty_print=True))
        print(path.name, len(messages))


if __name__ == "__main__":
    import sys
    if "--fix-existing" in sys.argv:
        fix_existing()
    else:
        only = {a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--only=")}
        main(only or None)
