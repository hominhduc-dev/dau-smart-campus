"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Download, Printer, Plus } from "lucide-react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { FLOORS, isRoomCell, locate } from "@/lib/floorplan";
import { EQUIPMENT, roomByCode } from "@/lib/mock-data";

/** Danh sách phòng mỗi tầng, lấy từ sơ đồ mặt bằng (bỏ WC, cầu thang…) */
const FLOOR_ROOMS: Record<number, string[]> = Object.fromEntries(
  Object.entries(FLOORS).map(([f, fl]) => [
    Number(f),
    [...fl.top, ...fl.bot, ...(fl.extra ?? [])].map(([n]) => n).filter((n) => isRoomCell(n) && n !== "WC"),
  ]),
);
const TOTAL_ROOMS = Object.values(FLOOR_ROOMS).reduce((s, r) => s + r.length, 0);

const slugOf = (code: string) =>
  code
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Thiết bị mẫu cho phòng chưa có dữ liệu chi tiết */
function equipmentFor(code: string) {
  const real = EQUIPMENT.filter((e) => e.roomCode === code);
  const id = slugOf(code).toUpperCase().replace(/-/g, "");
  const base = [
    { code: `TB-${id}-01`, name: "Máy chiếu Epson EB-X51", status: "OK" as const, failures90d: 0 },
    { code: `TB-${id}-02`, name: "Điều hoà Daikin 2 HP", status: "OK" as const, failures90d: 1 },
    { code: `TB-${id}-03`, name: "Loa trợ giảng", status: "OK" as const, failures90d: 0 },
    { code: `TB-${id}-04`, name: "Bộ đèn LED trần (12)", status: "OK" as const, failures90d: 0 },
  ];
  return real.length ? real : base;
}

const MAINT: Record<number, string> = { 0: "12/09/2026", 1: "01/11/2026", 2: "20/10/2026", 3: "15/08/2026" };

export function FacilitiesView() {
  const [floor, setFloor] = useState(3);
  const [room, setRoom] = useState("P.302");
  const info = roomByCode(room);
  const loc = locate(room);
  const eq = equipmentFor(room);
  const failures = eq.reduce((s, e) => s + e.failures90d, 0);
  const qrUrl = `https://dau.edu.vn/r/${slugOf(room)}`;

  return (
    <AdminShell
      active="facilities"
      title="Cơ sở vật chất & QR"
      subtitle={`Toà nhà chính · 8 tầng · ${TOTAL_ROOMS} phòng và khu chức năng · 1.240 thiết bị`}
      actions={
        <>
          <Button variant="outline">
            <Printer size={16} aria-hidden />
            In nhãn QR hàng loạt
          </Button>
          <Button>
            <Plus size={16} aria-hidden />
            Thêm thiết bị
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-start gap-4">
        <nav aria-label="Cây vị trí" className="flex-[1_1_220px] rounded-card border border-line bg-white p-3 text-[13px]">
          <div className="px-2 py-1.5 font-semibold">Toà nhà chính DAU</div>
          <ul className="pl-2">
            {Object.keys(FLOOR_ROOMS).map((k) => {
              const f = Number(k);
              const open = f === floor;
              return (
                <li key={f}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setFloor(open ? 0 : f)}
                    className={cn("flex min-h-9 w-full items-center gap-1.5 rounded-lg px-2 text-left hover:bg-canvas", open && "font-semibold")}
                  >
                    {open ? <ChevronDown size={15} aria-hidden /> : <ChevronRight size={15} aria-hidden />}
                    Tầng {f}
                    <span className="ml-auto text-xs font-normal text-muted">{FLOOR_ROOMS[f].length}</span>
                  </button>
                  {open && (
                    <ul className="max-h-[360px] overflow-y-auto pl-5">
                      {FLOOR_ROOMS[f].map((r) => (
                        <li key={r}>
                          <button
                            type="button"
                            aria-current={r === room ? "true" : undefined}
                            onClick={() => setRoom(r)}
                            className={cn(
                              "min-h-9 w-full rounded-lg px-2 text-left",
                              r === room ? "bg-brand-soft font-semibold text-brand-ink" : "text-muted hover:bg-canvas",
                            )}
                          >
                            {r}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <section className="flex min-w-0 flex-[4_1_560px] flex-col gap-4">
          <Panel>
            <div className="flex flex-wrap items-center gap-5">
              <div className="flex-[1_1_280px]">
                <div className="text-[12.5px] text-muted">
                  {loc ? `Tầng ${loc.floor} · ${loc.block} · ${loc.side}` : "Toà nhà chính"}
                </div>
                <h2 className="mt-1 text-2xl font-bold">{room}</h2>
                <dl className="mt-3 flex flex-wrap gap-5 text-[13px]">
                  <div>
                    <dt className="text-xs text-muted">Loại phòng</dt>
                    <dd className="font-semibold">{info?.kind ?? "Phòng chức năng"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Sức chứa</dt>
                    <dd className="font-semibold">{info?.capacity ? `${info.capacity} chỗ` : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Hỏng hóc 90 ngày</dt>
                    <dd className={cn("font-semibold", failures >= 5 && "text-accent-ink")}>{failures} lần</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Sử dụng tuần này</dt>
                    <dd className="font-semibold">{info?.inClass ? "72%" : "45%"}</dd>
                  </div>
                </dl>
              </div>
              <div className="flex items-center gap-3.5 rounded-[14px] bg-canvas p-3">
                <QrCode value={qrUrl} size={108} className="rounded-md" />
                <div className="text-xs leading-relaxed text-muted">
                  QR phòng · cố định
                  <br />
                  <b className="break-all text-ink">{qrUrl.replace("https://", "")}</b>
                  <br />
                  <Button variant="outline" size="sm" className="mt-1.5 h-8 text-xs">
                    <Download size={14} aria-hidden />
                    Tải PNG
                  </Button>
                </div>
              </div>
            </div>
          </Panel>

          <Panel title="Thiết bị trong phòng" action={<span className="text-[12.5px] text-muted">Mỗi thiết bị có QR riêng để báo hỏng</span>} className="px-2 pb-2">
            <Table head={["Mã", "Thiết bị", "Trạng thái", "Bảo trì gần nhất", "Hỏng / 90 ngày", "Gợi ý AI"]}>
              {eq.map((e, i) => {
                const broken = e.status === "BROKEN";
                const ai = e.failures90d >= 5 ? "Đề xuất thay thế" : e.failures90d >= 2 ? "Kiểm tra chấn lưu" : e.failures90d === 1 ? "Vệ sinh lưới lọc 09/12" : "—";
                return (
                  <tr key={e.code}>
                    <Td className="whitespace-nowrap font-semibold">{e.code}</Td>
                    <Td className="whitespace-nowrap">{e.name}</Td>
                    <Td>
                      <Badge tone={broken ? "warn" : "success"} pill={false}>
                        {broken ? "Đang sửa" : "Hoạt động"}
                      </Badge>
                    </Td>
                    <Td className="text-muted">{MAINT[i] ?? "—"}</Td>
                    <Td className={cn("tabular-nums", e.failures90d >= 5 && "font-bold text-danger")}>
                      {e.failures90d ? `${e.failures90d} lần` : "0"}
                    </Td>
                    <Td className={cn("whitespace-nowrap", e.failures90d >= 5 ? "font-semibold text-violet" : "text-muted")}>{ai}</Td>
                  </tr>
                );
              })}
            </Table>
          </Panel>
        </section>
      </div>
    </AdminShell>
  );
}
