"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { cn } from "@/lib/cn";
import { api, apiMode, type ApiOperations, type OpsStage } from "@/lib/api";
import { PRIORITY } from "@/lib/labels";
import type { Priority } from "@/lib/types";
import { OPS_DEMO } from "./demo-data";

const RANGES = [
  ["7d", "7 ngày"],
  ["30d", "30 ngày"],
  ["semester", "Học kỳ"],
] as const satisfies [ApiOperations["range"], string][];

const STAGE: Record<OpsStage, { label: string; hint: string; bar: string; advice: string }> = {
  DISPATCH: {
    label: "Chờ điều phối",
    hint: "Từ lúc báo tới khi được phân công",
    bar: "bg-violet",
    advice: "Sự cố báo ngoài giờ thường chờ tới sáng hôm sau. Cân nhắc tự phân công khi AI tin cậy cao hoặc trực điều phối buổi tối.",
  },
  ACCEPT: {
    label: "Chờ KTV nhận việc",
    hint: "Từ lúc phân công tới khi KTV bấm nhận",
    bar: "bg-brand/60",
    advice: "Kiểm tra thông báo đẩy trên điện thoại KTV và lịch ca trực.",
  },
  TRAVEL: {
    label: "Di chuyển tới phòng",
    hint: "Từ lúc nhận việc tới khi quét QR có mặt",
    bar: "bg-brand",
    advice: "Cân nhắc bố trí KTV trực theo khối nhà hoặc tầng.",
  },
  REPAIR: {
    label: "Sửa chữa",
    hint: "Thời gian KTV xử lý tại phòng",
    bar: "bg-success",
    advice: "Xem lại việc phân công đúng chuyên môn và hướng dẫn xử lý cho lỗi hay gặp.",
  },
  HOLD: {
    label: "Tạm hoãn chờ linh kiện",
    hint: "Chỉ một phần sự cố phải chờ nên trung vị thường bằng 0; đồng hồ SLA dừng",
    bar: "bg-warn-ink",
    advice: "Nên dự trữ sẵn vật tư cho các thiết bị hay hỏng ở bảng bên dưới.",
  },
  CONFIRM: {
    label: "Chờ người báo xác nhận",
    hint: "Không tính khi tìm chỗ nghẽn vận hành",
    bar: "bg-line-strong",
    advice: "",
  },
};
const PRIORITIES: Priority[] = ["EMERGENCY", "HIGH", "MEDIUM", "LOW"];
/** Kỳ trước có ít hơn ngần này sự cố đã đóng thì không so sánh (số quá ít, xu hướng vô nghĩa) */
const MIN_PREV = 5;

const dec = (n: number, digits = 1) => n.toLocaleString("vi-VN", { maximumFractionDigits: digits });
const pct = (rate: number | null) => (rate === null ? "—" : `${Math.round(rate * 100)}%`);
function fmtMin(min: number | null): string {
  if (min === null) return "—";
  if (min < 60) return `${Math.round(min)} phút`;
  if (min < 48 * 60) return `${dec(min / 60)} giờ`;
  return `${dec(min / 1440)} ngày`;
}

/** So với kỳ trước: mũi tên theo chiều thay đổi, màu theo tốt / xấu */
/** `step`: đơn vị hiển thị nhỏ nhất – chênh lệch dưới nửa bước coi như không đổi (tránh "▼ 0 điểm %") */
function Trend({
  cur,
  prev,
  lowerIsBetter,
  fmt,
  step,
  enabled,
}: {
  cur: number | null;
  prev: number | null;
  lowerIsBetter: boolean;
  fmt: (d: number) => string;
  step: number;
  enabled: boolean;
}) {
  if (!enabled || cur === null || prev === null) return <span className="text-muted">Chưa đủ dữ liệu kỳ trước</span>;
  const d = cur - prev;
  if (Math.abs(d) < step / 2) return <span className="text-muted">Không đổi so với kỳ trước</span>;
  const good = lowerIsBetter ? d < 0 : d > 0;
  return (
    <span className={good ? "text-success" : "text-danger"}>
      {d > 0 ? "▲" : "▼"} {fmt(Math.abs(d))} so với kỳ trước
    </span>
  );
}

