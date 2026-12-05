"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { BLOCKS, FLOORS, blockAt } from "@/lib/floorplan";
import { PRIORITY } from "@/lib/labels";
import { ROOMS } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

/** Phòng đang có lớp (giả lập lịch học) */
const IN_CLASS = new Set(["3:P.302", "3:P.304", "3:P.306", "3:P.305", "2:P.204", "4:P.402", "6:P.608", "5:P.508", "7:P.704"]);

/**
 * Sơ đồ mặt bằng dọc: cổng chính ở mép trái.
 * Lật theo trục dọc để khi đi từ cổng vào, Hội trường P.101 nằm bên tay trái (nửa trên).
 */
export function FloorPlan() {
  const incidents = useApp((s) => s.incidents);
  const [floor, setFloor] = useState(3);
  const [sel, setSel] = useState<string>("P.302");

  const incidentAt = useMemo(() => {
    const m = new Map<string, (typeof incidents)[number]>();
    for (const i of incidents) {
      if (i.status === "RESOLVED") continue;
      for (const [f, fl] of Object.entries(FLOORS)) {
        const names = [...fl.top, ...fl.bot, ...(fl.extra ?? [])].map((c) => c[0]);
        if (names.includes(i.roomCode)) m.set(`${f}:${i.roomCode}`, i);
      }
    }
    return m;
  }, [incidents]);

  const d = FLOORS[floor];
  const cols: [keyof typeof d, number, number][] = d.extra
    ? [["top", 0, 34], ["bot", 42, 76], ["extra", 79, 100]]
    : [["top", 0, 44], ["bot", 56, 100]];
  const corr = d.extra ? { left: "34%", width: "8%" } : { left: "44%", width: "12%" };

  let entryY = 56.5;
  let selInfo: { name: string; where: string } | null = null;
  const cells: React.ReactNode[] = [];

  for (const [key, x0, x1] of cols) {
    let y = 0;
    for (const [name, h] of d[key] ?? []) {
      const y0 = y;
      y += h;
      if (name === "#G") continue;
      const real = name.startsWith("#H:") ? name.slice(3) : name;
      if (name.startsWith("#H:")) entryY = 100 - (y0 + h / 2);
      const k = `${floor}:${name}`;
      const inc = incidentAt.get(k);
      const clickable = !["#S", "#L", "#C"].includes(name);
      const isSel = clickable && real === sel;
      if (isSel) {
        selInfo = {
          name: real,
          where: `Tầng ${floor} · ${key === "extra" ? "Khu xưởng phía sau" : blockAt(y0 + h / 2).full} · ${key === "top" ? "dãy phía cổng" : key === "bot" ? "dãy phía sau" : ""}`.replace(/ · $/, ""),
        };
      }
      const style = {
        left: `calc(${x0}% + 2px)`,
        width: `calc(${x1 - x0}% - 4px)`,
        top: `calc(${100 - y0 - h}% + 1px)`,
        height: `calc(${h}% - 2px)`,
      };
      const look =
        name === "#S"
          ? "stair-pattern border border-[#9fb1d1]"
          : name === "#L"
            ? "bg-[#cbd5e1] text-[8px] text-[#334155]"
            : name === "#C"
              ? "border border-l-0 border-line-strong bg-[#eef1f4]"
              : name.startsWith("#H:")
                ? "border border-dashed border-[#e5c07b] bg-[#fef9e7] text-[#854d0e]"
                : isSel
                  ? "border border-brand bg-brand text-white"
                  : inc
                    ? "border-[1.5px] border-[#f87171] bg-danger-soft text-danger-strong"
                    : IN_CLASS.has(k)
                      ? "border border-[#93c5fd] bg-brand-soft text-brand-ink"
                      : name === "WC"
                        ? "border border-line-strong bg-[#f1f3f6] text-muted"
                        : /^P\.\d/.test(name)
                          ? "border border-line-strong bg-white text-ink"
                          : "border border-line-strong bg-[#eef1f4] text-[#334155]";
      cells.push(
        <button
          key={`${key}-${y0}`}
          type="button"
          disabled={!clickable}
          aria-label={name === "#S" ? "Cầu thang" : name === "#L" ? "Thang máy" : real}
          aria-pressed={isSel || undefined}
          onClick={() => setSel(real)}
          style={style}
          className={cn(
            "absolute flex items-center justify-center overflow-hidden rounded-[3px] px-0.5 text-center text-[9.5px] font-semibold leading-[1.1]",
            clickable ? "cursor-pointer" : "cursor-default",
            look,
          )}
        >
          {name === "#S" || name === "#C" ? "" : name === "#L" ? "TM" : real}
        </button>,
      );
    }
  }

  const info = selInfo as { name: string; where: string } | null;
  const selInc = info ? incidentAt.get(`${floor}:${info.name}`) : undefined;
  const selRoom = info ? ROOMS.find((r) => r.code === info.name) : undefined;
  const alertFloors = new Set([...incidentAt.keys()].map((k) => Number(k.split(":")[0])));

  return (
    <MobileShell>
      <PageHeader back="/home" title="Sơ đồ mặt bằng" subtitle="Toà nhà chính · 566 Núi Thành · 8 tầng" />
      <div className="flex flex-1 flex-col px-4 pt-2.5">
        <div role="tablist" aria-label="Chọn tầng" className="flex gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <button
              key={n}
              type="button"
              role="tab"
              aria-selected={n === floor}
              onClick={() => {
                setFloor(n);
                setSel("");
              }}
              className={cn(
                "relative h-[38px] flex-1 rounded-[10px] border text-[12.5px] font-semibold",
                n === floor ? "border-ink bg-ink text-white" : "border-line-strong bg-white",
              )}
            >
              T{n}
              {alertFloors.has(n) && <span className="absolute right-1 top-1 h-[7px] w-[7px] rounded-full bg-[#dc2626]" aria-label="Có sự cố" />}
            </button>
          ))}
        </div>

        <div className="my-2 flex flex-wrap gap-x-2.5 gap-y-1 text-[10.5px] text-[#334155]">
          {[
            ["border border-line-strong bg-white", "Phòng học"],
            ["border border-[#93c5fd] bg-brand-soft", "Đang có lớp"],
            ["border border-[#f87171] bg-danger-soft", "Có sự cố"],
            ["border border-line-strong bg-[#eef1f4]", "Khoa / phòng ban"],
            ["stair-pattern", "Cầu thang · TM"],
          ].map(([c, l]) => (
            <span key={l} className="inline-flex items-center gap-1">
              <span className={cn("inline-block h-2.5 w-2.5 rounded-[2px]", c)} />
              {l}
            </span>
          ))}
        </div>

        <div className="flex h-[486px] gap-1">
          <div className="relative w-5 shrink-0 rounded-md bg-[#e2e8f0]">
            <div className="absolute inset-0 flex rotate-180 items-center justify-center text-[10px] font-semibold text-[#334155] [writing-mode:vertical-rl]">
              Cổng chính · Núi Thành
            </div>
            <div
              className="absolute left-3 h-0 w-0 border-y-8 border-l-[12px] border-y-transparent border-l-accent"
              style={{ top: `calc(${entryY}% - 8px)` }}
            />
          </div>
          <div className="relative flex-1 overflow-hidden rounded-lg border-[1.5px] border-[#94a3b8] bg-white">
            <div className="absolute inset-y-0 border-x border-dashed border-line-strong bg-[#f8fafc]" style={corr} />
            {cells}
          </div>
          <div className="relative w-5 shrink-0">
            {BLOCKS.map((b) => (
              <div
                key={b.label}
                className="absolute inset-x-0 flex items-center justify-center rounded text-[9.5px] font-bold [writing-mode:vertical-rl]"
                style={{ top: `calc(${100 - b.to}% + 1px)`, height: `calc(${b.to - b.from}% - 2px)`, background: b.bg, color: b.fg }}
              >
                {b.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 mt-2 flex flex-col gap-2 rounded-t-[20px] bg-white px-5 pb-6 pt-3 shadow-[0_-6px_20px_rgba(14,23,38,.08)]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11.5px] text-muted">{info?.where ?? `Tầng ${floor}`}</div>
            <h2 className="text-lg font-bold">{info?.name ?? "Chọn một phòng trên sơ đồ"}</h2>
          </div>
          {info && (
            <span
              className={cn(
                "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                selInc ? "bg-danger-soft text-danger-strong" : IN_CLASS.has(`${floor}:${info.name}`) ? "bg-brand-soft text-brand-ink" : "bg-success-soft text-success-ink",
              )}
            >
              {selInc ? `Sự cố · ${PRIORITY[selInc.priority].label}` : IN_CLASS.has(`${floor}:${info.name}`) ? "Đang có lớp" : "Bình thường"}
            </span>
          )}
        </div>
        {info && (
          <div className="flex gap-2">
            {selInc ? (
              <Link href={`/incidents/${selInc.id}`} className={buttonVariants({ variant: "danger", className: "flex-1" })}>
                Xem sự cố
              </Link>
            ) : (
              <Link href={selRoom ? `/report/${selRoom.slug}` : "/scan"} className={buttonVariants({ className: "flex-1" })}>
                Báo sự cố tại đây
              </Link>
            )}
            {selRoom && (
              <Link href={`/rooms/${selRoom.slug}`} className={buttonVariants({ variant: "outline", className: "flex-1" })}>
                Thông tin phòng
              </Link>
            )}
          </div>
        )}
      </div>
    </MobileShell>
  );
}
