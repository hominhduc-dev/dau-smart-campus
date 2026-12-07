#!/usr/bin/env python3
"""Generate the per-table data dictionary from apps/api/src/db/schema.ts (markdown)."""
import pathlib
import re

SCHEMA = str(pathlib.Path(__file__).resolve().parents[2] / "apps/api/src/db/schema.ts")

ENUM_FUNCS = {
    "roleEnum": "role", "priorityEnum": "priority", "statusEnum": "incident_status", "categoryEnum": "category_code",
    "equipmentStatusEnum": "equipment_status", "aiSourceEnum": "ai_source", "messageKindEnum": "message_kind",
    "alertKindEnum": "alert_kind", "alertLevelEnum": "alert_level", "workOutcomeEnum": "work_outcome",
    "ackStatusEnum": "ack_status", "bookingStatusEnum": "booking_status", "bookingTargetTypeEnum": "booking_target_type",
    "maintKindEnum": "maint_kind", "maintTaskStatusEnum": "maint_task_status", "eventTypeEnum": "event_type",
    "eventRegStatusEnum": "event_reg_status", "attendanceRecordStatusEnum": "attendance_record_status",
    "lostFoundKindEnum": "lost_found_kind", "lostFoundStatusEnum": "lost_found_status",
}
BASE = {"text": "text", "integer": "integer", "serial": "serial", "bigserial": "bigserial", "boolean": "boolean",
        "doublePrecision": "double precision", "jsonb": "jsonb", "timestamp": "timestamptz"}