function Card({ label, value, sub, className, children }: { label: string; value: string; sub?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex min-w-0 flex-col justify-between rounded-card border border-line bg-white p-3 sm:p-4", className)}>
      <div className="text-[12px] leading-tight text-muted sm:text-[13px]">{label}</div>
      <div className="mt-1.5 text-[22px] font-bold leading-tight tabular-nums sm:text-[28px]">{value}</div>
      {sub && <div className="mt-0.5 text-[12px] text-muted tabular-nums">{sub}</div>}
      <div className="mt-1.5 text-[11.5px] leading-tight sm:text-xs">{children}</div>
    </div>
  );
}

function Bar({ value, max, className }: { value: number; max: number; className?: string }) {
  return (
    <div className="h-2 rounded-full bg-[#eef1f4]">
      <div className={cn("h-2 rounded-full", className ?? "bg-brand")} style={{ width: `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%` }} />
    </div>
  );
}

export function OperationsView() {
  const [range, setRange] = useState<ApiOperations["range"]>("30d");
  const live = useQuery({
    queryKey: ["stats-operations", range],
    queryFn: () => api<ApiOperations>(`/stats/operations?range=${range}`),
    enabled: apiMode,
    refetchInterval: 60_000,
  });
  const k = apiMode ? live.data : OPS_DEMO[range];
  const compare = !!k && k.prev.resolved >= MIN_PREV;

  return (
    <AdminShell
      active="operations"
      title="Hiệu quả vận hành"
      subtitle={
        apiMode
          ? "Tính từ lịch sử trạng thái của các sự cố tạo trong kỳ, so với kỳ liền trước cùng độ dài."
          : "Dữ liệu giả lập, sinh từ lịch sử mô phỏng 120 ngày."
      }
      actions={
        <div role="group" aria-label="Khoảng thời gian" className="flex rounded-[10px] border border-line-strong bg-white p-[3px]">
          {RANGES.map(([code, label]) => (
            <button
              key={code}
              type="button"
              aria-pressed={code === range}
              onClick={() => setRange(code)}
              className={cn("hit-44 relative h-[34px] rounded-lg px-3 text-[13px] font-medium", code === range ? "bg-ink text-white" : "text-[#334155]")}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      {!k ? (
        <Panel>
          <p className="text-[13px] text-muted">{live.isError ? "Không tải được chỉ số. Thử tải lại trang." : "Đang tải chỉ số…"}</p>
        </Panel>
      ) : k.resolved === 0 ? (
        <Panel>
          <p className="text-[13px] text-muted">Chưa có sự cố nào được tạo và hoàn thành trong kỳ này. Chọn khoảng thời gian dài hơn.</p>
        </Panel>
      ) : (
        <Content k={k} compare={compare} />
      )}
    </AdminShell>
  );
}

function Content({ k, compare }: { k: ApiOperations; compare: boolean }) {
  const stageMax = Math.max(...k.stages.map((s) => s.mean ?? 0));
  const loadMax = Math.max(1, ...k.load.technicians.map((t) => t.incidents));
  const bottleneck = k.bottleneck ? STAGE[k.bottleneck] : null;
  const bottleneckShare = k.stages.find((s) => s.stage === k.bottleneck)?.share ?? null;

  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-5">
        <Card
          label="Thời gian xử lý (trung vị)"
          value={k.resolveHours.median === null ? "—" : `${dec(k.resolveHours.median)}h`}
          sub={k.resolveHours.p90 === null ? undefined : `p90 ${dec(k.resolveHours.p90)}h`}
          className="col-span-2 sm:col-span-1"
        >
          <Trend cur={k.resolveHours.median} prev={k.prev.resolveHoursMedian} lowerIsBetter fmt={(d) => `${dec(d)}h`} step={0.1} enabled={compare} />
        </Card>
        <Card label="Chờ phân công (trung vị)" value={fmtMin(k.assignMinutes.median)} sub={k.assignMinutes.p90 === null ? undefined : `p90 ${fmtMin(k.assignMinutes.p90)}`}>
          <Trend cur={k.assignMinutes.median} prev={k.prev.assignMinutesMedian} lowerIsBetter fmt={(d) => fmtMin(d)} step={1} enabled={compare} />
        </Card>
        <Card label="Đạt SLA" value={pct(k.sla.rate)} sub={`${k.sla.n}/${k.sla.total}`}>
          <Trend cur={k.sla.rate} prev={k.prev.slaRate} lowerIsBetter={false} fmt={(d) => `${Math.round(d * 100)} điểm %`} step={0.01} enabled={compare} />
        </Card>
        <Card label="Sửa đạt ngay lần đầu" value={pct(k.firstTimeFix.rate)} sub={`${k.firstTimeFix.n}/${k.firstTimeFix.total}`}>
          <Trend cur={k.firstTimeFix.rate} prev={k.prev.firstTimeFixRate} lowerIsBetter={false} fmt={(d) => `${Math.round(d * 100)} điểm %`} step={0.01} enabled={compare} />
        </Card>
        <Card label="Độ lệch tải KTV (CV)" value={k.load.cv === null ? "—" : dec(k.load.cv, 2)} sub="càng thấp càng đều">
          <Trend cur={k.load.cv} prev={k.prev.loadCv} lowerIsBetter fmt={(d) => dec(d, 2)} step={0.01} enabled={compare} />
        </Card>
      </div>

      <Panel title="Thời gian theo giai đoạn xử lý" action={<span className="text-[12.5px] text-muted">{k.resolved} sự cố đã hoàn thành</span>}>
        <div
          className="mb-4 flex h-4 overflow-hidden rounded-full bg-[#eef1f4]"
          role="img"
          aria-label={`Tỷ trọng thời gian trung bình: ${k.stages.map((s) => `${STAGE[s.stage].label} ${pct(s.share)}`).join(", ")}`}
        >
          {k.stages.map((s) => (
            <div key={s.stage} className={STAGE[s.stage].bar} style={{ width: `${(s.share ?? 0) * 100}%` }} />
          ))}
        </div>
        {/* Mobile cards */}
        <div className="flex flex-col gap-2.5 md:hidden">
          {k.stages.map((s) => (
            <div
              key={s.stage}
              className={cn(
                "rounded-control border border-line p-3",
                s.stage === k.bottleneck ? "border-accent/40 bg-accent-soft/60" : "bg-canvas/50",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", STAGE[s.stage].bar)} aria-hidden />
                  <span className="truncate text-[13.5px] font-semibold">{STAGE[s.stage].label}</span>
                  {s.stage === k.bottleneck && <span className="shrink-0 rounded-md bg-accent px-1.5 py-px text-[10.5px] font-semibold text-white">Chỗ nghẽn</span>}
                </div>
                <span className="shrink-0 text-[13px] font-bold tabular-nums">{pct(s.share)}</span>
              </div>
              <p className="mt-1 text-[11.5px] text-muted">{STAGE[s.stage].hint}</p>
              <div className="mt-2">
                <Bar value={s.mean ?? 0} max={stageMax} className={STAGE[s.stage].bar} />
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-xs tabular-nums">
                <div>
                  <span className="block text-[11px] text-muted">Trung vị</span>
                  <b>{fmtMin(s.median)}</b>
                </div>
                <div>
                  <span className="block text-[11px] text-muted">p90</span>
                  <b>{fmtMin(s.p90)}</b>
                </div>
                <div>
                  <span className="block text-[11px] text-muted">Trung bình</span>
                  <b>{fmtMin(s.mean)}</b>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block">
          <Table head={["Giai đoạn", "Trung vị", "p90", "Trung bình", "Tỷ trọng"]}>
            {k.stages.map((s) => (
              <tr key={s.stage} className={cn(s.stage === k.bottleneck && "bg-accent-soft/60")}>
                <Td>
                  <div className="flex items-center gap-2">
                    <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", STAGE[s.stage].bar)} aria-hidden />
                    <span className="font-semibold">{STAGE[s.stage].label}</span>
                    {s.stage === k.bottleneck && <span className="rounded-md bg-accent px-1.5 py-px text-[11px] font-semibold text-white">Chỗ nghẽn</span>}
                  </div>
                  <div className="mt-0.5 pl-[18px] text-[12px] text-muted">{STAGE[s.stage].hint}</div>
                </Td>
                <Td className="whitespace-nowrap tabular-nums">{fmtMin(s.median)}</Td>
                <Td className="whitespace-nowrap tabular-nums">{fmtMin(s.p90)}</Td>
                <Td className="whitespace-nowrap tabular-nums">{fmtMin(s.mean)}</Td>
                <Td className="min-w-[120px]">
                  <div className="mb-1 text-[12.5px] font-semibold tabular-nums">{pct(s.share)}</div>
                  <Bar value={s.mean ?? 0} max={stageMax} className={STAGE[s.stage].bar} />
                </Td>
              </tr>
            ))}
          </Table>
        </div>
        {bottleneck && (
          <p className="mt-3 rounded-control bg-accent-soft p-3 text-[13px] leading-normal text-accent-ink">
            <b>
              {bottleneck.label} chiếm {pct(bottleneckShare)} thời gian xử lý trung bình.
            </b>{" "}
            {bottleneck.advice}
          </p>
        )}
      </Panel>

      <div className="flex flex-wrap gap-4">
        <Panel title="Đạt SLA theo mức ưu tiên" className="flex-[1_1_300px]">
          <div className="flex flex-col gap-3.5">
            {PRIORITIES.map((p) => {
              const r = k.sla.byPriority[p];
              return (
                <div key={p}>
                  <div className="mb-1.5 flex justify-between text-[13px]">
                    <span>{PRIORITY[p].label}</span>
                    <span className="tabular-nums">
                      <b>{pct(r.rate)}</b> <span className="text-muted">· {r.total ? `${r.n}/${r.total}` : "không có sự cố"}</span>
                    </span>
                  </div>
                  <Bar value={r.rate ?? 0} max={1} className={r.rate !== null && r.rate < 0.8 ? "bg-danger" : "bg-success"} />
                </div>
              );
            })}
          </div>
          <p className="mt-3.5 text-[12px] leading-normal text-muted">
            Đạt SLA = chưa từng bị chuyển sang Quá hạn. Thời gian tạm hoãn chờ linh kiện và chờ người báo xác nhận không tính vào hạn.
          </p>
        </Panel>

        <Panel title="Tải theo kỹ thuật viên" className="flex-[1_1_300px]">
          <div className="flex flex-col gap-3">
            {k.load.technicians.map((t) => (
              <div key={t.id}>
                <div className="mb-1.5 flex justify-between text-[13px]">
                  <span className="truncate">{t.name}</span>
                  <b className="tabular-nums">{t.incidents}</b>
                </div>
                <Bar value={t.incidents} max={loadMax} className="bg-violet" />
              </div>
            ))}
          </div>
          <p className="mt-3.5 text-[12px] leading-normal text-muted">
            Số sự cố được giao trong kỳ. Độ lệch tải (CV) = độ lệch chuẩn / trung bình, cùng thước đo với thí nghiệm điều phối RQ3. KTV trả việc về điều phối ở {k.returned.n} sự cố ({pct(k.returned.rate)}).
          </p>
        </Panel>
      </div>

      <Panel
        title="Thiết bị hỏng lặp lại"
        action={
          <Link href="/admin/maintenance" className="flex min-h-11 items-center text-[13px] font-semibold text-brand">
            Tạo lịch bảo trì
          </Link>
        }
      >
        {k.equipment.length === 0 ? (
          <p className="text-[13px] text-muted">Không có thiết bị nào hỏng từ 2 lần trở lên trong kỳ.</p>
        ) : (
          <>
            <div className="divide-y divide-[#eef1f4] md:hidden">
              {k.equipment.map((e) => (
                <div key={e.code} className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-ink">{e.name}</div>
                      <div className="text-xs text-muted">
                        {e.code} · {e.roomCode ?? "—"}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md bg-accent-soft px-2 py-0.5 text-xs font-bold tabular-nums text-accent-ink">{e.failures} lần</span>
                  </div>
                  <div className="text-xs text-muted tabular-nums">
                    Thời gian giữa hai lần hỏng: <b>{e.mtbfDays === null ? "—" : `${dec(e.mtbfDays)} ngày`}</b>
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden md:block">
              <Table head={["Thiết bị", "Phòng", "Số lần hỏng", "Thời gian giữa hai lần hỏng"]}>
                {k.equipment.map((e) => (
                  <tr key={e.code}>
                    <Td>
                      <span className="font-semibold">{e.name}</span>
                      <span className="block text-[12px] text-muted">{e.code}</span>
                    </Td>
                    <Td className="whitespace-nowrap text-muted">{e.roomCode ?? "—"}</Td>
                    <Td className="tabular-nums font-semibold">{e.failures}</Td>
                    <Td className="whitespace-nowrap tabular-nums">{e.mtbfDays === null ? "—" : `${dec(e.mtbfDays)} ngày`}</Td>
                  </tr>
                ))}
              </Table>
            </div>
          </>
        )}
        <p className="mt-3 text-[12px] leading-normal text-muted">
          Tái phát: {k.repeat.n}/{k.repeat.total} lần sửa thiết bị ({pct(k.repeat.rate)}) bị báo hỏng lại trong 30 ngày. Thời gian giữa hai lần hỏng là khoảng cách trung bình
          giữa các lần báo, ước lượng vì hệ thống không ghi giờ chạy máy.
        </p>
      </Panel>
    </>
  );
}
