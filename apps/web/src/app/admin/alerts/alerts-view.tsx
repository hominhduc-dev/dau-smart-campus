"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { AlertTriangle, CheckCircle2, Eye, Sparkles } from "lucide-react";
import { MobileTabs } from "@/components/admin/mobile-tabs";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Badge, Input, Label, Textarea } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { api, apiMode, clockOf, isEmergencyAlert, whenLabel, type AlertKind, type AlertLevel, type AlertStats, type ApiAlert, type ApiInsights, type ApiUser } from "@/lib/api";
import { PRIORITY } from "@/lib/labels";
import { EMERGENCY, USERS } from "@/lib/mock-data";
import { categoryOf, useCategories } from "@/lib/categories";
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

function formatAlertTime(iso: string) {
  const label = whenLabel(iso);
  if (label === "Hôm qua") return `Hôm qua ${clockOf(iso)}`;
  if (/^\d{2}:\d{2}$/.test(label)) return `Hôm nay ${label}`;
  return `${label} ${clockOf(iso)}`;
}

/** Lịch sử từ API cùng dạng với dữ liệu giả lập */
const historyOf = (a: ApiAlert) => ({
  id: a.id,
  ...KIND_BADGE[a.kind],
  t: a.title,
  meta: `${formatAlertTime(a.createdAt)} · ${vnNum(a.recipients)} người`,
  emergency: isEmergencyAlert(a),
  resolved: !!a.resolvedAt,
  raw: a as ApiAlert | null,
});

const CHANNELS = ["Web Push (PWA)", "Realtime trong ứng dụng", "Yêu cầu xác nhận an toàn"] as const;

