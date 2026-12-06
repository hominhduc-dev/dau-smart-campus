"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus, Search } from "lucide-react";
import { PhotoPlaceholder } from "@/components/incident-bits";
import { MobileShell, PageHeader, TabBar } from "@/components/mobile/shell";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { apiMode, createLostFound, fetchLostFound, resolveLostFound } from "@/lib/api";
import { cn } from "@/lib/cn";
import { FOUND_ITEMS, LOST_STATE, SEEKING_ITEMS, type LostState } from "@/lib/future-data";

export function LostFoundView() {
  const qc = useQueryClient();
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [place, setPlace] = useState("");
  const [claimed, setClaimed] = useState<Record<string, boolean>>({});

  const query = useQuery({
    queryKey: ["lost-found"],
    queryFn: () => fetchLostFound(),
    enabled: apiMode,
  });

  const createMut = useMutation({
    mutationFn: () =>
      createLostFound({ kind: tab === 0 ? "FOUND" : "SEEKING", title: title.trim(), place: place.trim() }, crypto.randomUUID()),
    onSuccess: () => {
      setShowForm(false);
      setTitle("");
      setPlace("");
      void qc.invalidateQueries({ queryKey: ["lost-found"] });
    },
  });

  const resolveMut = useMutation({
    mutationFn: (id: string) => resolveLostFound(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["lost-found"] }),
  });

  const allApi = query.data ?? [];
  const foundApi = allApi.filter((i) => i.kind === "FOUND");
  const seekingApi = allApi.filter((i) => i.kind === "SEEKING");

  const list = apiMode
    ? (tab === 0 ? foundApi : seekingApi)
        .filter((i) => !q || `${i.title} ${i.place}`.toLowerCase().includes(q.toLowerCase()))
        .map((i) => ({
          id: i.id,
          t: i.title,
          p: i.place,
          d: i.createdAt.slice(0, 10),
          s: (i.status === "KEEPING" ? "keep" : i.status === "RETURNED" ? "back" : "lost") as LostState,
        }))
    : (tab === 0 ? FOUND_ITEMS : SEEKING_ITEMS)
        .filter((i) => !q || `${i.t} ${i.p}`.toLowerCase().includes(q.toLowerCase()))
        .map((i, idx) => ({ ...i, id: `demo-${idx}` }));

  const foundCount = apiMode ? foundApi.length : FOUND_ITEMS.length;
  const seekingCount = apiMode ? seekingApi.length : SEEKING_ITEMS.length;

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
        <div role="tablist" className="flex rounded-control bg-[#f1f3f6] p-1 lg:w-[280px] lg:border lg:border-line lg:bg-white">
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
        <label className="flex h-11 items-center gap-2 rounded-control bg-[#f1f3f6] px-3 text-muted lg:flex-1 lg:border lg:border-line lg:bg-white">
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
          <form
            className="mb-4 flex flex-col gap-2.5 rounded-card border border-line bg-white p-3 lg:max-w-[520px]"
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim() || !place.trim()) return;
              if (!apiMode) {
                setShowForm(false);
                return;
              }
              createMut.mutate();
            }}
          >
            <div className="text-sm font-bold">{tab === 0 ? "Đăng tin nhặt được đồ" : "Đăng tin tìm đồ"}</div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tên đồ vật (VD: Thẻ sinh viên, Chìa khoá)..."
              className="h-10 rounded-control border border-line-strong px-3 text-sm"
              required
            />
            <input
              type="text"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              placeholder="Địa điểm (VD: P.302, Thư viện tầng 8)..."
              className="h-10 rounded-control border border-line-strong px-3 text-sm"
              required
            />
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={createMut.isPending}>
                Đăng tin
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setShowForm(false)}>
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
              return (
                <li key={i.id} className="flex flex-col overflow-hidden rounded-card border border-line bg-white">
                  <div className="relative">
                    <PhotoPlaceholder className="h-[104px] rounded-none lg:h-[120px]" />
                    <Badge tone={st.tone} pill={false} className="absolute left-2 top-2 lg:static lg:mx-3 lg:mt-3 lg:inline-flex">
                      {st.label}
                    </Badge>
                  </div>
                  <div className="flex flex-1 flex-col p-2.5 lg:p-3">
                    <div className="text-[13.5px] font-semibold leading-snug">{i.t}</div>
                    <div className="mt-0.5 text-xs text-muted">{i.p}</div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-muted">
                      <span>{i.d}</span>
                      {apiMode && i.s !== "back" && (
                        <button
                          type="button"
                          onClick={() => resolveMut.mutate(i.id)}
                          className="inline-flex items-center gap-0.5 font-semibold text-brand"
                        >
                          <Check size={12} aria-hidden />
                          Đã trả
                        </button>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isClaimed || i.s === "back"}
                      onClick={() => setClaimed((prev) => ({ ...prev, [i.id]: true }))}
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
    </MobileShell>
  );
}
