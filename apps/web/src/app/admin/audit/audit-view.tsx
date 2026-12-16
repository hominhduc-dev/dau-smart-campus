"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Download } from "lucide-react";
import { MobileTabs } from "@/components/admin/mobile-tabs";
import { AdminShell } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { api, apiMode, clockSec, type ApiAuditRow, type ApiDomainEvent } from "@/lib/api";
import { cn } from "@/lib/cn";

type Tone = "danger" | "brand" | "warn" | "violet" | "neutral" | "accent" | "success";
const LOG: { at: string; who: string; via: string; act: string; tone: Tone; obj: string; diff: string }[] = [
  { at: "14:32:08", who: "Phòng Quản trị", via: "Web · 10.0.2.14", act: "Phát cảnh báo khẩn", tone: "danger", obj: "ALERT-0042", diff: "scope: XUONG_DK_2 · recipients: 240" },
  { at: "14:25:41", who: "Hệ thống", via: "Worker · notification", act: "Thông báo đổi phòng", tone: "brand", obj: "SC-0128", diff: "class: 23KT2 · room: P.302 → P.308" },
  { at: "14:18:02", who: "Trần Văn B", via: "PWA · quét QR", act: "Cập nhật trạng thái", tone: "warn", obj: "SC-0128", diff: "status: ACCEPTED → IN_PROGRESS" },
  { at: "14:07:15", who: "Phòng Quản trị", via: "Web", act: "Phân công", tone: "violet", obj: "SC-0128", diff: "assignee: null → staff_017 (score 0,86)" },
  { at: "14:06:33", who: "Hệ thống AI", via: "Worker · ai-queue", act: "Phân loại AI", tone: "violet", obj: "SC-0128", diff: "category: AV · priority: HIGH · conf: 0,91" },
  { at: "14:06:30", who: "Hệ thống", via: "Bộ theo dõi hạn", act: "Lên lịch hạn xử lý", tone: "neutral", obj: "SC-0128", diff: "deadline: 18:06 · jobs: 75% · 100% · +2h" },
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

/** Tên hành động trong audit_logs → nhãn + màu */
const ACTION: Record<string, [string, Tone]> = {
  "incident.create": ["Tạo báo cáo", "accent"],
  "incident.assign": ["Phân công", "violet"],
  "incident.status_change": ["Cập nhật trạng thái", "warn"],
  "incident.rate": ["Đánh giá", "success"],
  "incident.classification_confirm": ["Xác nhận phân loại", "violet"],
  "incident.reclassify": ["Sửa phân loại", "violet"],
  "ai.classify": ["AI phân loại", "violet"],
  "sla.warn": ["Nhắc sắp hết hạn", "warn"],
  "sla.breach": ["Quá hạn xử lý", "danger"],
  "sla.escalate": ["Chuyển cấp", "danger"],
  "incident.escalate": ["Chuyển cấp thủ công", "danger"],
  "incident.merge_duplicate": ["Gộp báo cáo trùng", "violet"],
  "sla.update": ["Sửa cấu hình hạn xử lý", "neutral"],
  "category.update": ["Sửa danh mục sự cố", "neutral"],
  "user.create": ["Thêm tài khoản", "success"],
  "user.lock": ["Khoá tài khoản", "danger"],
  "user.unlock": ["Mở khoá tài khoản", "neutral"],
  "alert.send": ["Gửi thông báo", "success"],
  "alert.emergency": ["Phát cảnh báo khẩn", "danger"],
  "alert.resolve": ["Kết thúc cảnh báo", "neutral"],
  "alert.help": ["Cần hỗ trợ", "danger"],
  "equipment.create": ["Thêm thiết bị", "brand"],
  "equipment.update": ["Sửa thiết bị", "brand"],
};
const val = (v: unknown) => (v === null || v === undefined ? "null" : typeof v === "object" ? JSON.stringify(v) : String(v));
/** {"status":["NEW","ASSIGNED"],"photos":2} → "status: NEW → ASSIGNED · photos: 2" */
const fmtDiff = (d: Record<string, unknown> | null) =>
  d ? Object.entries(d).map(([k, v]) => `${k}: ${Array.isArray(v) && v.length === 2 ? `${val(v[0])} → ${val(v[1])}` : val(v)}`).join(" · ") : "—";
/** Kết quả KTV báo kèm đổi trạng thái (FR-LIFE-08) → nhãn riêng */
const REPORT_ACT: Record<string, [string, Tone]> = { FIXED: ["Báo đã khắc phục", "success"], ON_HOLD: ["Tạm hoãn", "warn"], RETURNED: ["Trả việc", "accent"] };
const toRow = (r: ApiAuditRow) => {
  const outcome = (r.diff?.report as { outcome?: string } | undefined)?.outcome;
  const [act, tone] = (outcome && REPORT_ACT[outcome]) || ACTION[r.action] || [r.action, "neutral" as Tone];
  const system = r.actorId === null;
  const via = system
    ? `Worker · ${r.actorLabel === "SLA engine" ? "Bộ theo dõi hạn" : r.actorLabel === "AI phân loại" ? r.actorLabel : "hệ thống"}`
    : r.diff?.presence
      ? "PWA · quét QR"
      : "Web / PWA";
  return { key: String(r.id), at: clockSec(r.at), who: r.actorLabel, via, act, tone, obj: r.objectId, diff: fmtDiff(r.diff) };
};

/** Tải các dòng đang hiển thị thành CSV (UTF-8 có BOM để Excel đọc đúng tiếng Việt) */
function exportCsv(rows: { at: string; who: string; via: string; act: string; obj: string; diff: string }[]) {
  const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
  const lines = [["Thời gian", "Người thực hiện", "Nguồn", "Hành động", "Đối tượng", "Thay đổi"], ...rows.map((r) => [r.at, r.who, r.via, r.act, r.obj, r.diff])];
  const blob = new Blob(["\ufeff" + lines.map((l) => l.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "nhat-ky-he-thong.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

export function AuditView() {
  const [q, setQ] = useState("");
  const [mobileTab, setMobileTab] = useState<"logs" | "events">("logs");
  // Chế độ API: GET /audit-logs?q=… – tìm phía server trong toàn bộ nhật ký
  const live = useQuery({
    queryKey: ["audit", q],
    queryFn: () => api<ApiAuditRow[]>(`/audit-logs?limit=100${q ? `&q=${encodeURIComponent(q)}` : ""}`),
    enabled: apiMode,
    refetchInterval: 10_000,
  });
  // Luồng domain event của sự cố có sự kiện gần nhất
  const events = useQuery({
    queryKey: ["domain-events"],
    queryFn: () => api<{ aggregateId: string | null; events: ApiDomainEvent[] }>("/audit-logs/events"),
    enabled: apiMode,
    refetchInterval: 10_000,
  });
  const focus = events.data?.aggregateId ?? "—";
  const rows = apiMode
    ? (live.data ?? []).map(toRow)
    : LOG.map((r, i) => ({ ...r, key: `demo-${i}` })).filter((r) => !q || `${r.who} ${r.act} ${r.obj} ${r.diff}`.toLowerCase().includes(q.toLowerCase()));
  const chain: [string, string][] = apiMode ? (events.data?.events ?? []).map((e) => [e.type, clockSec(e.createdAt).slice(0, 8)]) : EVENTS;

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
            className="h-11 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-white px-3 text-[13px] sm:w-[260px] sm:flex-none"
          />
          <Button variant="outline" className="h-11 shrink-0" onClick={() => exportCsv(rows)}>
            <Download size={16} aria-hidden />
            Xuất CSV
          </Button>
        </>
      }
    >
      <MobileTabs
        value={mobileTab}
        onChange={setMobileTab}
        tabs={[
          { key: "logs", label: "Nhật ký", badge: rows.length },
          { key: "events", label: "Luồng sự kiện", badge: chain.length },
        ]}
      />

      <div className="flex flex-wrap items-start gap-4">
        <section className={cn("min-w-0 flex-[3_1_600px] rounded-card border border-line bg-white p-2", mobileTab !== "logs" && "hidden lg:block")}>
          {rows.length ? (
            <>
              <div className="divide-y divide-[#eef1f4] px-2 md:hidden">
                {rows.map((r) => (
                  <div key={r.key} className="flex flex-col gap-1.5 py-3 first:pt-1 last:pb-1">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={r.tone} pill={false}>
                        {r.act}
                      </Badge>
                      <span className="font-mono text-xs tabular-nums text-muted">{r.at}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-[13px]">
                      <b>{r.who}</b>
                      <span className="text-xs text-muted">· {r.via}</span>
                      <span className="ml-auto font-mono text-xs font-semibold text-brand">{r.obj}</span>
                    </div>
                    <div className="break-words rounded-lg bg-canvas px-2.5 py-1.5 font-mono text-[11.5px] text-[#334155]">{r.diff}</div>
                  </div>
                ))}
              </div>
              <div className="hidden md:block">
                <Table head={["Thời gian", "Người thực hiện", "Hành động", "Đối tượng", "Thay đổi"]}>
                  {rows.map((r) => (
                    <tr key={r.key}>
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
              </div>
            </>
          ) : (
            <EmptyState title="Không có bản ghi phù hợp" hint="Thử tìm theo mã sự cố, ví dụ SC-0128." />
          )}
        </section>

        <aside className={cn("flex min-w-0 flex-[1_1_300px] flex-col gap-2 rounded-card bg-ink p-5 text-white", mobileTab !== "events" && "hidden lg:flex")}>
          <h2 className="text-[15px] font-bold">Domain events · luồng #{apiMode ? focus : "SC-0128"}</h2>
          <p className="mb-1.5 text-xs leading-relaxed text-[#9aa6b8]">
            Sự kiện được ghi vào bảng outbox cùng transaction, sau đó phát qua BullMQ và Socket.IO để các module tự đồng bộ.
          </p>
          <ol className="flex flex-col gap-1.5">
            {chain.map(([e, t], k) => {
              const alert = e.startsWith("alert.");
              return (
                <li
                  key={e + k}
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
