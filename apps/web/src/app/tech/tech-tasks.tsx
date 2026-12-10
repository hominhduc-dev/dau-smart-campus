"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bell, ClipboardCheck, Map as MapIcon, MessageCircle, QrCode, TriangleAlert, X } from "lucide-react";
import { EnsureRole } from "@/components/ensure-role";
import { MobileShell, TechNav } from "@/components/mobile/shell";
import { PriorityBadge, SlaCountdown } from "@/components/incident-bits";
import { NotifyPrompt } from "@/components/notify-prompt";
import { Card, EmptyState, UnderlineTabs } from "@/components/ui/primitives";
import { apiMode, fetchMaintenance } from "@/lib/api";
import { cn } from "@/lib/cn";
import { PRIORITY } from "@/lib/labels";
import { roomByCode, userById } from "@/lib/mock-data";
import type { IncidentStatus, Priority } from "@/lib/types";
import { useApp } from "@/lib/store";

/** Nhãn trạng thái theo góc nhìn kỹ thuật viên (TechTasks.dc.html) */
const TECH_STATUS: Partial<Record<IncidentStatus, { label: string; cls: string }>> = {
  ASSIGNED: { label: "Mới phân công", cls: "bg-brand-soft text-brand-ink" },
  ACCEPTED: { label: "Đã nhận việc", cls: "bg-brand-soft text-brand-ink" },
  IN_PROGRESS: { label: "Đang xử lý", cls: "bg-warn-soft text-accent-ink" },
  ON_HOLD: { label: "Tạm hoãn", cls: "bg-[#f1f3f6] text-[#334155]" },
  AWAITING_CONFIRMATION: { label: "Chờ người báo xác nhận", cls: "bg-[#e3f4ee] text-[#065f46]" },
  OVERDUE: { label: "Quá hạn", cls: "bg-danger-soft text-danger-strong" },
  RESOLVED: { label: "Hoàn thành", cls: "bg-success-soft text-success-ink" },
};

const roomLabel = (code: string) => {
  const r = roomByCode(code);
  return r && code.startsWith("P.") ? `${code} · Tầng ${r.floor}` : code;
};

const PRIORITY_FILTERS: { id: "ALL" | Priority; label: string }[] = [
  { id: "ALL", label: "Tất cả" },
  { id: "EMERGENCY", label: PRIORITY.EMERGENCY.label },
  { id: "HIGH", label: PRIORITY.HIGH.label },
  { id: "MEDIUM", label: PRIORITY.MEDIUM.label },
  { id: "LOW", label: PRIORITY.LOW.label },
];

const KTV_TILES = [
  { href: "/tech/maintenance", label: "Bảo trì", Icon: ClipboardCheck, cls: "bg-success-soft text-success" },
  { href: "/scan", label: "Quét QR", Icon: QrCode, cls: "bg-brand-soft text-brand" },
  { href: "/messages", label: "Tin nhắn", Icon: MessageCircle, cls: "bg-brand-soft text-brand" },
  { href: "/map", label: "Bản đồ", Icon: MapIcon, cls: "bg-[#f1f3f6] text-[#334155]" },
];

/** Tên gọi trong lời chào: "Trần Văn B" → "Văn B" */
const callName = (full: string) => {
  const w = full.trim().split(/\s+/).filter(Boolean);
  return w.length >= 3 ? w.slice(-2).join(" ") : (w.at(-1) ?? "");
};

