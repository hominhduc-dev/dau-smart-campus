"use client";

import Link from "next/link";
import { useState } from "react";
import { EnsureRole } from "@/components/ensure-role";
import { MobileShell, TechNav } from "@/components/mobile/shell";
import { PriorityBadge, SlaCountdown, StatusBadge } from "@/components/incident-bits";
import { EmptyState, UnderlineTabs } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { userById } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

export function TechTasks() {
  const userId = useApp((s) => s.userId);
  const all = useApp((s) => s.incidents);
  const [onShift, setOnShift] = useState(true);
  const [tab, setTab] = useState<"open" | "done">("open");
  const me = userById(userId);

  const mine = all.filter((i) => i.assigneeId === userId);
  const open = mine.filter((i) => !["RESOLVED", "AWAITING_CONFIRMATION"].includes(i.status));
  const done = mine.filter((i) => ["RESOLVED", "AWAITING_CONFIRMATION"].includes(i.status));
  const soon = open.filter((i) => i.slaRemainingMin < 60).length;
  const list = tab === "open" ? open : done;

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
            className={cn("h-9 rounded-full px-3 text-[12.5px] font-semibold", onShift ? "bg-success-soft text-success-ink" : "bg-white/15 text-white")}
          >
            {onShift ? "● Đang trực" : "○ Ngoài ca"}
          </button>
        </div>
        <div className="mt-4 flex gap-2.5">
          {[
            [open.length, "Việc đang mở", ""],
            [soon, "Sắp quá hạn", "text-[#fdba74]"],
            [done.length, "Đã xử lý", "text-[#86efac]"],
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
            { id: "done", label: `Đã xử lý (${done.length})` },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      <div className="flex flex-col gap-2.5 p-4">
        {list.length === 0 && <EmptyState title={tab === "open" ? "Không còn việc nào" : "Chưa có việc đã xử lý"} hint="Việc mới được phân công sẽ hiện ở đây kèm thông báo realtime." />}
        {list.map((i) => (
          <Link
            key={i.id}
            href={`/tech/${i.id}`}
            className={cn("block rounded-card bg-white p-3.5", i.slaRemainingMin < 60 && tab === "open" ? "border-2 border-[#fdba74]" : "border border-line")}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted">
                #{i.id} · {i.roomCode}
              </span>
              <PriorityBadge p={i.priority} />
            </span>
            <span className="mt-1 block text-[14.5px] font-semibold">{i.title}</span>
            <span className="mt-2.5 flex items-center justify-between">
              <StatusBadge s={i.status} />
              {tab === "open" ? <SlaCountdown minutes={i.slaRemainingMin} className="text-[12.5px]" /> : <span className="text-xs text-muted">{i.history.at(-1)?.at}</span>}
            </span>
          </Link>
        ))}
      </div>
    </MobileShell>
  );
}
