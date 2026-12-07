"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ClipboardCheck, LogOut } from "lucide-react";
import { EnsureRole } from "@/components/ensure-role";
import { MobileShell, TechNav } from "@/components/mobile/shell";
import { PriorityBadge, SlaCountdown } from "@/components/incident-bits";
import { PushToggleButton } from "@/components/push-toggle";
import { EmptyState, UnderlineTabs } from "@/components/ui/primitives";
import { apiMode, fetchMaintenance } from "@/lib/api";
import { cn } from "@/lib/cn";
import { roomByCode, userById } from "@/lib/mock-data";
import type { IncidentStatus } from "@/lib/types";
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

export function TechTasks() {
  const router = useRouter();
  const userId = useApp((s) => s.userId);
  const signOut = useApp((s) => s.signOut);
  const all = useApp((s) => s.incidents);
  const [onShift, setOnShift] = useState(true);
  const [tab, setTab] = useState<"open" | "done">("open");
  const session = useApp((s) => s.session);
  const mock = userById(userId);
  // Chế độ API: KTV tạo mới ở màn Tài khoản không có trong dữ liệu giả lập → lấy tên từ phiên
  const name = session?.user.name ?? mock?.name ?? "";
  const me = { name, unit: session?.user.unit ?? mock?.unit ?? "", initials: mock?.initials ?? name.split(" ").slice(-2).map((w) => w[0]).join("").toUpperCase() };

  const mine = all.filter((i) => i.assigneeId === userId);
  const open = mine.filter((i) => i.status !== "RESOLVED");
  const done = mine.filter((i) => i.status === "RESOLVED");
  const soon = open.filter((i) => i.status !== "AWAITING_CONFIRMATION" && i.slaRemainingMin < 60).length;
  const list = tab === "open" ? open : done;
  const { data: maint } = useQuery({
    queryKey: ["maintenance-overview"],
    queryFn: () => fetchMaintenance(),
    enabled: apiMode,
  });
  const maintPlan = maint?.plans[0];
  const maintTasks = maint?.tasks ?? [];
  const maintDone = maintTasks.filter((t) => t.status === "DONE").length;
  const maintActive = maintTasks.find((t) => t.status !== "DONE" && t.status !== "SKIPPED");
  const showMaint = !apiMode || !!maintPlan || maintTasks.length > 0;
  const maintTitle = apiMode ? (maintPlan?.groupName ?? maintActive?.title ?? "Bảo trì định kỳ") : "Bảo trì máy chiếu tầng 3";
  const maintMeta = apiMode
    ? `${maintPlan?.id ?? maintActive?.id ?? "BT"} · Tiến độ ${maintDone}/${maintTasks.length || 1} việc · Checklist KTV`
    : "BT-1210 · Tiến độ 3/14 phòng · Checklist KTV";

  return (
    <MobileShell nav={<TechNav active="tasks" />}>
      <EnsureRole role="TECHNICIAN" />
      <div className="bg-ink px-5 pb-5 pt-4 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-success font-bold">{me?.initials}</div>
          <div className="flex-1">
            <div className="text-base font-bold">{me?.name}</div>
            <div className="text-xs text-[#b8c2d3]">{me?.unit}</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={onShift}
            onClick={() => setOnShift((v) => !v)}
            className={cn("hit-44 relative h-9 rounded-full px-3 text-[12.5px] font-semibold", onShift ? "bg-success-soft text-success-ink" : "bg-white/15 text-white")}
          >
            {onShift ? "● Đang trực" : "○ Ngoài ca"}
          </button>
          <PushToggleButton className="bg-white/10 text-white hover:bg-white/20" />
          <button
            type="button"
            aria-label="Đăng xuất"
            onClick={() => {
              signOut();
              router.push("/");
            }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-white/10 text-white hover:bg-white/20"
          >
            <LogOut className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </div>
        <div className="mt-4 flex gap-2.5">
          {[
            [open.length, "Việc đang mở", ""],
            [soon, "Sắp quá hạn", "text-[#fdba74]"],
            [done.length, "Xong hôm nay", "text-[#86efac]"],
          ].map(([v, l, c]) => (
            <div key={l as string} className="flex-1 rounded-xl bg-white/[.08] p-2.5">
              <div className={cn("text-xl font-bold", c as string)}>{v}</div>
              <div className="text-[11.5px] text-[#b8c2d3]">{l}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="border-b border-line bg-white">
        <UnderlineTabs
          activeColor="success"
          tabs={[
            { id: "open", label: `Đang mở (${open.length})` },
            { id: "done", label: `Đã xong hôm nay (${done.length})` },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      <div className="flex flex-col gap-2.5 p-4">
        {showMaint && (
          <Link
            href="/tech/maintenance"
            className="flex items-center gap-3 rounded-card border border-line bg-white p-3.5 hover:border-line-strong"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-success-soft text-success">
              <ClipboardCheck className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-semibold">{maintTitle}</span>
              <span className="block text-xs text-muted">{maintMeta}</span>
            </span>
          </Link>
        )}
        {list.length === 0 && <EmptyState title={tab === "open" ? "Không còn việc nào" : "Chưa có việc đã xử lý"} hint="Việc mới được phân công sẽ hiện ở đây kèm thông báo realtime." />}
        {list.map((i) => (
          <Link
            key={i.id}
            href={`/tech/${i.id}`}
            className={cn("block rounded-card bg-white p-3.5", i.slaRemainingMin < 60 && i.status !== "AWAITING_CONFIRMATION" && tab === "open" ? "border-2 border-[#fdba74]" : "border border-line")}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted">
                #{i.id} · {roomLabel(i.roomCode)}
              </span>
              <PriorityBadge p={i.priority} />
            </span>
            <span className="mt-1 block text-[14.5px] font-semibold">{i.title}</span>
            <span className="mt-2.5 flex items-center justify-between">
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
    </MobileShell>
  );
}