export function TechTasks() {
  const userId = useApp((s) => s.userId);
  const all = useApp((s) => s.incidents);
  const hasUnread = useApp((s) => s.notifications.some((n) => n.unread));
  const alerts = useApp((s) => s.alerts);
  const dismissAlert = useApp((s) => s.dismissAlert);
  const onShift = useApp((s) => s.techOnShift);
  const setOnShift = useApp((s) => s.setTechOnShift);
  const [tab, setTab] = useState<"open" | "done">("open");
  const [priorityFilter, setPriorityFilter] = useState<"ALL" | Priority>("ALL");
  const [demoDismissed, setDemoDismissed] = useState(false);
  const session = useApp((s) => s.session);
  const mock = userById(userId);
  // Chế độ API: KTV tạo mới ở màn Tài khoản không có trong dữ liệu giả lập → lấy tên từ phiên
  const name = session?.user.name ?? mock?.name ?? "";
  const me = { name, unit: session?.user.unit ?? mock?.unit ?? "" };
  const shortName = callName(me.name);
  const greeting = shortName ? `Xin chào, ${shortName}!` : "Xin chào!";

  const live = alerts.find((a) => a.kind !== "EMERGENCY" && !a.resolvedAt && a.myAck === null);
  const notice = apiMode
    ? live
      ? { id: live.id, title: live.title, body: live.body, href: live.incidentId ? `/incidents/${live.incidentId}` : "/notifications" }
      : null
    : demoDismissed
      ? null
      : { id: null as string | null, title: "Tạm ngắt điện khối nhà số 1", body: "Tạm ngắt điện tầng 2–3, 13:00–15:00", href: "/notifications" };

  const mine = all.filter((i) => i.assigneeId === userId);
  const open = mine.filter((i) => i.status !== "RESOLVED");
  const done = mine.filter((i) => i.status === "RESOLVED");
  const soon = open.filter((i) => i.status !== "AWAITING_CONFIRMATION" && i.slaRemainingMin < 60).length;
  const inProgressCount = open.filter((i) => i.status === "IN_PROGRESS" || i.status === "AWAITING_CONFIRMATION").length;
  const urgentWatch = [...open]
    .filter((i) => i.status !== "AWAITING_CONFIRMATION")
    .sort((a, b) => a.slaRemainingMin - b.slaRemainingMin)
    .slice(0, 3);
  const baseList = tab === "open" ? open : done;
  const list = priorityFilter === "ALL" ? baseList : baseList.filter((i) => i.priority === priorityFilter);
  const { data: maint } = useQuery({
    queryKey: ["maintenance-overview"],
    queryFn: () => fetchMaintenance(),
    enabled: apiMode,
  });
  const maintPlan = maint?.plans[0];
  const maintTasks = maint?.tasks ?? [];
  const maintDone = maintTasks.filter((t) => t.status === "DONE").length;
  const maintTotal = apiMode ? Math.max(1, maintTasks.length) : 14;
  const maintDoneCount = apiMode ? maintDone : 3;
  const maintPct = Math.round((maintDoneCount / maintTotal) * 100);
  const maintActive = maintTasks.find((t) => t.status !== "DONE" && t.status !== "SKIPPED");
  const showMaint = !apiMode || !!maintPlan || maintTasks.length > 0;
  const maintTitle = apiMode ? (maintPlan?.groupName ?? maintActive?.title ?? "Bảo trì định kỳ") : "Bảo trì máy chiếu tầng 3";
  const maintMeta = apiMode
    ? `${maintPlan?.id ?? maintActive?.id ?? "BT"} · Tiến độ ${maintDone}/${maintTasks.length || 1} việc · Checklist KTV`
    : "BT-1210 · Tiến độ 3/14 phòng · Checklist KTV";

  return (
    <MobileShell
      nav={<TechNav active="tasks" />}
      web={{ variant: "tech", techActive: "tasks", title: "Việc của tôi", sub: `${me.name}${me.unit ? ` · ${me.unit}` : ""}` }}
    >
      <EnsureRole role="TECHNICIAN" />

      {/* Phần đầu PWA kế thừa từ Trang chủ SV/GV, chỉ giữ chức năng KTV */}
      <div className="flex flex-col gap-4 px-5 pb-4 pt-5 lg:gap-6 lg:px-0 lg:pb-0 lg:pt-0">
        <div className="flex items-center justify-between gap-2 lg:hidden">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width={38} height={38} className="h-[38px] w-[38px] shrink-0 object-contain" />
            <div className="min-w-0 text-base font-bold leading-[1.15] tracking-[-0.01em]">
              <div className="truncate">DAU Smart Campus</div>
              <div className="text-[11px] font-semibold tracking-normal text-success">Kỹ thuật viên</div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={onShift}
              onClick={() => setOnShift(!onShift)}
              className={cn(
                "hit-44 relative h-9 rounded-full border px-2.5 text-[12px] font-semibold",
                onShift ? "border-success/25 bg-success-soft text-success-ink" : "border-line bg-white text-muted",
              )}
            >
              {onShift ? "● Đang trực" : "○ Ngoài ca"}
            </button>
            <Link
              href="/notifications"
              aria-label="Thông báo"
              className="relative flex h-11 w-11 items-center justify-center rounded-control border border-line bg-white"
            >
              <Bell className="h-5 w-5" strokeWidth={1.8} aria-hidden />
              {hasUnread && <span className="absolute right-2.5 top-[9px] h-2 w-2 rounded-full border-2 border-white bg-accent" />}
            </Link>
          </div>
        </div>

        <div className="lg:hidden">
          <h1 className="text-2xl font-bold tracking-[-0.02em]">{greeting}</h1>
          <p className="mt-1 text-sm text-muted">
            {open.length > 0 ? `${open.length} việc đang mở · ${soon} sắp quá hạn` : "Hiện không có việc tồn đọng."}
          </p>
        </div>

        {notice && (
          <div className="flex items-center gap-1.5 rounded-[14px] border border-[#f8d9a8] bg-warn-soft py-2.5 pl-3.5 pr-1.5 lg:py-3 lg:pl-4 lg:pr-2.5">
            <Link
              href={notice.href}
              onClick={() => (notice.id ? dismissAlert(notice.id) : setDemoDismissed(true))}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <TriangleAlert className="h-[22px] w-[22px] shrink-0 text-accent-ink" strokeWidth={1.8} aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-semibold text-[#7c2d12] lg:text-sm">{notice.title}</div>
                <div className="line-clamp-2 text-xs text-accent-ink lg:text-[13px]">{notice.body}</div>
              </div>
              <span className="hidden shrink-0 text-[13px] font-semibold text-accent-ink lg:inline">Xem chi tiết</span>
            </Link>
            <button
              type="button"
              aria-label="Đóng thông báo"
              onClick={() => (notice.id ? dismissAlert(notice.id) : setDemoDismissed(true))}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-accent-ink hover:bg-[#f8d9a8]/60"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        )}

        <NotifyPrompt />

        {/* Thống kê gọn cho mobile PWA */}
        <div className="flex rounded-card border border-line bg-white py-3 text-center lg:hidden">
          {[
            [open.length, "Việc đang mở", "text-ink"],
            [soon, "Sắp quá hạn", soon > 0 ? "text-accent-ink" : "text-ink"],
            [done.length, "Xong hôm nay", "text-success"],
          ].map(([v, l, c], idx) => (
            <div key={l as string} className={cn("flex-1 px-1", idx === 1 && "border-x border-line")}>
              <div className={cn("text-lg font-bold tabular-nums", c as string)}>{v}</div>
              <div className="text-[11px] text-muted">{l}</div>
            </div>
          ))}
        </div>

        {/* Lối tắt chỉ dành cho KTV trên mobile */}
        <div className="grid grid-cols-4 gap-2 lg:hidden">
          {KTV_TILES.map(({ href, label, Icon, cls }) => (
            <Link
              key={label}
              href={href}
              className="flex h-[78px] flex-col items-center justify-center gap-1.5 rounded-card border border-line bg-white px-1 text-[12px] font-medium"
            >
              <span className={cn("flex h-9 w-9 items-center justify-center rounded-control", cls)}>
                <Icon className="h-[19px] w-[19px]" strokeWidth={1.8} aria-hidden />
              </span>
              {label}
            </Link>
          ))}
        </div>
      </div>

      {/* Dải KPI bản web (≥ 1024 px) */}
      <div className="hidden lg:grid lg:grid-cols-4 lg:gap-4">
        <Card className="p-4">
          <div className="text-xs font-medium text-muted">Việc đang mở</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-ink">{open.length}</div>
          <div className="mt-1 text-[11.5px] text-muted">Đang phân công cho bạn</div>
        </Card>
        <Card className={cn("p-4", soon > 0 && "border-[#fdba74] bg-warn-soft/50")}>
          <div className="text-xs font-medium text-muted">Sắp quá hạn</div>
          <div className={cn("mt-1 text-2xl font-bold tabular-nums", soon > 0 ? "text-accent-ink" : "text-ink")}>{soon}</div>
          <div className="mt-1 text-[11.5px] text-muted">Còn dưới 60 phút SLA</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-muted">Đang xử lý / Chờ xác nhận</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-ink">{inProgressCount}</div>
          <div className="mt-1 text-[11.5px] text-muted">Đã có mặt hoặc chờ nghiệm thu</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-muted">Hoàn thành hôm nay</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-success">{done.length}</div>
          <div className="mt-1 text-[11.5px] text-muted">Người báo đã xác nhận</div>
        </Card>
      </div>

      <div className="flex flex-1 flex-col lg:mt-6 lg:grid lg:flex-none lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6">
        <div className="min-w-0">
          <div className="border-b border-line bg-white lg:flex lg:flex-wrap lg:items-center lg:justify-between lg:gap-3 lg:rounded-card lg:border lg:px-4">
            <UnderlineTabs
              activeColor="success"
              tabs={[
                { id: "open", label: `Đang mở (${open.length})` },
                { id: "done", label: `Đã xong hôm nay (${done.length})` },
              ]}
              value={tab}
              onChange={setTab}
            />
            <div className="hidden items-center gap-1.5 py-2 lg:flex" role="group" aria-label="Lọc theo mức ưu tiên">
              {PRIORITY_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={priorityFilter === f.id}
                  onClick={() => setPriorityFilter(f.id)}
                  className={cn(
                    "min-h-8 rounded-full border px-3 text-xs font-medium transition-colors",
                    priorityFilter === f.id ? "border-success bg-success-soft font-semibold text-success-ink" : "border-line bg-white text-muted hover:bg-canvas",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 p-4 lg:grid lg:grid-cols-2 lg:gap-4 lg:px-0 lg:pt-4">
            {list.length === 0 && (
              <div className="lg:col-span-2">
                <EmptyState
                  title={tab === "open" ? "Không còn việc nào" : "Chưa có việc đã xử lý"}
                  hint={priorityFilter !== "ALL" ? "Thử chọn lại bộ lọc tất cả mức ưu tiên." : "Việc mới được phân công sẽ hiện ở đây kèm thông báo realtime."}
                />
              </div>
            )}
            {list.map((i) => (
              <Link
                key={i.id}
                href={`/tech/${i.id}`}
                className={cn(
                  "block rounded-card bg-white p-3.5 transition-colors hover:border-line-strong lg:p-4",
                  i.slaRemainingMin < 60 && i.status !== "AWAITING_CONFIRMATION" && tab === "open" ? "border-2 border-[#fdba74]" : "border border-line",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted">
                    #{i.id} · {roomLabel(i.roomCode)}
                  </span>
                  <PriorityBadge p={i.priority} />
                </span>
                <span className="mt-1 block text-[14.5px] font-semibold">{i.title}</span>
                <span className="mt-1 hidden line-clamp-1 text-xs text-muted lg:block">{i.description}</span>
                <span className="mt-2.5 flex items-center justify-between gap-2">
                  <span className={cn("rounded-full px-[9px] py-[3px] text-[11.5px] font-semibold", TECH_STATUS[i.status]?.cls ?? "bg-[#f1f3f6] text-[#334155]")}>
                    {i.status === "RESOLVED" ? `Hoàn thành${i.rating ? ` · ${i.rating}★` : ""}` : (TECH_STATUS[i.status]?.label ?? i.status)}
                  </span>
                  {i.status === "RESOLVED" ? (
                    <span className="text-[12.5px] text-muted">Xong {i.history.at(-1)?.at}</span>
                  ) : i.status === "AWAITING_CONFIRMATION" ? (
                    <span className="text-[12.5px] text-muted">Đã xong {i.history.at(-1)?.at}</span>
                  ) : (
                    <SlaCountdown minutes={i.slaRemainingMin} className="text-[12.5px]" />
                  )}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Cột phụ bản web (≥ 1024 px): bảo trì định kỳ, theo dõi SLA và lối tắt */}
        <aside className="hidden lg:sticky lg:top-6 lg:flex lg:flex-col lg:gap-4">
          {showMaint && (
            <Card className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-success-soft text-success">
                    <ClipboardCheck className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <div className="text-xs font-medium text-muted">Bảo trì định kỳ</div>
                    <div className="text-[14px] font-bold">{maintTitle}</div>
                  </div>
                </div>
              </div>
              <p className="mt-2 text-xs text-muted">{maintMeta}</p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-canvas">
                <div className="h-full rounded-full bg-success" style={{ width: `${maintPct}%` }} />
              </div>
              <Link
                href="/tech/maintenance"
                className="mt-3 flex min-h-10 items-center justify-center gap-1.5 rounded-control border border-line bg-canvas text-[13px] font-semibold text-ink hover:bg-line/40"
              >
                Mở checklist bảo trì
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Card>
          )}

          <Card className="p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14.5px] font-bold">Theo dõi hạn SLA</h2>
              <span className="text-xs text-muted">Ưu tiên gấp</span>
            </div>
            {urgentWatch.length === 0 ? (
              <p className="mt-2 text-xs text-muted">Không có việc nào đang chạy đồng hồ SLA.</p>
            ) : (
              <ul className="mt-2.5 divide-y divide-line">
                {urgentWatch.map((i) => (
                  <li key={i.id}>
                    <Link href={`/tech/${i.id}`} className="flex items-center justify-between gap-2 py-2.5 text-[13px] hover:text-success">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">
                          #{i.id} · {i.roomCode}
                        </span>
                        <span className="block truncate text-xs text-muted">{i.title}</span>
                      </span>
                      <SlaCountdown minutes={i.slaRemainingMin} className="shrink-0 text-xs" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="text-[14.5px] font-bold">Lối tắt thao tác</h2>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {[
                { href: "/scan", label: "Quét QR", Icon: QrCode },
                { href: "/messages", label: "Tin nhắn", Icon: MessageCircle },
                { href: "/map", label: "Sơ đồ", Icon: MapIcon },
                { href: "/notifications", label: "Thông báo", Icon: Bell },
              ].map(({ href, label, Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex min-h-11 items-center gap-2 rounded-control border border-line bg-canvas px-3 text-[13px] font-medium text-ink hover:border-line-strong"
                >
                  <Icon className="h-4 w-4 shrink-0 text-success" aria-hidden />
                  {label}
                </Link>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </MobileShell>
  );
}
