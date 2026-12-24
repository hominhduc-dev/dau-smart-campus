"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { MobileTabs } from "@/components/admin/mobile-tabs";
import { AdminShell, Kpi, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { PhotoPicker } from "@/components/photo-picker";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Badge, ChipGroup, EmptyState, Input, Label, Textarea } from "@/components/ui/primitives";
import { apiMode, createLostFound, fetchLostFound, resolveLostFound, resolveMediaUrl } from "@/lib/api";
import { cn } from "@/lib/cn";
import { ADMIN_LOST_AI_MATCHES, ADMIN_LOST_ITEMS } from "@/lib/future-data";

const FILTERS = ["Tất cả", "Nhặt được", "Báo mất"] as const;

interface AdminLostRow {
  id: string;
  item: string;
  place: string;
  date: string;
  poster: string;
  kind: "Nhặt được" | "Báo mất";
  status: "Đang giữ" | "Báo mất" | "Đã trả";
  tone: "brand" | "warn" | "success";
  action: string;
  canResolve: boolean;
  photoUrls: string[];
  description: string | null;
}

export function AdminLostFoundView() {
  // Ghép cặp AI chưa có backend (ngoài phạm vi, D07): chỉ trình diễn ở chế độ giả lập
  const aiMatches = apiMode ? [] : ADMIN_LOST_AI_MATCHES;
  const qc = useQueryClient();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Tất cả");
  const [matched, setMatched] = useState<Record<string, boolean>>({});
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [place, setPlace] = useState("");
  const [description, setDescription] = useState("");
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [demoAdded, setDemoAdded] = useState<AdminLostRow[]>([]);
  const [previewRow, setPreviewRow] = useState<AdminLostRow | null>(null);
  const [mobileTab, setMobileTab] = useState<"list" | "ai">("list");

  const { data: remoteItems } = useQuery({
    queryKey: ["lost-found"],
    queryFn: () => fetchLostFound(),
    enabled: apiMode,
  });

  const resetCreateForm = () => {
    setTitle("");
    setPlace("");
    setDescription("");
    setPhotoUrls([]);
    setFormError(null);
  };

  const createMut = useMutation({
    mutationFn: () =>
      createLostFound(
        {
          kind: "FOUND",
          title: title.trim(),
          place: place.trim(),
          description: description.trim() || undefined,
          photoUrls,
        },
        crypto.randomUUID(),
      ),
    onSuccess: () => {
      setCreateOpen(false);
      resetCreateForm();
      void qc.invalidateQueries({ queryKey: ["lost-found"] });
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : "Chưa nhập được đồ nhặt được.");
    },
  });

  const resolveMut = useMutation({
    mutationFn: (id: string) => resolveLostFound(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["lost-found"] }),
  });

  const source: AdminLostRow[] =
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
          photoUrls: i.photoUrls ?? [],
          description: i.description,
        }))
      : [
          ...demoAdded,
          ...ADMIN_LOST_ITEMS.map((r) => ({
            ...r,
            tone: r.tone === "success" ? ("success" as const) : r.tone === "warn" ? ("warn" as const) : ("brand" as const),
            canResolve: false,
            photoUrls: [],
            description: null,
          })),
        ];

  const rows = source.filter((r) => filter === "Tất cả" || r.kind === filter);

  const handleAdminCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingPhoto) return;
    const cleanTitle = title.trim();
    const cleanPlace = place.trim();
    if (cleanTitle.length < 2 || cleanPlace.length < 2) {
      setFormError("Vui lòng nhập tên đồ vật và nơi nhặt được (tối thiểu 2 ký tự).");
      return;
    }
    setFormError(null);
    if (!apiMode) {
      setDemoAdded((prev) => [
        {
          id: `TL-NEW-${prev.length + 1}`,
          item: cleanTitle,
          place: cleanPlace,
          date: "Vừa nhập",
          poster: "Phòng Công tác SV",
          kind: "Nhặt được",
          status: "Đang giữ",
          tone: "brand",
          action: "Hẹn trả",
          canResolve: false,
          photoUrls,
          description: description.trim() || null,
        },
        ...prev,
      ]);
      setCreateOpen(false);
      resetCreateForm();
      return;
    }
    createMut.mutate();
  };

  return (
    <AdminShell
      active="lostFound"
      title="Đồ thất lạc"
      subtitle="Tin do sinh viên, giảng viên đăng · đồ đang giữ tại Phòng Công tác SV"
      actions={
        <Button onClick={() => setCreateOpen(true)}>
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

      <MobileTabs
        value={mobileTab}
        onChange={setMobileTab}
        tabs={[
          { key: "list", label: "Danh sách", badge: rows.length },
          { key: "ai", label: "Ghép cặp AI", badge: aiMatches.length },
        ]}
      />

      <div className="flex flex-wrap items-start gap-4">
        <Panel className={cn("flex-[2_1_560px] px-2 pb-2 pt-3", mobileTab !== "list" && "hidden lg:block")}>
          <div className="px-3 pb-3">
            <ChipGroup options={FILTERS} value={filter} onChange={setFilter} />
          </div>

          {/* Mobile cards đồ thất lạc */}
          <div className="divide-y divide-[#eef1f4] px-2 md:hidden">
            {rows.map((r) => (
              <div key={r.id} className="flex flex-col gap-2 py-3 first:pt-1 last:pb-1">
                <div className="flex items-start gap-3">
                  {r.photoUrls[0] && (
                    <button
                      type="button"
                      onClick={() => setPreviewRow(r)}
                      aria-label={`Xem ảnh ${r.item}`}
                      className="shrink-0 overflow-hidden rounded-lg border border-line"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={resolveMediaUrl(r.photoUrls[0])} alt={r.item} className="h-14 w-14 object-cover" />
                    </button>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-xs text-muted">{r.id}</span>
                      <Badge tone={r.tone} className="shrink-0">
                        {r.status}
                      </Badge>
                    </div>
                    <div className="mt-0.5 text-[14px] font-semibold text-ink">{r.item}</div>
                    <div className="mt-0.5 text-xs text-muted">
                      {r.place} · {r.date} · {r.poster}
                    </div>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11 w-full"
                  disabled={apiMode && (!r.canResolve || resolveMut.isPending)}
                  onClick={() => {
                    if (apiMode && r.canResolve) resolveMut.mutate(r.id);
                  }}
                >
                  {r.action}
                </Button>
              </div>
            ))}
            {rows.length === 0 && <p className="py-6 text-center text-[13px] text-muted">Chưa có tin phù hợp bộ lọc.</p>}
          </div>

          <div className="hidden md:block">
            <Table head={["Mã", "Đồ vật", "Nơi tìm / mất", "Ngày", "Người đăng", "Trạng thái", ""]}>
              {rows.map((r) => (
                <tr key={r.id}>
                  <Td className="whitespace-nowrap font-mono text-xs text-muted">{r.id}</Td>
                  <Td className="font-semibold">
                    <div className="flex items-center gap-2.5">
                      {r.photoUrls[0] && (
                        <button
                          type="button"
                          onClick={() => setPreviewRow(r)}
                          aria-label={`Xem ảnh ${r.item}`}
                          className="shrink-0 overflow-hidden rounded-lg border border-line"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={resolveMediaUrl(r.photoUrls[0])} alt={r.item} className="h-10 w-10 object-cover" />
                        </button>
                      )}
                      <span>{r.item}</span>
                    </div>
                  </Td>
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
          </div>
        </Panel>

        <Panel title="Ghép cặp gợi ý (AI)" className={cn("flex-[1_1_300px]", mobileTab !== "ai" && "hidden lg:block")}>
          <p className="mb-3 text-xs text-muted">So khớp mô tả, ảnh và vị trí giữa tin báo mất và đồ nhặt được.</p>
          <div className="flex flex-col gap-2.5">
            {aiMatches.length === 0 && (
              <EmptyState title="Chưa có gợi ý ghép cặp" hint="Ghép cặp tự động trên dữ liệu thật thuộc hướng phát triển; hiện quản lý tự đối chiếu tin báo mất và đồ nhặt được." />
            )}
            {aiMatches.map((m) => (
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

      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          resetCreateForm();
        }}
        label="Nhập đồ nhặt được"
        title="Nhập đồ nhặt được"
      >
        <form onSubmit={handleAdminCreate} className="flex flex-col gap-3">
          <div>
            <Label htmlFor="admin-lf-title">Tên đồ vật</Label>
            <Input
              id="admin-lf-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Thẻ sinh viên, Chìa khoá, Tai nghe…"
              maxLength={120}
              required
            />
          </div>
          <div>
            <Label htmlFor="admin-lf-place">Nơi nhặt được</Label>
            <Input
              id="admin-lf-place"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              placeholder="VD: P.302, Thư viện tầng 8…"
              maxLength={120}
              required
            />
          </div>
          <div>
            <Label htmlFor="admin-lf-desc">Mô tả thêm (không bắt buộc)</Label>
            <Textarea
              id="admin-lf-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Đặc điểm nhận dạng hoặc nơi đang giữ…"
              maxLength={400}
            />
          </div>
          <PhotoPicker
            photos={photoUrls}
            onChange={setPhotoUrls}
            onUploadingChange={setUploadingPhoto}
            max={3}
            label="Ảnh đồ nhặt được"
            hint="Chụp trực tiếp bằng camera hoặc chọn tối đa 3 ảnh."
            disabled={createMut.isPending}
          />
          {formError && (
            <p role="alert" className="text-xs text-danger">
              {formError}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCreateOpen(false);
                resetCreateForm();
              }}
            >
              Huỷ
            </Button>
            <Button type="submit" disabled={createMut.isPending || uploadingPhoto}>
              {uploadingPhoto ? "Đang tải ảnh..." : createMut.isPending ? "Đang lưu..." : "Lưu đồ nhặt được"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!previewRow} onClose={() => setPreviewRow(null)} label={previewRow?.item ?? "Ảnh đồ vật"} title={previewRow?.item}>
        {previewRow && (
          <div className="flex flex-col gap-3">
            <div className="grid gap-2 sm:grid-cols-2">
              {previewRow.photoUrls.map((url, idx) => (
                <img
                  key={`${url}-${idx}`}
                  src={resolveMediaUrl(url)}
                  alt={`${previewRow.item} ${idx + 1}`}
                  className={previewRow.photoUrls.length === 1 ? "max-h-[340px] w-full rounded-control border border-line object-cover sm:col-span-2" : "h-[180px] w-full rounded-control border border-line object-cover"}
                />
              ))}
            </div>
            <div className="text-xs text-muted">
              {previewRow.place} · {previewRow.date} · {previewRow.poster}
            </div>
            {previewRow.description && <p className="text-sm text-ink">{previewRow.description}</p>}
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
