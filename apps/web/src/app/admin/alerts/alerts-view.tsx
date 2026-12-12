"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Sparkles } from "lucide-react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Badge, Input, Label, Textarea } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { api, apiMode, clockOf, isEmergencyAlert, whenLabel, type AlertKind, type AlertLevel, type AlertStats, type ApiAlert, type ApiInsights, type ApiUser } from "@/lib/api";
import { PRIORITY } from "@/lib/labels";
import { categoryByCode, USERS } from "@/lib/mock-data";
import { EMERGENCY } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

const TYPES = ["Toàn trường", "Theo khoa", "Theo lớp", "Theo khu vực", "Cá nhân", "Khẩn cấp"] as const;
type AlertType = (typeof TYPES)[number];

/** Khu vực nhận (khớp apps/api/src/domain/audience.ts#ZONES); số người ước lượng dùng ở chế độ demo */
const ZONES = [
  { code: "WORKSHOP", label: "Xưởng điêu khắc 1 & 2 · Tầng 1", demo: 240 },
  { code: "BLOCK_1", label: "Khối nhà số 1 · toàn bộ", demo: 2180 },
  { code: "BLOCK_2", label: "Khối nhà số 2 · toàn bộ", demo: 1240 },
  { code: "BLOCK_3", label: "Khối nhà số 3 · toàn bộ", demo: 860 },
  { code: "MAIN", label: "Toà nhà chính · toàn bộ 8 tầng", demo: 6480 },
] as const;
type ZoneCode = (typeof ZONES)[number]["code"];
const LEVELS = ["Nghiêm trọng – sơ tán", "Cảnh báo", "Thông tin"];
const TYPE_KIND: Record<AlertType, AlertKind> = {
  "Toàn trường": "CAMPUS",
  "Theo khoa": "FACULTY",
  "Theo lớp": "CLASS",
  "Theo khu vực": "AREA",
  "Cá nhân": "PERSONAL",
  "Khẩn cấp": "EMERGENCY",
};
const LEVEL_CODE: AlertLevel[] = ["CRITICAL", "WARNING", "INFO"];
const KIND_BADGE: Record<AlertKind, { k: string; tone: "warn" | "violet" | "success" | "neutral" | "danger" | "brand" }> = {
  AREA: { k: "KHU VỰC", tone: "warn" },
  CLASS: { k: "LỚP", tone: "violet" },
  FACULTY: { k: "KHOA", tone: "success" },
  CAMPUS: { k: "TOÀN TRƯỜNG", tone: "neutral" },
  PERSONAL: { k: "CÁ NHÂN", tone: "brand" },
  EMERGENCY: { k: "KHẨN CẤP", tone: "danger" },
};
const vnNum = (n: number) => n.toLocaleString("vi-VN");
/** Lịch sử từ API cùng dạng với dữ liệu giả lập */
const historyOf = (a: ApiAlert) => ({
  id: a.id,
  ...KIND_BADGE[a.kind],
  t: a.title,
  meta: `${whenLabel(a.createdAt) === "Hôm qua" ? "Hôm qua" : `Hôm nay ${clockOf(a.createdAt)}`} · ${vnNum(a.recipients)} người`,
});
const CHANNELS = ["Push (FCM)", "Realtime trong ứng dụng", "Email", "Yêu cầu xác nhận an toàn"] as const;

const HISTORY = [
  { id: "h1", k: "KHU VỰC", tone: "warn" as const, t: "Tạm ngắt điện khối nhà số 1, tầng 2–3", meta: "Hôm nay 08:00 · 860 người · 92% đã xem" },
  { id: "h2", k: "LỚP", tone: "violet" as const, t: "Workshop đổi sang phòng P.308", meta: "Hôm nay 14:25 · 42 người · tự động từ sự cố" },
  { id: "h3", k: "KHOA", tone: "success" as const, t: "Lịch bảo vệ đồ án đợt 1", meta: "Hôm qua · 1.120 người" },
  { id: "h4", k: "TOÀN TRƯỜNG", tone: "neutral" as const, t: "Lịch nghỉ Tết Dương lịch 2027", meta: "Hôm qua · 6.480 người" },
];

const selectCls = "h-11 w-full rounded-control border border-line-strong bg-white px-3 text-[13.5px]";

