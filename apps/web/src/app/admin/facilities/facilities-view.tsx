"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronRight, Download, Pencil, Plus, Printer, X } from "lucide-react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { QrCode } from "@/components/qr-code";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { apiMode } from "@/lib/api";
import { cn } from "@/lib/cn";
import { ROOM_CELLS } from "@/lib/floorplan";
import { roomByCode } from "@/lib/mock-data";
import { downloadQrPng, equipmentQrUrl, pngName, roomQrUrl, shortUrl, useQrBase } from "@/lib/qr";
import { EquipmentForm } from "./equipment-form";
import { EQUIPMENT_STATUS } from "./labels";
import { useEquipment } from "./use-equipment";
import { useApp } from "@/lib/store";

/** Phòng cố định theo sơ đồ mặt bằng (D20) – cùng danh sách với bảng rooms của API */
const FLOORS = [...new Set(ROOM_CELLS.map((c) => c.floor))];
const roomsOn = (f: number) => ROOM_CELLS.filter((c) => c.floor === f);

const dateFmt = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
const iconBtn = "flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink";

type FormState = { mode: "create" } | { mode: "edit"; code: string } | null;

export function FacilitiesView() {
  const [floor, setFloor] = useState<number | null>(null);
  const [room, setRoom] = useState("P.302");
  const [roomPopup, setRoomPopup] = useState(false);
  const [form, setForm] = useState<FormState>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const { rows, loading, error, create, update } = useEquipment();
  const incidents = useApp((s) => s.incidents);

  const brokenEquipment = rows
    .filter((e) => e.status !== "OK" || e.openIncidents > 0)
    .sort((a, b) => (a.status === "BROKEN" ? -1 : b.status === "BROKEN" ? 1 : b.openIncidents - a.openIncidents));
  const openFacilityIncidents = incidents.filter((i) => i.status !== "RESOLVED");

  const cell = ROOM_CELLS.find((c) => c.code === room);
  const info = roomByCode(room);
  const eq = rows.filter((e) => e.roomCode === room);
  const failures = eq.reduce((s, e) => s + e.failures90d, 0);
  const editing = form?.mode === "edit" ? rows.find((e) => e.code === form.code) : undefined;
  const qrBase = useQrBase();
  const qrUrl = roomQrUrl(qrBase, cell?.slug ?? "");

  const pickRoom = (code: string) => {
    setRoom(code);
    setRoomPopup(true);
    setForm(null);
    setFlash(null);
  };
  const roomSummaryContent = (
    <div className="flex flex-wrap items-center gap-5">
      <div className="flex-[1_1_280px]">
        <div className="text-[12.5px] text-muted">{cell ? `Tầng ${cell.floor} · ${cell.block} · ${cell.side}` : "Toà nhà chính"}</div>
        <h2 className="mt-1 text-2xl font-bold">{room}</h2>
        <dl className="mt-3 flex flex-wrap gap-5 text-[13px]">
          <div>
            <dt className="text-xs text-muted">Loại phòng</dt>
            <dd className="font-semibold">{info?.kind ?? cell?.kind ?? "Phòng chức năng"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Sức chứa</dt>
            <dd className="font-semibold">{info?.capacity ? `${info.capacity} chỗ` : "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Thiết bị</dt>
            <dd className="font-semibold">{eq.length}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Hỏng hóc 90 ngày</dt>
            <dd className={cn("font-semibold", failures >= 5 && "text-accent-ink")}>{failures} lần</dd>
          </div>
        </dl>
      </div>
      <div className="flex items-center gap-3.5 rounded-[14px] bg-canvas p-3">
        <QrCode value={qrUrl} size={108} className="rounded-md" />
        <div className="text-xs leading-relaxed text-muted">
          QR phòng · cố định
          <br />
          <b className="break-all text-ink">{shortUrl(qrUrl)}</b>
          <br />
          <Button
            variant="outline"
            size="sm"
            className="mt-1.5 h-11 text-xs"
            onClick={() => downloadQrPng(qrUrl, [room, "Quét để báo sự cố"], pngName(cell?.slug ?? room))}
          >
            <Download size={14} aria-hidden />
            Tải PNG
          </Button>
        </div>
      </div>
    </div>
  );
  const openCreate = () => {
    setForm({ mode: "create" });
    setFlash(null);
  };
  const done = (message: string) => {
    setForm(null);
    setFlash(message);
  };

  const equipmentPanel = (
    <Panel
      title={`Thiết bị trong phòng · ${room}`}
      action={
        <Button variant="outline" size="sm" className="h-11" onClick={openCreate}>
          <Plus size={14} aria-hidden />
          Thêm vào {room}
        </Button>
      }
      className="px-2 pb-2"
    >
      <div className="px-3">
        {flash && (
          <p role="status" className="mb-3 rounded-lg bg-success-soft px-3 py-2 text-[12.5px] text-success-ink">
            {flash}
          </p>
        )}
        {error && (
          <p role="alert" className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
            Không tải được danh sách thiết bị: {error.message}
          </p>
        )}
        {form?.mode === "create" && (
          <EquipmentForm key={`new-${room}`} mode="create" roomCode={room} create={create} onDone={done} onCancel={() => setForm(null)} />
        )}
        {editing && <EquipmentForm key={editing.code} mode="edit" row={editing} update={update} onDone={done} onCancel={() => setForm(null)} />}
      </div>
      {eq.length === 0 ? (
        <p className="px-3 pb-3 text-[13px] text-muted">{loading ? "Đang tải thiết bị…" : "Phòng này chưa có thiết bị gắn QR."}</p>
      ) : (
        <Table head={["Mã", "Thiết bị", "Trạng thái", "Sự cố gần nhất", "Hỏng / 90 ngày", <span key="a" className="sr-only">Thao tác</span>]}>
          {eq.map((e) => {
            const st = EQUIPMENT_STATUS[e.status];
            const url = equipmentQrUrl(qrBase, e.code);
            return (
              <tr key={e.code}>
                <Td className="whitespace-nowrap font-semibold">{e.code}</Td>
                <Td className="min-w-[160px]">{e.name}</Td>
                <Td>
                  <Badge tone={st.tone} pill={false}>
                    {st.label}
                  </Badge>
                  {e.openIncidents > 0 && <div className="mt-1 whitespace-nowrap text-[11.5px] text-muted">{e.openIncidents} sự cố đang mở</div>}
                </Td>
                <Td className="whitespace-nowrap text-muted">{e.lastIncidentAt ? dateFmt.format(new Date(e.lastIncidentAt)) : "—"}</Td>
                <Td className="whitespace-nowrap tabular-nums">
                  <span className={cn(e.replaceSuggested && "font-bold text-danger")}>{e.failures90d ? `${e.failures90d} lần` : "0"}</span>
                  {/* Luật cố định (D20): hỏng từ 3 lần / 90 ngày → gợi ý thay thế */}
                  {e.replaceSuggested && <div className="mt-1 text-[11.5px] font-semibold text-accent-ink">Cân nhắc thay thế</div>}
                </Td>
                <Td className="py-1.5">
                  <div className="flex justify-end">
                    <button type="button" aria-label={`Sửa ${e.code}`} title="Sửa" onClick={() => setForm({ mode: "edit", code: e.code })} className={iconBtn}>
                      <Pencil size={16} aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={`Tải QR PNG của ${e.code}`}
                      title="Tải QR PNG"
                      onClick={() => downloadQrPng(url, [e.code, e.name], pngName(e.code))}
                      className={iconBtn}
                    >
                      <Download size={16} aria-hidden />
                    </button>
                  </div>
                </Td>
              </tr>
            );
          })}
        </Table>
      )}
    </Panel>
  );

  return (
    <AdminShell
      active="facilities"
      title="Cơ sở vật chất & QR"
      subtitle={`Toà nhà chính · 8 tầng · ${ROOM_CELLS.length} phòng và khu chức năng · ${loading ? "đang tải thiết bị…" : `${rows.length} thiết bị gắn QR`} · ${apiMode ? "Dữ liệu trực tiếp từ hệ thống" : "Dữ liệu giả lập"}`}
      actions={
        <>
          <Link href="/admin/facilities/print" className={buttonVariants({ variant: "outline" })}>
            <Printer size={16} aria-hidden />
            In nhãn QR hàng loạt
          </Link>
          <Button onClick={openCreate}>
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
            {FLOORS.map((f) => {
              const open = f === floor;
              return (
                <li key={f}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setFloor(open ? 0 : f)}
                    className={cn("flex min-h-11 w-full items-center gap-1.5 rounded-lg px-2 text-left hover:bg-canvas", open && "font-semibold")}
                  >
                    {open ? <ChevronDown size={15} aria-hidden /> : <ChevronRight size={15} aria-hidden />}
                    Tầng {f}
                    <span className="ml-auto text-xs font-normal text-muted">{roomsOn(f).length}</span>
                  </button>
                  {open && (
                    <ul className="max-h-[360px] overflow-y-auto pl-5">
                      {roomsOn(f).map((r) => {
                        const n = rows.filter((e) => e.roomCode === r.code).length;
                        return (
                          <li key={r.code}>
                            <button
                              type="button"
                              aria-current={r.code === room ? "true" : undefined}
                              onClick={() => pickRoom(r.code)}
                              className={cn(
                                "flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left",
                                r.code === room ? "bg-brand-soft font-semibold text-brand-ink" : "text-muted hover:bg-canvas",
                              )}
                            >
                              <span className="flex-1">{r.code}</span>
                              {n > 0 && <span className="text-[11.5px] font-normal tabular-nums">{n} TB</span>}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <section className="flex min-w-0 flex-[4_1_560px] flex-col gap-4">
          <Panel
            title={`Thiết bị đang hỏng / có sự cố (${brokenEquipment.length})`}
            className="px-2 pb-2"
          >
            {error && (
              <p role="alert" className="mx-3 mb-3 rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
                Không tải được danh sách thiết bị: {error.message}
              </p>
            )}
            {brokenEquipment.length === 0 ? (
              <p className="px-3 pb-3 text-[13px] text-muted">{loading ? "Đang tải thiết bị…" : "Hiện chưa có thiết bị nào ở trạng thái hỏng hoặc bảo trì."}</p>
            ) : (
              <Table head={["Mã", "Thiết bị", "Phòng", "Trạng thái", "Hỏng / 90 ngày"]}>
                {brokenEquipment.map((e) => {
                  const st = EQUIPMENT_STATUS[e.status];
                  return (
                    <tr key={e.code}>
                      <Td className="whitespace-nowrap font-semibold">{e.code}</Td>
                      <Td className="min-w-[160px]">{e.name}</Td>
                      <Td className="whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => pickRoom(e.roomCode)}
                          className="font-semibold text-brand hover:underline"
                        >
                          {e.roomCode}
                        </button>
                      </Td>
                      <Td>
                        <Badge tone={st.tone} pill={false}>
                          {st.label}
                        </Badge>
                        {e.openIncidents > 0 && <div className="mt-1 whitespace-nowrap text-[11.5px] text-muted">{e.openIncidents} sự cố đang mở</div>}
                      </Td>
                      <Td className="whitespace-nowrap tabular-nums">
                        <span className={cn(e.replaceSuggested && "font-bold text-danger")}>{e.failures90d ? `${e.failures90d} lần` : "0"}</span>
                        {e.replaceSuggested && <div className="mt-1 text-[11.5px] font-semibold text-accent-ink">Cân nhắc thay thế</div>}
                      </Td>
                    </tr>
                  );
                })}
              </Table>
            )}
          </Panel>

          <Panel title={`Cơ sở vật chất / phòng đang có sự cố (${openFacilityIncidents.length})`} className="px-2 pb-2">
            {openFacilityIncidents.length === 0 ? (
              <p className="px-3 pb-3 text-[13px] text-muted">Không có phòng hoặc khu vực nào đang gặp sự cố.</p>
            ) : (
              <Table head={["Mã sự cố", "Phòng / khu vực", "Mô tả sự cố", "Trạng thái"]}>
                {openFacilityIncidents.map((inc) => (
                  <tr key={inc.id}>
                    <Td className="whitespace-nowrap font-semibold">
                      <Link href="/admin/incidents" className="text-brand hover:underline">
                        #{inc.id}
                      </Link>
                    </Td>
                    <Td className="whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => pickRoom(inc.roomCode)}
                        className="font-semibold text-ink hover:text-brand hover:underline"
                      >
                        {inc.roomCode}
                      </button>
                    </Td>
                    <Td className="min-w-[180px]">{inc.title}</Td>
                    <Td className="whitespace-nowrap">
                      <Badge tone={inc.status === "OVERDUE" ? "danger" : "warn"} pill={false}>
                        {inc.status === "OVERDUE" ? "Quá hạn" : "Đang mở"}
                      </Badge>
                    </Td>
                  </tr>
                ))}
              </Table>
            )}
          </Panel>
        </section>
      </div>

      {roomPopup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Thông tin phòng ${room}`}
          onClick={() => setRoomPopup(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-[780px] flex-col gap-4 overflow-y-auto rounded-card border border-line bg-canvas p-4 shadow-xl sm:p-5"
          >
            <Panel className="relative">
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setRoomPopup(false)}
                className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-control text-muted hover:bg-canvas hover:text-ink"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
              <div className="pr-8">{roomSummaryContent}</div>
            </Panel>
            {equipmentPanel}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