DESC = {
    "users.id": "Mã tài khoản (khóa chính dạng chuỗi)",
    "users.email": "Email trường dùng để đăng nhập",
    "users.password_hash": "Mật khẩu đã băm bcrypt (không bao giờ trả ra API)",
    "users.name": "Họ tên hiển thị",
    "users.role": "Vai trò: STUDENT, LECTURER, TECHNICIAN, MANAGER",
    "users.unit": "Đơn vị: lớp, khoa, tổ kỹ thuật hoặc phòng ban",
    "users.active": "Trạng thái tài khoản; false = đã khóa, có hiệu lực ngay",
    "users.created_at": "Thời điểm tạo tài khoản",
    "staff.user_id": "Tài khoản KTV tương ứng (quan hệ 1–1 với users)",
    "staff.team": "Tổ chuyên môn",
    "staff.skills": "Mức thành thạo 0..1 theo danh mục, ví dụ {\"AV\": 1, \"IT\": 0,5}",
    "staff.capacity": "Số việc mở tối đa dùng để chuẩn hóa tải",
    "staff.floor": "Tầng trực (tính thành phần khoảng cách)",
    "staff.speed": "Chỉ số tốc độ xử lý lịch sử 0..1",
    "staff.on_shift": "KTV đang trong ca (chỉ KTV trong ca được chấm điểm)",
    "rooms.code": "Mã phòng theo sơ đồ thật (P.302, WC 2.1…)",
    "rooms.slug": "Định danh ngắn nằm trong mã QR đã in (bất biến)",
    "rooms.floor": "Tầng 1–8",
    "rooms.block": "Khối nhà",
    "rooms.side": "Dãy phòng",
    "rooms.kind": "Loại phòng (phòng học, phòng chức năng, nhà vệ sinh…)",
    "rooms.capacity": "Sức chứa (nếu có)",
    "equipment.code": "Mã thiết bị TB-<SLUG>-NN, giữ nguyên khi chuyển phòng",
    "equipment.name": "Tên thiết bị",
    "equipment.room_code": "Phòng đặt thiết bị",
    "equipment.status": "Trạng thái OK / BROKEN / MAINTENANCE",
    "categories.code": "Mã danh mục sự cố (7 giá trị cố định)",
    "categories.name": "Tên danh mục",
    "categories.team": "Tổ phụ trách",
    "categories.default_priority": "Mức ưu tiên mặc định khi phân loại theo luật",
    "categories.keywords": "Từ khóa cho luật phân loại dự phòng",
    "sla_policies.priority": "Mức ưu tiên",
    "sla_policies.minutes": "Thời hạn xử lý (phút)",
    "app_settings.key": "Khóa cấu hình, ví dụ sla.business_hours",
    "app_settings.value": "Giá trị cấu hình",
    "app_settings.updated_at": "Thời điểm cập nhật",
    "incidents.id": "Mã sự cố hiển thị SC-xxxx",
    "incidents.seq": "Số thứ tự sinh mã SC-xxxx",
    "incidents.title": "Tiêu đề ngắn",
    "incidents.description": "Mô tả của người báo",
    "incidents.room_code": "Phòng xảy ra sự cố",
    "incidents.equipment_code": "Thiết bị liên quan (nếu báo từ QR thiết bị)",
    "incidents.reporter_id": "Người báo đầu",
    "incidents.assignee_id": "KTV được giao (null khi chưa phân công)",
    "incidents.category": "Danh mục sự cố",
    "incidents.priority": "Mức ưu tiên",
    "incidents.status": "Trạng thái vòng đời (8 giá trị)",
    "incidents.ai_source": "Nguồn phân loại LLM / RULE_FALLBACK / MANUAL",
    "incidents.ai_confidence": "Độ tin cậy của phân loại",
    "incidents.ai_note": "Ghi chú điều phối từ bộ phân loại",
    "incidents.ai_hint": "Gợi ý xử lý cho KTV",
    "incidents.classification_reviewed_at": "Thời điểm quản lý duyệt phân loại; khác null thì AI không ghi đè",
    "incidents.classification_reviewed_by": "Người duyệt phân loại",
    "incidents.duplicates": "Số báo cáo trùng đã gộp",
    "incidents.follower_ids": "Người báo trùng đã gộp (xem, trao đổi, nhận realtime)",
    "incidents.photos": "Số ảnh đính kèm",
    "incidents.sla_deadline": "Hạn xử lý",
    "incidents.rating": "Đánh giá 1–5 sao của người báo đầu",
    "incidents.sla_paused_at": "Thời điểm tạm dừng hạn xử lý (ON_HOLD)",
    "incidents.sla_warned_at": "Thời điểm đã nhắc mốc 75 %",
    "incidents.escalation_level": "Bậc chuyển cấp 0 / 1 / 2",
    "incidents.created_at": "Thời điểm tạo",
    "incidents.updated_at": "Thời điểm cập nhật gần nhất",
    "incidents.resolved_at": "Thời điểm hoàn thành",
    "incidents.version": "Khóa lạc quan, tăng mỗi lần đổi trạng thái/phân công",
    "incident_status_events.id": "Khóa chính tự tăng",
    "incident_status_events.incident_id": "Sự cố",
    "incident_status_events.from": "Trạng thái trước (null khi tạo)",
    "incident_status_events.to": "Trạng thái sau",
    "incident_status_events.actor_id": "Người/tác nhân thực hiện (null với Bộ giám sát hạn xử lý)",
    "incident_status_events.actor_label": "Nhãn hiển thị của tác nhân",
    "incident_status_events.note": "Ghi chú / lý do",
    "incident_status_events.meta": "Chứng cứ kèm theo, ví dụ presence QR",
    "incident_status_events.at": "Thời điểm chuyển",
    "work_reports.id": "Khóa chính tự tăng",
    "work_reports.incident_id": "Sự cố",
    "work_reports.technician_id": "KTV báo cáo",
    "work_reports.outcome": "FIXED / ON_HOLD / RETURNED",
    "work_reports.note": "Ghi chú hoặc lý do (≥ 5 ký tự)",
    "work_reports.materials": "Danh sách vật tư [{name, qty}]",
    "work_reports.photos": "Số ảnh sau xử lý",
    "work_reports.work_min": "Thời gian làm (phút)",
    "work_reports.created_at": "Thời điểm báo cáo",
    "messages.id": "Khóa chính tự tăng",
    "messages.incident_id": "Sự cố của luồng trao đổi",
    "messages.kind": "USER / SYSTEM / SUGGESTION",
    "messages.author_id": "Người gửi (null với tin hệ thống)",
    "messages.text": "Nội dung",
    "messages.at": "Thời điểm gửi",
    "idempotency_keys.key": "Giá trị header Idempotency-Key",
    "idempotency_keys.user_id": "Người dùng sở hữu khóa",
    "idempotency_keys.scope": "Phạm vi: incident.create, alert.create, equipment.create…",
    "idempotency_keys.resource_id": "Tài nguyên đã tạo/gộp ứng với khóa",
    "idempotency_keys.created_at": "Thời điểm ghi khóa",
    "outbox_events.id": "Khóa chính tự tăng, cũng là lastEventId phía client",
    "outbox_events.type": "Loại sự kiện miền (31 loại)",
    "outbox_events.aggregate_id": "Mã đối tượng gốc (liên kết logic)",
    "outbox_events.payload": "Dữ liệu sự kiện",
    "outbox_events.created_at": "Thời điểm ghi trong transaction nghiệp vụ",
    "outbox_events.published_at": "Thời điểm relay đã phát; null = chưa phát",
    "outbox_events.attempts": "Số lần relay thử phát",
    "outbox_events.last_error": "Lỗi phát gần nhất",
    "alerts.id": "Mã thông báo ALERT-xxxx",
    "alerts.seq": "Số thứ tự sinh mã",
    "alerts.kind": "CAMPUS / FACULTY / CLASS / AREA / PERSONAL / EMERGENCY",
    "alerts.level": "CRITICAL / WARNING / INFO",
    "alerts.area": "Khu vực hiển thị",
    "alerts.title": "Tiêu đề",
    "alerts.body": "Nội dung",
    "alerts.incident_id": "Sự cố nguồn (nếu có)",
    "alerts.require_ack": "Yêu cầu người nhận phản hồi an toàn",
    "alerts.recipients": "Số người nhận",
    "alerts.audience_ids": "Danh sách người nhận; null = mọi người",
    "alerts.target": "Tiêu chí chọn người nhận {zone, unit, userId}",
    "alerts.created_by": "Người tạo",
    "alerts.confirmed_by": "Người có thẩm quyền xác nhận (bắt buộc với EMERGENCY)",
    "alerts.created_at": "Thời điểm phát",
    "alerts.resolved_at": "Thời điểm kết thúc cảnh báo",
    "alert_acks.alert_id": "Thông báo",
    "alert_acks.user_id": "Người nhận",
    "alert_acks.status": "SEEN / SAFE / HELP (SEEN không ghi đè SAFE/HELP)",
    "alert_acks.at": "Thời điểm phản hồi",
    "audit_logs.id": "Khóa chính tự tăng",
    "audit_logs.actor_id": "Người thực hiện",
    "audit_logs.actor_label": "Nhãn hiển thị người thực hiện",
    "audit_logs.action": "Hành động, ví dụ incident.create",
    "audit_logs.object_type": "Loại đối tượng",
    "audit_logs.object_id": "Mã đối tượng (liên kết logic)",
    "audit_logs.diff": "Nội dung thay đổi",
    "audit_logs.at": "Thời điểm ghi",
    "incidents.photo_urls": "Đường dẫn ảnh hiện trường đã tải lên (tối đa 10)",
    "work_reports.photo_urls": "Đường dẫn ảnh sau xử lý đã tải lên",
    "push_subscriptions.id": "Khóa chính tự tăng",
    "push_subscriptions.user_id": "Tài khoản sở hữu thiết bị",
    "push_subscriptions.endpoint": "Endpoint dịch vụ đẩy của trình duyệt",
    "push_subscriptions.p256dh": "Khóa công khai ECDH của trình duyệt",
    "push_subscriptions.auth": "Khóa xác thực của đăng ký",
    "push_subscriptions.user_agent": "Trình duyệt đã đăng ký (tối đa 300 ký tự)",
    "push_subscriptions.created_at": "Thời điểm đăng ký",
    "bookings.id": "Mã đơn đặt BK-xxxx",
    "bookings.seq": "Số thứ tự sinh mã",
    "bookings.target_type": "Đặt phòng (ROOM) hay thiết bị (EQUIPMENT)",
    "bookings.room_code": "Phòng được đặt",
    "bookings.equipment_code": "Thiết bị được đặt",
    "bookings.requester_id": "Người gửi yêu cầu",
    "bookings.date": "Ngày sử dụng (YYYY-MM-DD)",
    "bookings.start_min": "Giờ bắt đầu tính theo phút trong ngày",
    "bookings.end_min": "Giờ kết thúc tính theo phút trong ngày",
    "bookings.purpose": "Mục đích sử dụng",
    "bookings.attendees": "Số người tham dự",
    "bookings.via": "Kênh tạo đơn (Web, trợ lý…)",
    "bookings.status": "PENDING / APPROVED / REJECTED / CANCELLED",
    "bookings.reviewed_by": "Quản lý duyệt hoặc từ chối",
    "bookings.reject_reason": "Lý do từ chối",
    "bookings.created_at": "Thời điểm gửi",
    "bookings.updated_at": "Thời điểm cập nhật gần nhất",
    "maintenance_plans.id": "Mã kế hoạch",
    "maintenance_plans.group_name": "Nhóm thiết bị được bảo trì",
    "maintenance_plans.kind": "Loại bảo trì: điện, lạnh, nghe nhìn, PCCC, CNTT",
    "maintenance_plans.device_count": "Số thiết bị trong nhóm",
    "maintenance_plans.cycle_days": "Chu kỳ bảo trì (ngày)",
    "maintenance_plans.cycle_label": "Nhãn chu kỳ hiển thị",
    "maintenance_plans.next_date": "Ngày bảo trì kế tiếp",
    "maintenance_plans.assignee_team": "Tổ phụ trách",
    "maintenance_plans.progress_pct": "Tiến độ chu kỳ hiện tại (%)",
    "maintenance_plans.created_at": "Thời điểm tạo",
    "maintenance_tasks.id": "Mã công việc",
    "maintenance_tasks.seq": "Số thứ tự sinh mã",
    "maintenance_tasks.plan_id": "Kế hoạch sinh ra công việc (null khi tạo lẻ)",
    "maintenance_tasks.title": "Tên công việc",
    "maintenance_tasks.kind": "Loại bảo trì",
    "maintenance_tasks.scheduled_date": "Ngày thực hiện",
    "maintenance_tasks.scheduled_time": "Giờ thực hiện",
    "maintenance_tasks.assignee_team": "Tổ phụ trách",
    "maintenance_tasks.room_code": "Phòng liên quan",
    "maintenance_tasks.equipment_code": "Thiết bị liên quan",
    "maintenance_tasks.status": "SCHEDULED / IN_PROGRESS / DONE / SKIPPED",
    "maintenance_tasks.source": "Nguồn tạo: MANUAL hoặc gợi ý từ lịch sử sự cố",
    "maintenance_tasks.notes": "Ghi chú",
    "maintenance_tasks.completed_at": "Thời điểm hoàn thành",
    "maintenance_tasks.created_at": "Thời điểm tạo",
    "events.id": "Mã sự kiện",
    "events.slug": "Định danh dùng trong đường dẫn",
    "events.type": "Workshop / Triển lãm / Hội thảo / Cuộc thi",
    "events.org": "Đơn vị tổ chức",
    "events.title": "Tên sự kiện",
    "events.event_date": "Ngày diễn ra",
    "events.time_label": "Khung giờ hiển thị",
    "events.place": "Địa điểm",
    "events.place_note": "Ghi chú địa điểm",
    "events.capacity": "Sức chứa; vượt thì vào danh sách chờ",
    "events.description": "Mô tả",
    "events.status": "Trạng thái mở đăng ký",
    "events.ai_summary": "Tóm tắt ngắn hiển thị trên thẻ sự kiện",
    "events.created_by": "Người tạo",
    "events.created_at": "Thời điểm tạo",
    "event_registrations.event_id": "Sự kiện",
    "event_registrations.user_id": "Người đăng ký",
    "event_registrations.status": "REGISTERED / WAITLIST / CHECKED_IN / CANCELLED",
    "event_registrations.checked_in_at": "Thời điểm soát vé",
    "event_registrations.rating": "Đánh giá sau sự kiện",
    "event_registrations.feedback": "Góp ý sau sự kiện",
    "event_registrations.created_at": "Thời điểm đăng ký",
    "attendance_sessions.id": "Mã buổi điểm danh",
    "attendance_sessions.seq": "Số thứ tự sinh mã",
    "attendance_sessions.subject": "Môn học",
    "attendance_sessions.room_code": "Phòng học",
    "attendance_sessions.lecturer_id": "Giảng viên mở buổi",
    "attendance_sessions.session_date": "Ngày học",
    "attendance_sessions.time_label": "Khung giờ hiển thị",
    "attendance_sessions.total_students": "Sĩ số lớp",
    "attendance_sessions.require_gps": "Có yêu cầu vị trí GPS khi điểm danh",
    "attendance_sessions.anchor_lat": "Vĩ độ neo của phòng (mặc định tọa độ khuôn viên)",
    "attendance_sessions.anchor_lng": "Kinh độ neo của phòng (mặc định tọa độ khuôn viên)",
    "attendance_sessions.radius_m": "Bán kính cho phép khi xác minh GPS (mét, 10–2 000)",
    "attendance_sessions.secret": "Khóa ký mã QR HMAC-SHA256 (128 bit ngẫu nhiên)",
    "attendance_sessions.active": "Buổi đang mở điểm danh",
    "attendance_sessions.ended_at": "Thời điểm kết thúc buổi",
    "attendance_sessions.created_at": "Thời điểm mở buổi",
    "attendance_records.session_id": "Buổi điểm danh",
    "attendance_records.student_id": "Sinh viên",
    "attendance_records.status": "PRESENT / LATE / ABSENT / EXCUSED",
    "attendance_records.via": "Cách điểm danh: QR hoặc thủ công",
    "attendance_records.lat": "Vĩ độ thiết bị lúc điểm danh",
    "attendance_records.lng": "Kinh độ thiết bị lúc điểm danh",
    "attendance_records.distance_m": "Khoảng cách Haversine tới tọa độ neo (mét)",
    "attendance_records.checked_in_at": "Thời điểm điểm danh",
    "lost_found_items.id": "Mã tin",
    "lost_found_items.seq": "Số thứ tự sinh mã",
    "lost_found_items.kind": "FOUND (nhặt được) / SEEKING (đang tìm)",
    "lost_found_items.title": "Tên đồ vật",
    "lost_found_items.place": "Nơi nhặt được hoặc nơi mất",
    "lost_found_items.description": "Mô tả",
    "lost_found_items.status": "KEEPING / SEEKING / RETURNED",
    "lost_found_items.reporter_id": "Người đăng tin",
    "lost_found_items.resolved_by": "Người xác nhận đã trả",
    "lost_found_items.created_at": "Thời điểm đăng",
    "lost_found_items.resolved_at": "Thời điểm trả",
    "device_loans.id": "Khóa chính tự tăng",
    "device_loans.room": "Phòng sử dụng (văn bản tự do)",
    "device_loans.receive_at": "Thời điểm nhận thiết bị",
    "device_loans.return_at": "Thời điểm trả thiết bị",
    "device_loans.items": "Danh sách thiết bị mượn [{name, qty}]",
    "device_loans.requester_name": "Tên người mượn (văn bản tự do)",
    "device_loans.status": "Trạng thái phiếu",
    "device_loans.created_at": "Thời điểm tạo phiếu",
}