const HISTORY = [
  { id: "h1", k: "KHU VỰC", tone: "warn" as const, t: "Tạm ngắt điện khối nhà số 1, tầng 2–3", meta: "Hôm nay 08:00 · 860 người · 92% đã xem", emergency: false, resolved: false, raw: null as ApiAlert | null },
  { id: "h2", k: "LỚP", tone: "violet" as const, t: "Workshop đổi sang phòng P.308", meta: "Hôm nay 14:25 · 42 người · tự động từ sự cố", emergency: false, resolved: false, raw: null as ApiAlert | null },
  { id: "h3", k: "KHOA", tone: "success" as const, t: "Lịch bảo vệ đồ án đợt 1", meta: "Hôm qua · 1.120 người", emergency: false, resolved: false, raw: null as ApiAlert | null },
  { id: "h4", k: "TOÀN TRƯỜNG", tone: "neutral" as const, t: "Lịch nghỉ Tết Dương lịch 2027", meta: "Hôm qua · 6.480 người", emergency: false, resolved: false, raw: null as ApiAlert | null },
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
  useCategories(); // vẽ lại khi danh mục từ API về hoặc quản lý sửa danh mục
  // Mặc định loại "Khẩn cấp" (nút "Phát thông báo khẩn" và trang /admin/alerts đều mở form này).
  // Demo: điền sẵn kịch bản cháy xưởng theo thiết kế. Chế độ API: form trống – vẫn phải nhập nội dung
  // và bấm "Tôi xác nhận & phát cảnh báo" nên không thể phát nhầm bằng một cú bấm.
  const [type, setType] = useState<AlertType>("Khẩn cấp");
  const [title, setTitle] = useState(apiMode ? "" : EMERGENCY.title);
  const [body, setBody] = useState(apiMode ? "" : EMERGENCY.steps.join(" "));
  const [channels, setChannels] = useState<Record<string, boolean>>({
    "Web Push (PWA)": true,
    "Realtime trong ứng dụng": true,
    "Yêu cầu xác nhận an toàn": true,
  });
  const [sent, setSent] = useState(false);
  /** Tiêu chí người nhận (FR-ALERT-06): khu vực / khoa-lớp / người */
  const [zone, setZone] = useState<ZoneCode>(apiMode ? "MAIN" : "WORKSHOP");
  const [unit, setUnit] = useState("Khoa Kiến trúc");
  const [userId, setUserId] = useState("");
  const [level, setLevel] = useState(LEVELS[0]);
  /** Chế độ API: thông báo đang theo dõi realtime + lỗi gửi/kết thúc */
  const [trackedAlert, setTrackedAlert] = useState<ApiAlert | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"compose" | "history">("compose");
  const [previewOpen, setPreviewOpen] = useState(false);
  const alerts = useApp((s) => s.alerts);
  const reloadAlerts = useApp((s) => s.reloadAlerts);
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
    setChannels({
      "Web Push (PWA)": true,
      "Realtime trong ứng dụng": true,
      "Yêu cầu xác nhận an toàn": !!d.channels["Yêu cầu xác nhận an toàn"],
    });
  };
  const selectType = (next: AlertType) => {
    setType(next);
    if (next === "Khẩn cấp") {
      setLevel(LEVELS[0]);
    } else if (level === LEVELS[0]) {
      setLevel(LEVELS[2]);
    }
  };
  // Theo dõi realtime: số đã xem / an toàn / cần hỗ trợ cập nhật mỗi 2 giây
  const stats = useQuery({
    queryKey: ["alert-stats", trackedAlert?.id],
    queryFn: () => api<AlertStats>(`/alerts/${trackedAlert!.id}/stats`),
    enabled: apiMode && !!trackedAlert,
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
  const activeEmergencies = apiMode ? alerts.filter((a) => isEmergencyAlert(a) && !a.resolvedAt) : [];
  const history = apiMode ? alerts.slice(0, 15).map(historyOf) : HISTORY;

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
      setTrackedAlert({ ...r.alert, confirmedByName: useApp.getState().session?.user.name ?? null, myAck: null });
      writeDraft(null);
      setSent(true);
      await reloadAlerts();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không gửi được thông báo");
    } finally {
      setBusy(false);
    }
  };

  const resolveAlert = async (id: string) => {
    setResolvingId(id);
    setError(null);
    try {
      await api(`/alerts/${id}/resolve`, { body: {} });
      await reloadAlerts();
      if (trackedAlert?.id === id) {
        setTrackedAlert((prev) => (prev ? { ...prev, resolvedAt: new Date().toISOString() } : null));
        await stats.refetch();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không kết thúc được cảnh báo");
    } finally {
      setResolvingId(null);
    }
  };

  const figures: [string, string, string][] =
    apiMode && trackedAlert
      ? [
          [vnNum(stats.data?.recipients ?? trackedAlert.recipients), "Đã gửi", ""],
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

  const trackedResolved = !!(trackedAlert?.resolvedAt || stats.data?.resolvedAt);

  const previewCard = (
    <>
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
          <div className="mt-1 line-clamp-2 text-xs text-[#fecaca]">{body || "Nội dung hướng dẫn sẽ hiển thị ở đây."}</div>
        </div>
      </div>
      <Link href="/emergency" className="mt-2.5 inline-flex min-h-11 items-center text-[12.5px] font-semibold text-brand">
        Xem màn hình cảnh báo trên PWA
      </Link>
    </>
  );

  return (
    <AdminShell
      active="alerts"
      title="Thông báo & cảnh báo khẩn"
      subtitle="Gửi theo đối tượng và khu vực · Cảnh báo an toàn luôn cần người có thẩm quyền xác nhận"
    >
      <MobileTabs
        value={mobileTab}
        onChange={setMobileTab}
        tabs={[
          { key: "compose", label: "Soạn & phát" },
          { key: "history", label: "Đang bật & lịch sử", badge: activeEmergencies.length },
        ]}
      />

      {activeEmergencies.length > 0 && mobileTab === "compose" && (
        <button
          type="button"
          onClick={() => setMobileTab("history")}
          className="flex min-h-11 items-center justify-between gap-2 rounded-control border border-danger/35 bg-danger-soft/70 px-3.5 py-2 text-left text-xs font-semibold text-danger-strong lg:hidden"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
            Đang có {activeEmergencies.length} cảnh báo khẩn đang hiệu lực
          </span>
          <span className="underline">Quản lý</span>
        </button>
      )}

      {activeEmergencies.length > 0 && (
        <div className={cn(mobileTab !== "history" && "hidden lg:block")}>
          <Panel className="border-danger/40 bg-danger-soft/50">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <div className="flex items-center gap-2 text-sm font-bold text-danger-strong">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
              Cảnh báo khẩn đang hiệu lực ({activeEmergencies.length})
            </div>
            <span className="text-xs text-danger-strong">Người nhận sẽ bị khoá màn hình tới khi bấm “Tôi đã an toàn” hoặc bạn kết thúc cảnh báo.</span>
          </div>
          <ul className="flex flex-col gap-2">
            {activeEmergencies.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-danger/25 bg-white px-3.5 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[13.5px] font-bold text-ink">
                    <span className="font-mono text-xs text-danger">{a.id}</span>
                    <span className="truncate">{a.title}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-muted">
                    {a.area} · {formatAlertTime(a.createdAt)} · {vnNum(a.recipients)} người nhận
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="min-h-11"
                    onClick={() => {
                      setTrackedAlert(a);
                      setSent(true);
                      setMobileTab("compose");
                    }}
                  >
                    Theo dõi
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    className="min-h-11"
                    disabled={resolvingId === a.id}
                    onClick={() => void resolveAlert(a.id)}
                  >
                    {resolvingId === a.id ? "Đang đóng…" : "Kết thúc cảnh báo"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          </Panel>
        </div>
      )}

      <div className="flex flex-wrap items-start gap-4">
        <Panel className={cn("flex flex-[3_1_520px] flex-col gap-4", mobileTab !== "compose" && "hidden lg:flex")}>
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
                    onClick={() => selectType(t)}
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
            {CHANNELS.map((c) => {
              const autoChannel = c !== "Yêu cầu xác nhận an toàn";
              const forcedAck = c === "Yêu cầu xác nhận an toàn" && emergency;
              const locked = autoChannel || forcedAck;
              return (
                <label key={c} className={cn("flex min-h-11 items-center gap-2 text-[13px]", locked && "text-muted")}>
                  <input
                    type="checkbox"
                    checked={locked ? true : !!channels[c]}
                    disabled={locked}
                    onChange={(e) => setChannels({ ...channels, [c]: e.target.checked })}
                    className="h-[18px] w-[18px] accent-brand"
                  />
                  <span>
                    {c}
                    {forcedAck ? " (bắt buộc)" : autoChannel ? " (tự động)" : ""}
                  </span>
                </label>
              );
            })}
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
                  {categoryOf(report.category)?.name ?? report.category}, mức <b>{PRIORITY.EMERGENCY.label}</b> (độ tin cậy{" "}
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

          {!sent && !trackedAlert ? (
            <div className="flex flex-wrap gap-2.5">
              {error && (
                <p role="alert" className="basis-full rounded-[10px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
                  {error}
                </p>
              )}
              <Button variant={emergency ? "danger" : "primary"} size="lg" className="flex-[2_1_220px]" onClick={() => void send()} disabled={busy || !targetReady || !title.trim() || !body.trim()}>
                {emergency ? "Tôi xác nhận & phát cảnh báo" : "Gửi thông báo"}
              </Button>
              <Button type="button" variant="outline" size="lg" className="flex-[1_1_120px] lg:hidden" onClick={() => setPreviewOpen(true)}>
                <Eye size={16} aria-hidden />
                Xem trước
              </Button>
              <Button variant="outline" size="lg" className="flex-[1_1_120px]" onClick={saveDraft}>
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
            <div role="status" className="flex flex-col gap-4 rounded-control bg-ink p-4 text-white">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#b8c2d3]">
                <span>
                  {trackedAlert ? (
                    <>
                      <b className="text-white">{trackedAlert.id}</b> · {trackedAlert.title} · phát {formatAlertTime(trackedAlert.createdAt)} bởi{" "}
                      {trackedAlert.confirmedByName ?? "Phòng Quản trị"}
                    </>
                  ) : (
                    <>{apiMode ? "Đang tải cảnh báo vừa phát" : `Đã phát lúc ${EMERGENCY.at} bởi ${EMERGENCY.confirmedBy}`} · theo dõi realtime</>
                  )}
                </span>
                {trackedResolved && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success-ink">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                    Đã kết thúc
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-5">
                {figures.map(([v, l, c]) => (
                  <div key={l}>
                    <div className={cn("text-2xl font-bold tabular-nums", c)}>{v}</div>
                    <div className="text-xs text-[#b8c2d3]">{l}</div>
                  </div>
                ))}
              </div>

              {stats.data?.helpUsers && stats.data.helpUsers.length > 0 && (
                <div className="rounded-[10px] border border-danger/40 bg-danger-soft/20 p-3">
                  <div className="text-xs font-bold text-[#fca5a5]">Người bấm “Tôi cần hỗ trợ” ({stats.data.helpUsers.length})</div>
                  <ul className="mt-1.5 flex flex-col gap-1 text-xs text-white">
                    {stats.data.helpUsers.map((u) => (
                      <li key={u.id} className="flex items-center justify-between gap-2">
                        <span>
                          <b>{u.name}</b> · {u.unit}
                        </span>
                        <span className="tabular-nums text-[#fecaca]">{clockOf(u.at)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {error && (
                <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-4">
                {trackedAlert && isEmergencyAlert(trackedAlert) && !trackedResolved && (
                  <button
                    type="button"
                    disabled={resolvingId === trackedAlert.id}
                    onClick={() => void resolveAlert(trackedAlert.id)}
                    className="min-h-11 rounded-[10px] bg-danger px-3.5 text-xs font-semibold text-white hover:bg-danger-strong disabled:opacity-60"
                  >
                    {resolvingId === trackedAlert.id ? "Đang kết thúc…" : "Kết thúc cảnh báo"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSent(false);
                    setTrackedAlert(null);
                  }}
                  className="min-h-11 text-xs text-[#b8c2d3] underline"
                >
                  Soạn thông báo mới
                </button>
              </div>
            </div>
          )}
        </Panel>

        <aside className={cn("flex min-w-0 flex-[2_1_300px] flex-col gap-4", mobileTab !== "history" && "hidden lg:flex")}>
          <Panel title="Xem trước trên điện thoại" className="hidden lg:block">
            {previewCard}
          </Panel>
          <Panel title="Đã gửi gần đây">
            <ul className="flex max-h-[420px] flex-col overflow-y-auto">
              {history.map((h) => (
                <li key={h.id} className="flex items-start gap-2.5 border-b border-[#eef1f4] py-2.5 first:pt-0 last:border-0 last:pb-0">
                  <Badge tone={h.tone} pill={false} className="px-1.5 py-0.5 text-[10.5px]">
                    {h.k}
                  </Badge>
                  <div className="min-w-0 flex-1 text-[13px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {h.raw ? (
                        <button
                          type="button"
                          onClick={() => {
                            setTrackedAlert(h.raw);
                            setSent(true);
                            setMobileTab("compose");
                          }}
                          className="text-left font-medium text-ink hover:text-brand hover:underline"
                        >
                          {h.t}
                        </button>
                      ) : (
                        <span>{h.t}</span>
                      )}
                      {h.emergency && (
                        <Badge tone={h.resolved ? "neutral" : "danger"} pill={false} className="px-1.5 py-0 text-[10px]">
                          {h.resolved ? "Đã kết thúc" : "Đang bật"}
                        </Badge>
                      )}
                    </div>
                    <div className="text-[11.5px] text-muted">{h.meta}</div>
                  </div>
                  {h.raw && h.emergency && !h.resolved && (
                    <button
                      type="button"
                      disabled={resolvingId === h.id}
                      onClick={() => void resolveAlert(h.id)}
                      className="hit-44 shrink-0 text-xs font-semibold text-danger hover:underline disabled:opacity-50"
                    >
                      {resolvingId === h.id ? "Đóng…" : "Kết thúc"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </Panel>
        </aside>
      </div>

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} label="Xem trước trên điện thoại" title="Xem trước trên điện thoại" overlayClassName="lg:hidden">
        {previewCard}
      </Modal>
    </AdminShell>
  );
}