/** Bản nháp thông báo lưu trên máy quản lý (không gửi server) */
const DRAFT_KEY = "dau.alertDraft";
const DRAFT_EVENT = "dau:alert-draft";
interface Draft {
  type: AlertType;
  title: string;
  body: string;
  zone: ZoneCode;
  unit: string;
  userId: string;
  level: string;
  channels: Record<string, boolean>;
  savedAt: string;
}
const subscribeDraft = (f: () => void) => {
  window.addEventListener("storage", f);
  window.addEventListener(DRAFT_EVENT, f);
  return () => {
    window.removeEventListener("storage", f);
    window.removeEventListener(DRAFT_EVENT, f);
  };
};
const readDraftRaw = () => localStorage.getItem(DRAFT_KEY);
const writeDraft = (d: Draft | null) => {
  if (d) localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  else localStorage.removeItem(DRAFT_KEY);
  window.dispatchEvent(new Event(DRAFT_EVENT));
};
const parseDraft = (raw: string | null): Draft | null => {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Draft;
  } catch {
    return null;
  }
};

export function AlertsView() {
  // Mặc định loại "Khẩn cấp" (nút "Phát thông báo khẩn" và trang /admin/alerts đều mở form này).
  // Demo: điền sẵn kịch bản cháy xưởng theo thiết kế. Chế độ API: form trống – vẫn phải nhập nội dung
  // và bấm "Tôi xác nhận & phát cảnh báo" nên không thể phát nhầm bằng một cú bấm.
  const [type, setType] = useState<AlertType>("Khẩn cấp");
  const [title, setTitle] = useState(apiMode ? "" : EMERGENCY.title);
  const [body, setBody] = useState(apiMode ? "" : EMERGENCY.steps.join(" "));
  const [channels, setChannels] = useState<Record<string, boolean>>({ "Push (FCM)": true, "Realtime trong ứng dụng": true, Email: true, "Yêu cầu xác nhận an toàn": true });
  const [sent, setSent] = useState(false);
  /** Tiêu chí người nhận (FR-ALERT-06): khu vực / khoa-lớp / người */
  // Chế độ API: cảnh báo khẩn mặc định cho cả toà nhà chính (mọi người nhận). Khu xưởng thường không có ai
  // hoạt động gần đây nên chỉ người phát nhận. Demo giữ kịch bản cháy xưởng.
  const [zone, setZone] = useState<ZoneCode>(apiMode ? "MAIN" : "WORKSHOP");
  const [unit, setUnit] = useState("Khoa Kiến trúc");
  const [userId, setUserId] = useState("");
  const [level, setLevel] = useState(LEVELS[0]);
  /** Chế độ API: thông báo vừa phát + lỗi gửi */
  const [sentAlert, setSentAlert] = useState<ApiAlert | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const alerts = useApp((s) => s.alerts);
  // Loại "Khẩn cấp" hoặc mức "Nghiêm trọng – sơ tán" đều là cảnh báo khẩn (D43): nút xác nhận, toàn màn hình, báo an toàn
  const emergency = type === "Khẩn cấp" || level === LEVELS[0];
  const kind = TYPE_KIND[type];
  const byZone = kind === "AREA" || kind === "EMERGENCY";
  const byUnit = kind === "FACULTY" || kind === "CLASS";
  const target: Record<string, string> = byZone ? { zone } : byUnit ? { unit: unit.trim() } : kind === "PERSONAL" ? { userId } : {};
  const zoneInfo = ZONES.find((z) => z.code === zone) ?? ZONES[0];
  const people = useQuery({ queryKey: ["users"], queryFn: () => api<ApiUser[]>("/users"), enabled: apiMode && kind === "PERSONAL" });
  const personOptions = apiMode ? (people.data ?? []).filter((u) => u.active).map((u) => ({ id: u.id, name: u.name, unit: u.unit })) : USERS.map((u) => ({ id: u.id, name: u.name, unit: u.unit ?? "" }));
  const person = personOptions.find((u) => u.id === userId);
  const targetReady = byUnit ? unit.trim().length >= 2 : kind === "PERSONAL" ? !!person : true;
  /** Nhãn khu vực hiển thị cho người nhận */
  const areaLabel = byZone ? zoneInfo.label : byUnit ? unit.trim() : kind === "PERSONAL" ? (person?.name ?? "Cá nhân") : "Toàn trường";
  // Xem trước số người nhận theo tiêu chí (chế độ API)
  const audience = useQuery({
    queryKey: ["alert-audience", kind, zone, byUnit ? unit.trim() : "", userId],
    queryFn: () => api<{ recipients: number }>(`/alerts/audience?${new URLSearchParams({ kind, ...target }).toString()}`),
    enabled: apiMode && targetReady,
  });
  const recipientsText = apiMode
    ? audience.data
      ? `${vnNum(audience.data.recipients)} người nhận`
      : targetReady
        ? "Đang đếm người nhận…"
        : "Chưa đủ tiêu chí"
    : byZone
      ? `≈ ${vnNum(zoneInfo.demo)} người nhận`
      : kind === "PERSONAL"
        ? "1 người nhận"
        : "Ước lượng theo danh sách đơn vị";
  const draft = parseDraft(useSyncExternalStore(subscribeDraft, readDraftRaw, () => null));
  const saveDraft = () => {
    const now = new Date();
    writeDraft({ type, title, body, zone, unit, userId, level, channels, savedAt: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` });
  };
  const openDraft = (d: Draft) => {
    setType(d.type);
    setTitle(d.title);
    setBody(d.body);
    if (d.zone) setZone(d.zone);
    if (d.unit) setUnit(d.unit);
    if (d.userId) setUserId(d.userId);
    setLevel(d.level);
    setChannels(d.channels);
  };
  // Theo dõi realtime: số đã xem / an toàn / cần hỗ trợ cập nhật mỗi 2 giây
  const stats = useQuery({
    queryKey: ["alert-stats", sentAlert?.id],
    queryFn: () => api<AlertStats>(`/alerts/${sentAlert!.id}/stats`),
    enabled: apiMode && !!sentAlert,
    refetchInterval: 2000,
  });
  // Phân tích báo cáo khẩn mới nhất (chế độ API): phân loại AI thật của sự cố + số báo cáo cùng khu
  const insights = useQuery({
    queryKey: ["ai-insights"],
    queryFn: () => api<ApiInsights>("/ai/insights"),
    enabled: apiMode && emergency,
    refetchInterval: 15_000,
  });
  const report = insights.data?.emergency;
  const history = apiMode ? alerts.slice(0, 6).map(historyOf) : HISTORY;

  /** POST /alerts (Idempotency-Key) → alert.sent / alert.emergency */
  const send = async () => {
    if (!apiMode) {
      writeDraft(null);
      return setSent(true);
    }
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ alert: ApiAlert }>("/alerts", {
        body: {
          kind,
          level: LEVEL_CODE[LEVELS.indexOf(level)],
          area: areaLabel,
          target,
          title,
          body,
          requireAck: emergency || channels["Yêu cầu xác nhận an toàn"],
          confirm: emergency,
        },
        headers: { "Idempotency-Key": crypto.randomUUID() },
      });
      setSentAlert({ ...r.alert, confirmedByName: useApp.getState().session?.user.name ?? null, myAck: null });
      writeDraft(null);
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không gửi được thông báo");
    } finally {
      setBusy(false);
    }
  };
  const figures: [string, string, string][] =
    apiMode && sentAlert
      ? [
          [vnNum(stats.data?.recipients ?? sentAlert.recipients), "Đã gửi", ""],
          [vnNum(stats.data?.seen ?? 0), "Đã xem", ""],
          [vnNum(stats.data?.safe ?? 0), "Báo an toàn", "text-[#86efac]"],
          [vnNum(stats.data?.help ?? 0), "Cần hỗ trợ", "text-[#fca5a5]"],
        ]
      : [
          ["1.240", "Đã gửi", ""],
          ["1.108", "Đã xem", ""],
          ["612", "Báo an toàn", "text-[#86efac]"],
          ["3", "Cần hỗ trợ", "text-[#fca5a5]"],
        ];

  return (
    <AdminShell
      active="alerts"
      title="Thông báo & cảnh báo khẩn"
      subtitle="Gửi theo đối tượng và khu vực · Cảnh báo an toàn luôn cần người có thẩm quyền xác nhận"
    >
      <div className="flex flex-wrap items-start gap-4">
        <Panel className="flex flex-[3_1_520px] flex-col gap-4">
          <div>
            <span className="mb-2 block text-[12.5px] font-semibold text-[#334155]">Loại thông báo</span>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => {
                const on = t === type;
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setType(t)}
                    className={cn(
                      "hit-44 relative h-9 rounded-full border px-3.5 text-[13px] font-medium",
                      on ? (t === "Khẩn cấp" ? "border-danger bg-danger text-white" : "border-ink bg-ink text-white") : "border-line-strong bg-white",
                    )}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="flex-[1_1_220px]">
              {byZone ? (
                <>
                  <Label htmlFor="area">Khu vực nhận</Label>
                  <select id="area" value={zone} onChange={(e) => setZone(e.target.value as ZoneCode)} className={selectCls}>
                    {ZONES.map((z) => (
                      <option key={z.code} value={z.code}>
                        {z.label}
                      </option>
                    ))}
                  </select>
                </>
              ) : byUnit ? (
                <>
                  <Label htmlFor="area">{kind === "CLASS" ? "Mã lớp nhận" : "Khoa nhận"}</Label>
                  <Input id="area" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder={kind === "CLASS" ? "Ví dụ: 23KT2" : "Ví dụ: Khoa Kiến trúc"} className="h-11 text-[13.5px]" />
                </>
              ) : kind === "PERSONAL" ? (
                <>
                  <Label htmlFor="area">Người nhận</Label>
                  <select id="area" value={userId} onChange={(e) => setUserId(e.target.value)} className={selectCls}>
                    <option value="">Chọn người nhận…</option>
                    {personOptions.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} · {u.unit}
                      </option>
                    ))}
                  </select>
                </>
              ) : (
                <>
                  <span className="mb-1.5 block text-[12.5px] font-semibold text-[#334155]">Người nhận</span>
                  <p className="flex h-11 items-center rounded-control border border-line bg-canvas px-3 text-[13.5px]">Mọi người dùng</p>
                </>
              )}
              <p className="mt-1 text-[12px] text-muted" aria-live="polite">
                {recipientsText}
              </p>
            </div>
            <div className="flex-[1_1_200px]">
              <Label htmlFor="lv">Mức độ</Label>
              <select id="lv" value={level} onChange={(e) => setLevel(e.target.value)} className={selectCls}>
                {LEVELS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <Label htmlFor="tt">Tiêu đề</Label>
            <Input id="tt" value={title} onChange={(e) => setTitle(e.target.value)} className="h-11 text-[13.5px]" />
          </div>
          <div>
            <Label htmlFor="ct">Nội dung hướng dẫn</Label>
            <Textarea id="ct" rows={3} value={body} onChange={(e) => setBody(e.target.value)} />
          </div>
          <fieldset className="flex flex-wrap gap-x-5 gap-y-1">
            <legend className="sr-only">Kênh gửi</legend>
            {CHANNELS.map((c) => (
              <label key={c} className="flex min-h-11 items-center gap-2 text-[13px]">
                <input
                  type="checkbox"
                  checked={channels[c]}
                  onChange={(e) => setChannels({ ...channels, [c]: e.target.checked })}
                  className="h-[18px] w-[18px] accent-brand"
                />
                {c}
              </label>
            ))}
          </fieldset>

          {emergency && (
            <div className="flex items-start gap-3 rounded-control border border-violet/20 bg-violet-soft p-3.5">
              <Sparkles size={20} className="mt-px shrink-0 text-violet" aria-hidden />
              {!apiMode ? (
                <p className="text-[13px] leading-relaxed">
                  <b>AI phân tích báo cáo #SC-0130:</b> nguy cơ cháy, mức <b>Nghiêm trọng</b> (độ tin cậy 0,87) dựa trên mô tả “có khói” và 3 báo
                  cáo cùng khu trong 4 phút. AI chỉ đề xuất — người có thẩm quyền quyết định phát sơ tán.
                </p>
              ) : report ? (
                <p className="text-[13px] leading-relaxed">
                  <b>
                    {report.source === "LLM" ? "AI phân tích" : "Luật dự phòng phân loại"} báo cáo #{report.id}:
                  </b>{" "}
                  {categoryByCode(report.category)?.name ?? report.category}, mức <b>{PRIORITY.EMERGENCY.label}</b> (độ tin cậy{" "}
                  {report.confidence.toFixed(2).replace(".", ",")}) tại {report.roomCode} · tầng {report.floor}. {report.note}{" "}
                  {report.related > 0 ? `Có thêm ${report.related} báo cáo cùng khu trong ±${report.windowMin} phút. ` : ""}AI chỉ đề xuất — người có
                  thẩm quyền quyết định phát sơ tán.
                </p>
              ) : (
                <p className="text-[13px] leading-relaxed">
                  {insights.isPending ? "Đang tải phân tích…" : "Chưa có báo cáo khẩn cấp nào đang mở để AI phân tích."} AI chỉ đề xuất — người có thẩm
                  quyền quyết định phát sơ tán.
                </p>
              )}
            </div>
          )}

          {!sent ? (
            <div className="flex flex-wrap gap-2.5">
              {error && (
                <p role="alert" className="basis-full rounded-[10px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
                  {error}
                </p>
              )}
              <Button variant={emergency ? "danger" : "primary"} size="lg" className="flex-[2_1_220px]" onClick={() => void send()} disabled={busy || !targetReady || !title.trim() || !body.trim()}>
                {emergency ? "Tôi xác nhận & phát cảnh báo" : "Gửi thông báo"}
              </Button>
              <Button variant="outline" size="lg" className="flex-[1_1_140px]" onClick={saveDraft}>
                Lưu nháp
              </Button>
              {draft && (
                <p role="status" className="flex basis-full flex-wrap items-center gap-x-3 text-[12.5px] text-muted">
                  Bản nháp lưu lúc {draft.savedAt} trên máy này
                  <button type="button" onClick={() => openDraft(draft)} className="min-h-11 font-semibold text-brand">
                    Mở bản nháp
                  </button>
                  <button type="button" onClick={() => writeDraft(null)} className="min-h-11 font-semibold text-muted">
                    Xoá nháp
                  </button>
                </p>
              )}
            </div>
          ) : (
            <div role="status" className="flex flex-wrap gap-5 rounded-control bg-ink p-4 text-white">
              <div className="basis-full text-[13px] text-[#b8c2d3]">
                Đã phát lúc {sentAlert ? clockOf(sentAlert.createdAt) : EMERGENCY.at} bởi {sentAlert?.confirmedByName ?? EMERGENCY.confirmedBy} · theo dõi realtime
              </div>
              {figures.map(([v, l, c]) => (
                <div key={l}>
                  <div className={cn("text-2xl font-bold tabular-nums", c)}>{v}</div>
                  <div className="text-xs text-[#b8c2d3]">{l}</div>
                </div>
              ))}
              {sentAlert && isEmergencyAlert(sentAlert) && !stats.data?.resolvedAt && (
                <button
                  type="button"
                  onClick={() => void api(`/alerts/${sentAlert.id}/resolve`, { body: {} }).then(() => stats.refetch())}
                  className="ml-auto self-end text-xs font-semibold text-white underline"
                >
                  Kết thúc cảnh báo
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setSentAlert(null);
                }}
                className="ml-auto self-end text-xs text-[#b8c2d3] underline">
                Soạn thông báo mới
              </button>
            </div>
          )}
        </Panel>

        <aside className="flex min-w-0 flex-[2_1_300px] flex-col gap-4">
          <Panel title="Xem trước trên điện thoại">
            <div className="rounded-[22px] bg-ink p-3.5">
              <div className={cn("rounded-[14px] p-3 text-white", emergency ? "bg-danger-strong" : "bg-[#1e293b]")}>
                <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-wider">
                  <span className="flex h-[18px] w-[18px] items-center justify-center rounded-[5px] bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/dau-logo.png" alt="" width={14} height={14} className="h-3.5 w-3.5 object-contain" />
                  </span>
                  DAU SMART CAMPUS · {emergency ? "KHẨN CẤP" : type.toUpperCase()}
                </div>
                <div className="mt-1 text-[13.5px] font-bold leading-snug">{title || "Tiêu đề thông báo"}</div>
                <div className="mt-1 line-clamp-2 text-xs text-[#fecaca]">{body}</div>
              </div>
            </div>
            <Link href="/emergency" className="mt-2.5 inline-block text-[12.5px] font-semibold text-brand">
              Xem màn hình cảnh báo trên PWA
            </Link>
          </Panel>
          <Panel title="Đã gửi gần đây">
            <ul className="flex flex-col">
              {history.map((h) => (
                <li key={h.id} className="flex items-start gap-2.5 border-b border-[#eef1f4] py-2.5 first:pt-0 last:border-0 last:pb-0">
                  <Badge tone={h.tone} pill={false} className="px-1.5 py-0.5 text-[10.5px]">
                    {h.k}
                  </Badge>
                  <div className="flex-1 text-[13px]">
                    {h.t}
                    <div className="text-[11.5px] text-muted">{h.meta}</div>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </aside>
      </div>
    </AdminShell>
  );
}
