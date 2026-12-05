"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { AdminShell } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

type Tone = "danger" | "brand" | "warn" | "violet" | "neutral" | "accent" | "success";
const LOG: { at: string; who: string; via: string; act: string; tone: Tone; obj: string; diff: string }[] = [
  { at: "14:32:08", who: "Phòng Quản trị", via: "Web · 10.0.2.14", act: "Phát cảnh báo khẩn", tone: "danger", obj: "ALERT-0042", diff: "scope: XUONG_DK_2 · recipients: 240" },
  { at: "14:25:41", who: "Hệ thống", via: "Worker · notification", act: "Thông báo đổi phòng", tone: "brand", obj: "SC-0128", diff: "class: 23KT2 · room: P.302 → P.308" },
  { at: "14:18:02", who: "Trần Văn B", via: "PWA · quét QR", act: "Cập nhật trạng thái", tone: "warn", obj: "SC-0128", diff: "status: ACCEPTED → IN_PROGRESS" },
  { at: "14:07:15", who: "Phòng Quản trị", via: "Web", act: "Phân công", tone: "violet", obj: "SC-0128", diff: "assignee: null → staff_017 (score 0,86)" },
  { at: "14:06:33", who: "Hệ thống AI", via: "Worker · ai-queue", act: "Phân loại AI", tone: "violet", obj: "SC-0128", diff: "category: AV · priority: HIGH · conf: 0,91" },
  { at: "14:06:30", who: "Hệ thống", via: "SLA engine", act: "Lên lịch SLA", tone: "neutral", obj: "SC-0128", diff: "deadline: 18:06 · jobs: 75% · 100% · +2h" },
  { at: "14:06:12", who: "Nguyễn Minh Anh", via: "PWA · Android", act: "Tạo báo cáo", tone: "accent", obj: "SC-0128", diff: "equipment: TB-P302-01 · photos: 2" },
  { at: "13:52:40", who: "TS. Đỗ Thanh Tùng", via: "PWA · iOS", act: "Tạo báo cáo", tone: "accent", obj: "SC-0127", diff: "room: P.203 · photos: 1" },
  { at: "09:02:10", who: "Phòng Quản trị", via: "Web", act: "Đổi quyền", tone: "neutral", obj: "ROLE-STAFF", diff: "dashboard.view: none → limited" },
  { at: "08:00:00", who: "Phòng Quản trị", via: "Web", act: "Gửi thông báo khu vực", tone: "success", obj: "NOTI-0815", diff: "scope: KHOI_1_T2_3 · recipients: 860" },
];

const EVENTS: [string, string][] = [
  ["incident.created", "14:06:12"],
  ["outbox.persisted", "14:06:12"],
  ["sla.scheduled", "14:06:30"],
  ["incident.classified", "14:06:33"],
  ["chat.thread.opened", "14:06:34"],
  ["incident.assigned", "14:07:15"],
  ["notification.sent", "14:07:16"],
  ["staff.checked_in", "14:18:02"],
  ["class.room_changed", "14:25:41"],
  ["alert.emergency.broadcast", "14:32:08"],
];

export function AuditView() {
  const [q, setQ] = useState("");
  const rows = LOG.filter((r) => !q || `${r.who} ${r.act} ${r.obj} ${r.diff}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <AdminShell
      active="audit"
      title="Nhật ký hệ thống"
      subtitle="Audit trail mọi thay đổi dữ liệu · lưu 365 ngày"
      actions={
        <>
          <label htmlFor="aq" className="sr-only">
            Tìm trong nhật ký
          </label>
          <input
            id="aq"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm người dùng, đối tượng, mã…"
            className="h-11 w-[260px] max-w-full rounded-[10px] border border-line-strong bg-white px-3 text-[13px]"
          />
          <Button variant="outline">
            <Download size={16} aria-hidden />
            Xuất CSV
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-start gap-4">
        <section className="min-w-0 flex-[3_1_600px] rounded-card border border-line bg-white p-2">
          {rows.length ? (
            <Table head={["Thời gian", "Người thực hiện", "Hành động", "Đối tượng", "Thay đổi"]}>
              {rows.map((r) => (
                <tr key={r.at + r.obj}>
                  <Td className="whitespace-nowrap font-mono text-xs tabular-nums">{r.at}</Td>
                  <Td className="whitespace-nowrap">
                    <b>{r.who}</b>
                    <div className="text-[11.5px] text-muted">{r.via}</div>
                  </Td>
                  <Td>
                    <Badge tone={r.tone} pill={false}>
                      {r.act}
                    </Badge>
                  </Td>
                  <Td className="whitespace-nowrap font-mono text-xs">{r.obj}</Td>
                  <Td className="font-mono text-xs text-[#334155]">{r.diff}</Td>
                </tr>
              ))}
            </Table>
          ) : (
            <EmptyState title="Không có bản ghi phù hợp" hint="Thử tìm theo mã sự cố, ví dụ SC-0128." />
          )}
        </section>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-2 rounded-card bg-ink p-5 text-white">
          <h2 className="text-[15px] font-bold">Domain events · luồng #SC-0128</h2>
          <p className="mb-1.5 text-xs leading-relaxed text-[#9aa6b8]">
            Sự kiện được ghi vào bảng outbox cùng transaction, sau đó phát qua BullMQ và Socket.IO để các module tự đồng bộ.
          </p>
          <ol className="flex flex-col gap-1.5">
            {EVENTS.map(([e, t]) => {
              const alert = e.startsWith("alert.");
              return (
                <li
                  key={e}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-lg px-3 py-2 font-mono text-xs",
                    alert ? "bg-danger/40" : "bg-white/[.06]",
                  )}
                >
                  <span>{e}</span>
                  <span className={alert ? "text-[#fecaca]" : "text-[#9aa6b8]"}>{t}</span>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </AdminShell>
  );
}
