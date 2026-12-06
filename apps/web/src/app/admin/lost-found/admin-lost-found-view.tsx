"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { AdminShell, Kpi, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { Button } from "@/components/ui/button";
import { Badge, ChipGroup } from "@/components/ui/primitives";
import { apiMode, fetchLostFound, resolveLostFound } from "@/lib/api";
import { ADMIN_LOST_AI_MATCHES, ADMIN_LOST_ITEMS } from "@/lib/future-data";

const FILTERS = ["Tất cả", "Nhặt được", "Báo mất"] as const;

export function AdminLostFoundView() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Tất cả");
  const [matched, setMatched] = useState<Record<string, boolean>>({});
  const { data: remoteItems } = useQuery({
    queryKey: ["lost-found"],
    queryFn: () => fetchLostFound(),
    enabled: apiMode,
  });
  const resolveMut = useMutation({
    mutationFn: (id: string) => resolveLostFound(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["lost-found"] }),
  });
  const source =
    apiMode && remoteItems
      ? remoteItems.map((i) => ({
          id: i.id,
          item: i.title,
          place: i.place,
          date: i.createdAt.slice(0, 10),
          poster: i.reporterName,
          kind: i.kind === "FOUND" ? ("Nhặt được" as const) : ("Báo mất" as const),
          status: i.status === "KEEPING" ? ("Đang giữ" as const) : i.status === "RETURNED" ? ("Đã trả" as const) : ("Báo mất" as const),
          tone: i.status === "KEEPING" ? ("brand" as const) : i.status === "RETURNED" ? ("success" as const) : ("warn" as const),
          action: i.status === "KEEPING" ? "Hẹn trả" : i.status === "SEEKING" ? "Đánh dấu trả" : "Đã trả",
          canResolve: i.status !== "RETURNED",
        }))
      : ADMIN_LOST_ITEMS.map((r) => ({ ...r, canResolve: false }));
  const rows = source.filter((r) => filter === "Tất cả" || r.kind === filter);

  return (
    <AdminShell
      active="lostFound"
      title="Đồ thất lạc"
      subtitle="Tin do sinh viên, giảng viên đăng · đồ đang giữ tại Phòng Công tác SV"
      actions={
        <Button>
          <Plus size={16} aria-hidden />
          Nhập đồ nhặt được
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Kpi label="Đang giữ" value="23" />
        <Kpi label="Tin báo mất mở" value="11" />
        <Kpi label="Đã trả tháng này" value="17" hint="Tháng 12" hintClass="text-success" />
        <Kpi label="Quá 30 ngày, chờ thanh lý" value="4" hint="Cần xử lý" hintClass="text-danger" />
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <Panel className="flex-[2_1_560px] px-2 pb-2 pt-3">
          <div className="px-3 pb-3">
            <ChipGroup options={FILTERS} value={filter} onChange={setFilter} />
          </div>
          <Table head={["Mã", "Đồ vật", "Nơi tìm / mất", "Ngày", "Người đăng", "Trạng thái", ""]}>
            {rows.map((r) => (
              <tr key={r.id}>
                <Td className="whitespace-nowrap font-mono text-xs text-muted">{r.id}</Td>
                <Td className="font-semibold">{r.item}</Td>
                <Td className="text-muted">{r.place}</Td>
                <Td className="whitespace-nowrap tabular-nums text-muted">{r.date}</Td>
                <Td className="text-muted">{r.poster}</Td>
                <Td>
                  <Badge tone={r.tone}>{r.status}</Badge>
                </Td>
                <Td className="text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={apiMode && (!r.canResolve || resolveMut.isPending)}
                    onClick={() => {
                      if (apiMode && r.canResolve) resolveMut.mutate(r.id);
                    }}
                  >
                    {r.action}
                  </Button>
                </Td>
              </tr>
            ))}
          </Table>
        </Panel>

        <Panel title="Ghép cặp gợi ý (AI)" className="flex-[1_1_300px]">
          <p className="mb-3 text-xs text-muted">So khớp mô tả, ảnh và vị trí giữa tin báo mất và đồ nhặt được.</p>
          <div className="flex flex-col gap-2.5">
            {ADMIN_LOST_AI_MATCHES.map((m) => (
              <div key={m.id} className="rounded-control border border-line bg-canvas/70 p-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-muted">{m.pair}</span>
                  <span className="font-bold text-violet">{m.score}</span>
                </div>
                <div className="mt-1 text-[13.5px] font-bold">{m.title}</div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{m.reason}</p>
                <Button
                  size="sm"
                  disabled={matched[m.id]}
                  onClick={() => setMatched((prev) => ({ ...prev, [m.id]: true }))}
                  className="mt-2.5 bg-violet hover:bg-violet/90"
                >
                  {matched[m.id] ? (
                    <>
                      <Check size={14} aria-hidden /> Đã gửi thông báo
                    </>
                  ) : (
                    "Xác nhận và báo"
                  )}
                </Button>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </AdminShell>
  );
}