def parse():
    src = open(SCHEMA, encoding="utf-8").read()
    tables = []
    for m in re.finditer(r'export const (\w+) = pgTable\(\s*"(\w+)",\s*\{(.*?)\n\s*\}(,\s*\(t\) => \[(.*?)\],?)?\s*\);', src, re.S):
        tname = m.group(2)
        body = m.group(3)
        extra = m.group(5) or ""
        cols = []
        chunks = re.split(r'\n(?=\s{2,6}\w+: )', "\n" + body)
        for ch in chunks:
            ch = ch.strip()
            if not ch:
                continue
            ch_nc = re.sub(r'/\*\*.*?\*/', '', ch, flags=re.S).strip()
            cm = re.match(r'(\w+): (\w+)\((?:"(\w+)")?', ch_nc)
            if not cm:
                continue
            fn, colname = cm.group(2), cm.group(3)
            if fn == "createdAt":
                col = {"name": "created_at", "type": "timestamptz", "flags": ["NOT NULL", "DEFAULT now()"], "pk": False, "fk": ""}
                cols.append(col)
                continue
            typ = ENUM_FUNCS.get(fn) and f"enum {ENUM_FUNCS[fn]}" or BASE.get(fn, fn)
            if ".array()" in ch_nc:
                typ += "[]"
            flags, pk, fk = [], False, ""
            if ".primaryKey()" in ch_nc:
                pk = True
            if ".notNull()" in ch_nc and not pk:
                flags.append("NOT NULL")
            if ".unique()" in ch_nc:
                flags.append("UNIQUE")
            dm = re.search(r'\.default\((.*?)\)(?=\.|,|$)', ch_nc)
            if ".defaultNow()" in ch_nc:
                flags.append("DEFAULT now()")
            elif dm:
                dv = dm.group(1).replace("sql`'{}'::text[]`", "'{}'").replace('"', "")
                flags.append(f"DEFAULT {dv}")
            rm = re.search(r'references\(\(\) => (\w+)\.(\w+)(, \{ onDelete: "([\w ]+)" \})?', ch_nc)
            if rm:
                fk = f"{camel_to_table(rm.group(1))}.{camel_to_snake(rm.group(2))}" + (f" (ON DELETE {rm.group(4).upper()})" if rm.group(4) else "")
            cols.append({"name": colname, "type": typ, "flags": flags, "pk": pk, "fk": fk})
        cpk = re.search(r'primaryKey\(\{ columns: \[(.*?)\] \}\)', extra)
        if cpk:
            names = [camel_to_snake(x.strip().replace("t.", "")) for x in cpk.group(1).split(",")]
            for c in cols:
                if c["name"] in names:
                    c["pk"] = True
                    c["flags"] = [f for f in c["flags"] if f != "NOT NULL"]
        idx = re.findall(r'index\("(\w+)"\)\.on\((.*?)\)', extra)
        idx = [(n, ", ".join(camel_to_snake(x.strip().replace("t.", "")) for x in on.split(","))) for n, on in idx]
        tables.append({"name": tname, "cols": cols, "indexes": idx})
    return tables


