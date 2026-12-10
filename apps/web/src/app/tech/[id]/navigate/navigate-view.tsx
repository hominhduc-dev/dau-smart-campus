"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, TriangleAlert } from "lucide-react";
import { EnsureRole } from "@/components/ensure-role";
import { MobileShell } from "@/components/mobile/shell";
import { SlaCountdown } from "@/components/incident-bits";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { FLOORS, routeToRoom } from "@/lib/floorplan";
import { roomByCode } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

export function NavigateView({ id }: { id: string }) {
  const incident = useApp((s) => s.incidents.find((i) => i.id === id));
  const [byStairs, setByStairs] = useState(false);

  if (!incident) {
    return (
      <MobileShell web={{ variant: "tech", techActive: "tasks", title: "Dẫn đường", back: "/tech", backLabel: "Việc của tôi" }}>
        <div className="p-4">
          <EmptyState title={`Không có công việc #${id}`} />
        </div>
      </MobileShell>
    );
  }

  const room = roomByCode(incident.roomCode);
  const route = routeToRoom(incident.roomCode, byStairs);
  const floor = route?.floor ?? room?.floor ?? 3;
  const fData = FLOORS[floor] ?? FLOORS[3];
  const cols: [keyof typeof fData, number, number][] = fData.extra
    ? [["top", 0, 34], ["bot", 42, 76], ["extra", 79, 100]]
    : [["top", 0, 44], ["bot", 56, 100]];
  const corr = fData.extra ? { left: "34%", width: "8%" } : { left: "44%", width: "12%" };

  const cells: React.ReactNode[] = [];
  let wc = 0;
  for (const [key, x0, x1] of cols) {
    let y = 0;
    for (const [name, h] of fData[key] ?? []) {
      const y0 = y;
      y += h;
      if (name === "#G") continue;
      const real = name.startsWith("#H:") ? name.slice(3) : name === "WC" ? `WC ${floor}.${++wc}` : name;
      const isTarget = real === incident.roomCode;
      const isLift = !byStairs && floor > 1 && name === "#L";
      const isStair = (byStairs || floor === 1) && name === "#S";
      const isEquipStart = floor === 1 && real === "Thiết bị";
      const isStart = isEquipStart || isLift || isStair;
      const label = name === "#S" ? "CT" : name === "#C" ? "" : name === "#L" ? "TM" : name === "WC" ? "WC" : real;

      cells.push(
        <div
          key={`${key}-${y0}-${real}`}
          style={{
            left: `calc(${x0}% + 1.5px)`,
            width: `calc(${x1 - x0}% - 3px)`,
            bottom: `calc(${y0}% + 1.5px)`,
            height: `calc(${h}% - 3px)`,
          }}
          className={cn(
            "absolute flex items-center justify-center rounded-[5px] border px-0.5 text-center text-[8.5px] leading-tight",
            isTarget
              ? "z-10 border-2 border-accent bg-accent font-bold text-white shadow-xs"
              : isStart
                ? "border-success bg-success-soft font-bold text-success-ink"
                : name === "#S" || name === "#C"
                  ? "stair-pattern border-line"
                  : name === "#L" || name.startsWith("#H:")
                    ? "border-line bg-brand-soft/60 font-semibold text-brand-ink"
                    : "border-line bg-white text-muted",
          )}
        >
          <span className="truncate">{label}</span>
        </div>,
      );
    }
  }

  const svgPoints = route ? route.waypoints.map(([x, y]) => `${x},${y}`).join(" ") : "";

  return (
    <MobileShell
      className="bg-canvas"
      web={{
        variant: "tech",
        techActive: "tasks",
        title: `Dẫn đường tới ${incident.roomCode}`,
        sub: `${route?.block ?? room?.block ?? "Khối nhà số 1"} · Tầng ${floor} · #${incident.id}`,
        back: `/tech/${incident.id}`,
        backLabel: `Công việc #${incident.id}`,
      }}
    >
      <EnsureRole role="TECHNICIAN" />
      <div className="relative flex flex-1 flex-col justify-between p-4 lg:grid lg:flex-none lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-6 lg:p-0">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 rounded-full border border-line bg-white px-2 py-1.5 shadow-xs lg:hidden">
            <Link
              href={`/tech/${incident.id}`}
              aria-label="Quay lại"
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-canvas"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </Link>
            <div className="min-w-0 flex-1 pr-3 text-sm font-bold">
              Tới {incident.roomCode} · {route?.block ?? room?.block ?? "Khối nhà số 1"}, tầng {floor}
            </div>
          </div>

          {room?.inClass && (
            <div className="flex items-start gap-2.5 rounded-card border border-[#f8d9a8] bg-warn-soft p-3 text-xs leading-relaxed text-accent-ink">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>
                <b>{incident.roomCode}</b> đang có lịch: {room.inClass.title} ({room.inClass.time}).
              </span>
            </div>
          )}

          <Card className="p-3 lg:p-5">
            <div className="mb-2 flex items-center justify-between text-[11.5px] text-muted">
              <span>Sơ đồ thực tế tầng {floor} · 566 Núi Thành</span>
              <span className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-success" /> Xuất phát
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-accent" /> Đích
                </span>
              </span>
            </div>
            <div className="relative h-[300px] w-full overflow-hidden rounded-control border border-line bg-canvas/70 lg:h-[520px]">
              <div
                style={corr}
                className="absolute inset-y-0 border-x border-dashed border-line-strong bg-white/50"
                aria-hidden
              />
              {cells}
              {route && (
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-20 h-full w-full" aria-hidden>
                  <polyline
                    points={svgPoints}
                    fill="none"
                    stroke="var(--color-success)"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="1.8 2.6"
                  />
                  <circle cx={route.startPt.x} cy={route.startPt.y} r="2.6" fill="var(--color-success)" stroke="#fff" strokeWidth="0.9" />
                  <circle cx={route.endPt.x} cy={route.endPt.y} r="2.8" fill="var(--color-accent)" stroke="#fff" strokeWidth="0.9" />
                </svg>
              )}
            </div>
          </Card>
        </div>

        <Card className="mt-3 flex flex-col gap-3 rounded-[22px] p-4 shadow-[0_-4px_20px_rgba(14,23,38,.08)] lg:sticky lg:top-6 lg:mt-0 lg:rounded-card lg:p-5 lg:shadow-none">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="text-xl font-bold tabular-nums">
                {route ? `${route.minutes} phút · ${route.distanceMeters} m` : "Đang tính lộ trình"}
              </div>
              <div className="text-xs text-muted">
                #{incident.id} · {incident.title}
              </div>
            </div>
            <SlaCountdown minutes={incident.slaRemainingMin} deadlineAt={incident.slaDeadlineAt} className="text-xs" />
          </div>

          {route && (
            <ol className="flex flex-col gap-2">
              {route.steps.map((s, idx) => (
                <li key={s} className="flex items-center gap-2.5 text-[13px]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success-soft text-xs font-bold text-success-ink">
                    {idx + 1}
                  </span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          )}

          <div className="flex gap-2.5 pt-1">
            <Button variant="outline" size="lg" className="flex-1" onClick={() => setByStairs((v) => !v)}>
              {byStairs ? "Đi thang máy" : "Đi thang bộ"}
            </Button>
            <Link href={`/tech/${incident.id}`} className={buttonVariants({ variant: "success", size: "lg", className: "flex-1" })}>
              Tôi đã tới nơi
            </Link>
          </div>
        </Card>
      </div>
    </MobileShell>
  );
}
