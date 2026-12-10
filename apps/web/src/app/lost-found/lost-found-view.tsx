"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus, Search } from "lucide-react";
import { PhotoPlaceholder } from "@/components/incident-bits";
import { MobileShell, PageHeader, TabBar } from "@/components/mobile/shell";
import { PhotoPicker } from "@/components/photo-picker";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Badge, EmptyState, Input, Label, Textarea } from "@/components/ui/primitives";
import { apiMode, createLostFound, resolveLostFound, resolveMediaUrl } from "@/lib/api";
import { cn } from "@/lib/cn";
import { FOUND_ITEMS, LOST_STATE, SEEKING_ITEMS, type LostState } from "@/lib/future-data";

interface LostFoundCardItem {
  id: string;
  t: string;
  p: string;
  d: string;
  s: LostState;
  description: string | null;
  photoUrls: string[];
  kind: "FOUND" | "SEEKING";
}

export function LostFoundView() {
  const qc = useQueryClient();
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [place, setPlace] = useState("");
  const [description, setDescription] = useState("");
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [claimed, setClaimed] = useState<Record<string, boolean>>({});
  const [demoAdded, setDemoAdded] = useState<LostFoundCardItem[]>([]);
  const [previewItem, setPreviewItem] = useState<LostFoundCardItem | null>(null);

  const query = useQuery({
    queryKey: ["lost-found"],
    queryFn: () => fetchLostFoundList(),
    enabled: apiMode,
  });

  const resetForm = () => {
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
          kind: tab === 0 ? "FOUND" : "SEEKING",
          title: title.trim(),
          place: place.trim(),
          description: description.trim() || undefined,
          photoUrls,
        },
        crypto.randomUUID(),
      ),
    onSuccess: () => {
      setShowForm(false);
      resetForm();
      void qc.invalidateQueries({ queryKey: ["lost-found"] });
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : "Chưa đăng được tin, vui lòng thử lại.");
    },
  });

  const resolveMut = useMutation({
    mutationFn: (id: string) => resolveLostFound(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["lost-found"] }),
  });

  const allApi = query.data ?? [];
  const foundApi = allApi.filter((i) => i.kind === "FOUND");
  const seekingApi = allApi.filter((i) => i.kind === "SEEKING");

  const demoFound: LostFoundCardItem[] = [
    ...demoAdded.filter((i) => i.kind === "FOUND"),
    ...FOUND_ITEMS.map((i, idx) => ({ ...i, id: `demo-found-${idx}`, description: null, photoUrls: [], kind: "FOUND" as const })),
  ];
  const demoSeeking: LostFoundCardItem[] = [
    ...demoAdded.filter((i) => i.kind === "SEEKING"),
    ...SEEKING_ITEMS.map((i, idx) => ({ ...i, id: `demo-seeking-${idx}`, description: null, photoUrls: [], kind: "SEEKING" as const })),
  ];

  const list: LostFoundCardItem[] = apiMode
    ? (tab === 0 ? foundApi : seekingApi)
        .filter((i) => !q || `${i.title} ${i.place}`.toLowerCase().includes(q.toLowerCase()))
        .map((i) => ({
          id: i.id,
          t: i.title,
          p: i.place,
          d: i.createdAt.slice(0, 10),
          s: (i.status === "KEEPING" ? "keep" : i.status === "RETURNED" ? "back" : "lost") as LostState,
          description: i.description,
          photoUrls: i.photoUrls ?? [],
          kind: i.kind,
        }))
    : (tab === 0 ? demoFound : demoSeeking).filter((i) => !q || `${i.t} ${i.p}`.toLowerCase().includes(q.toLowerCase()));

  const foundCount = apiMode ? foundApi.length : demoFound.length;
  const seekingCount = apiMode ? seekingApi.length : demoSeeking.length;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingPhoto) return;
    const cleanTitle = title.trim();
    const cleanPlace = place.trim();
    if (cleanTitle.length < 2 || cleanPlace.length < 2) {
      setFormError("Vui lòng nhập tên đồ vật và địa điểm (tối thiểu 2 ký tự).");
      return;
    }
    setFormError(null);
    if (!apiMode) {
      const kind = tab === 0 ? ("FOUND" as const) : ("SEEKING" as const);
      setDemoAdded((prev) => [
        {
          id: `demo-new-${prev.length + 1}`,
          t: cleanTitle,
          p: cleanPlace,
          d: "Vừa đăng",
          s: kind === "FOUND" ? "keep" : "lost",
          description: description.trim() || null,
          photoUrls,
          kind,
        },
        ...prev,
      ]);
      setShowForm(false);
      resetForm();
      return;
    }
    createMut.mutate();
  };

  return (
    <MobileShell
      nav={<TabBar active="home" />}
      web={{
        active: "utilities",
        title: "Đồ thất lạc",
        sub: "Đồ nhặt được giữ tại Phòng Công tác sinh viên, tầng 1",
        back: "/utilities",
        backLabel: "Tiện ích",
      }}
    >
      <PageHeader title="Đồ thất lạc" back="/home" />

      <div className="flex flex-col gap-3 border-b border-line bg-white px-4 pb-3 pt-2 lg:flex-row lg:items-center lg:border-b-0 lg:bg-transparent lg:px-0 lg:pb-4 lg:pt-0">
        <div role="tablist" className="flex rounded-control bg-canvas p-1 lg:w-[280px] lg:border lg:border-line lg:bg-white">
          {[`Nhặt được (${foundCount})`, `Đang tìm (${seekingCount})`].map((label, i) => (
            <button
              key={label}
              role="tab"
              type="button"
              aria-selected={tab === i}
              onClick={() => setTab(i)}
              className={cn(
                "h-10 flex-1 rounded-[10px] text-[13px] font-semibold",
                tab === i ? "bg-white shadow-[0_1px_3px_rgba(14,23,38,.12)] lg:bg-canvas" : "text-muted",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="flex h-11 items-center gap-2 rounded-control bg-canvas px-3 text-muted lg:flex-1 lg:border lg:border-line lg:bg-white">
          <Search size={18} aria-hidden />
          <span className="sr-only">Tìm đồ vật</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm đồ vật, địa điểm…"
            className="h-full flex-1 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-muted"
          />
        </label>
        <Button className="hidden lg:inline-flex" onClick={() => setShowForm((v) => !v)}>
          <Plus size={18} aria-hidden />
          {tab === 0 ? "Đăng tin nhặt được đồ" : "Đăng tin tìm đồ"}
        </Button>
      </div>

      <div className="flex-1 p-4 lg:p-0">
        {showForm && (
          <form className="mb-4 flex flex-col gap-3 rounded-card border border-line bg-white p-3.5 lg:max-w-[560px] lg:p-4" onSubmit={handleCreateSubmit}>
            <div className="text-sm font-bold text-ink">{tab === 0 ? "Đăng tin nhặt được đồ" : "Đăng tin tìm đồ"}</div>

            <div>
              <Label htmlFor="lf-title">Tên đồ vật</Label>
              <Input
                id="lf-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Thẻ sinh viên, Chìa khoá, Bình nước…"
                maxLength={120}
                required
              />
            </div>

            <div>
              <Label htmlFor="lf-place">Địa điểm</Label>
              <Input
                id="lf-place"
                type="text"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                placeholder="VD: P.302, Thư viện tầng 8…"
                maxLength={120}
                required
              />
            </div>

            <div>
              <Label htmlFor="lf-desc">Mô tả thêm (không bắt buộc)</Label>
              <Textarea
                id="lf-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Màu sắc, đặc điểm nhận dạng hoặc nơi đang gửi giữ…"
                maxLength={400}
              />
            </div>

            <PhotoPicker
              photos={photoUrls}
              onChange={setPhotoUrls}
              onUploadingChange={setUploadingPhoto}
              max={3}
              label={tab === 0 ? "Ảnh đồ nhặt được" : "Ảnh minh hoạ (không bắt buộc)"}
              hint={tab === 0 ? "Chụp trực tiếp hoặc chọn tối đa 3 ảnh để chủ đồ dễ nhận diện." : "Thêm tối đa 3 ảnh nếu có ảnh đồ vật bị mất."}
              disabled={createMut.isPending}
            />

            {formError && (
              <p role="alert" className="text-xs text-danger">
                {formError}
              </p>
            )}

            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={createMut.isPending || uploadingPhoto} className="min-h-11 px-4">
                {uploadingPhoto ? "Đang tải ảnh..." : createMut.isPending ? "Đang đăng..." : "Đăng tin"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="min-h-11 px-4"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
              >
                Huỷ
              </Button>
            </div>
          </form>
        )}

        {list.length ? (
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {list.map((i) => {
              const st = LOST_STATE[i.s];
              const isClaimed = claimed[i.id];
              const firstPhoto = i.photoUrls[0];
              return (
                <li key={i.id} className="flex flex-col overflow-hidden rounded-card border border-line bg-white">
                  <div className="relative">
                    {firstPhoto ? (
                      <button
                        type="button"
                        onClick={() => setPreviewItem(i)}
                        aria-label={`Xem ảnh ${i.t}`}
                        className="block w-full text-left"
                      >
                        <img src={resolveMediaUrl(firstPhoto)} alt={i.t} className="h-[104px] w-full object-cover lg:h-[120px]" />
                        {i.photoUrls.length > 1 && (
                          <span className="absolute bottom-2 right-2 rounded-md bg-ink/75 px-1.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                            +{i.photoUrls.length - 1}
                          </span>
                        )}
                      </button>
                    ) : (
                      <PhotoPlaceholder className="h-[104px] rounded-none lg:h-[120px]" />
                    )}
                    <Badge tone={st.tone} pill={false} className="absolute left-2 top-2 lg:static lg:mx-3 lg:mt-3 lg:inline-flex">
                      {st.label}
                    </Badge>
                  </div>
                  <div className="flex flex-1 flex-col p-2.5 lg:p-3">
                    <div className="text-[13.5px] font-semibold leading-snug">{i.t}</div>
                    <div className="mt-0.5 text-xs text-muted">{i.p}</div>
                    {i.description && <p className="mt-1 line-clamp-2 text-xs text-muted">{i.description}</p>}
                    <div className="mt-1 flex items-center justify-between text-[11px] text-muted">
                      <span>{i.d}</span>
                      {apiMode && i.s !== "back" && (
                        <button
                          type="button"
                          onClick={() => resolveMut.mutate(i.id)}
                          className="inline-flex min-h-8 items-center gap-0.5 font-semibold text-brand"
                        >
                          <Check size={12} aria-hidden />
                          Đã trả
                        </button>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isClaimed && i.s === "keep"}
                      onClick={() => {
                        if (i.s === "keep" && !isClaimed) {
                          setClaimed((prev) => ({ ...prev, [i.id]: true }));
                          return;
                        }
                        setPreviewItem(i);
                      }}
                      className="mt-3 hidden w-full lg:inline-flex"
                    >
                      {i.s === "back" ? "Đã trao trả" : isClaimed ? "Đã gửi xác nhận" : i.s === "keep" ? "Đây là đồ của tôi" : "Xem chi tiết"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="Không tìm thấy đồ vật" hint="Thử từ khoá khác hoặc đăng tin để mọi người cùng tìm." />
        )}
      </div>

      <div className="sticky bottom-0 border-t border-line bg-white px-4 pb-6 pt-3 lg:hidden">
        <Button size="lg" className="w-full" onClick={() => setShowForm((v) => !v)}>
          <Plus size={18} aria-hidden />
          {tab === 0 ? "Đăng tin nhặt được đồ" : "Đăng tin tìm đồ"}
        </Button>
      </div>

      <Modal open={!!previewItem} onClose={() => setPreviewItem(null)} label={previewItem?.t ?? "Chi tiết đồ vật"} title={previewItem?.t}>
        {previewItem && (
          <div className="flex flex-col gap-3">
            {previewItem.photoUrls.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
                {previewItem.photoUrls.map((url, idx) => (
                  <img
                    key={`${url}-${idx}`}
                    src={resolveMediaUrl(url)}
                    alt={`${previewItem.t} ${idx + 1}`}
                    className={cn("w-full rounded-control border border-line object-cover", previewItem.photoUrls.length === 1 ? "max-h-[340px] sm:col-span-2" : "h-[180px]")}
                  />
                ))}
              </div>
            )}
            <div className="flex flex-col gap-1 text-sm">
              <div className="font-semibold text-ink">Địa điểm: {previewItem.p}</div>
              <div className="text-xs text-muted">Thời gian đăng: {previewItem.d}</div>
              {previewItem.description && <p className="mt-1 text-sm leading-relaxed text-ink">{previewItem.description}</p>}
            </div>
          </div>
        )}
      </Modal>
    </MobileShell>
  );
}

async function fetchLostFoundList() {
  const { fetchLostFound } = await import("@/lib/api");
  return fetchLostFound();
}