TABLE_VARS = {"users": "users", "staff": "staff", "rooms": "rooms", "equipment": "equipment", "categories": "categories",
              "slaPolicies": "sla_policies", "appSettings": "app_settings", "incidents": "incidents",
              "incidentStatusEvents": "incident_status_events", "workReports": "work_reports", "messages": "messages",
              "idempotencyKeys": "idempotency_keys", "outboxEvents": "outbox_events", "alerts": "alerts", "alertAcks": "alert_acks",
              "auditLogs": "audit_logs", "maintenancePlans": "maintenance_plans", "events": "events",
              "attendanceSessions": "attendance_sessions"}


def camel_to_table(v):
    return TABLE_VARS.get(v, v)


def camel_to_snake(v):
    return re.sub(r'(?<!^)(?=[A-Z])', '_', v).lower()


def table_md(t):
    rows = ["| STT | Cột | Kiểu dữ liệu | Khóa | Ràng buộc | Ý nghĩa |", "| :-: | --- | --- | :-: | --- | --- |"]
    for i, c in enumerate(t["cols"], 1):
        key = "PK" if c["pk"] else ""
        if c["fk"]:
            key = (key + ", FK") if key else "FK"
        cons = ", ".join(c["flags"])
        if c["fk"]:
            cons = (cons + "; " if cons else "") + f"→ `{c['fk']}`"
        desc = DESC.get(f"{t['name']}.{c['name']}", "")
        rows.append(f"| {i} | `{c['name']}` | `{c['type']}` | {key} | {cons} | {desc} |")
    return "\n".join(rows)


def relational_line(t):
    parts = []
    for c in t["cols"]:
        n = c["name"]
        if c["pk"] and c["fk"]:
            parts.append(f"***{n}***#")
        elif c["pk"]:
            parts.append(f"**{n}**")
        elif c["fk"]:
            parts.append(f"*{n}*#")
        else:
            parts.append(n)
    return f"- `{t['name']}` (" + ", ".join(parts) + ")"


if __name__ == "__main__":
    ts = parse()
    print(len(ts), [t["name"] for t in ts])
    print(sum(len(t["cols"]) for t in ts), "columns")
    print(sum(len(t["indexes"]) for t in ts), "indexes", [i for t in ts for i in t["indexes"]])
    missing = [f"{t['name']}.{c['name']}" for t in ts for c in t["cols"] if f"{t['name']}.{c['name']}" not in DESC]
    print("missing desc", missing)
    print(table_md(ts[7])[:1500])
    for t in ts:
        print(relational_line(t))
