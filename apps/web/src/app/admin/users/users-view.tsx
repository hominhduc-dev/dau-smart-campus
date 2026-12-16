"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Lock, LockOpen, Minus, Plus } from "lucide-react";
import { MobileTabs } from "@/components/admin/mobile-tabs";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/primitives";
import { api, apiMode, type ApiUser } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useApp } from "@/lib/store";
import type { Role } from "@/lib/types";
import { type NewUser, UserForm } from "./user-form";

const ROLES = ["Sinh viên", "Giảng viên", "Nhân viên", "Quản lý"] as const;
type RoleLabel = (typeof ROLES)[number];
const ROLE_TONE: Record<RoleLabel, "brand" | "violet" | "success" | "dark"> = {
  "Sinh viên": "brand",
  "Giảng viên": "violet",
  "Nhân viên": "success",
  "Quản lý": "dark",
};

/** Tài khoản demo – cùng dạng dữ liệu với GET /users */
const DEMO_USERS: ApiUser[] = [
  { id: "u-sv1", name: "Nguyễn Minh Anh", email: "minhanh_230001@dau.edu.vn", role: "STUDENT", unit: "Lớp 23KT2", active: true, team: null, openTasks: 0 },
  { id: "u-sv-demo", name: "Nguyễn Bảo Minh", email: "sv1@dau.edu.vn", role: "STUDENT", unit: "Lớp 23CNTT1", active: true, team: null, openTasks: 0 },
  { id: "u-sv2", name: "Lê Hoàng Phúc", email: "phuc_230002@dau.edu.vn", role: "STUDENT", unit: "Lớp 23KT2", active: true, team: null, openTasks: 0 },
  { id: "u-gv1", name: "TS. Đỗ Thanh Tùng", email: "gv@dau.edu.vn", role: "LECTURER", unit: "Khoa Kiến trúc", active: true, team: null, openTasks: 0 },
  { id: "u-ktv1", name: "Trần Văn B", email: "ktv1@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ kỹ thuật AV", active: true, team: "Tổ kỹ thuật AV", openTasks: 2 },
  { id: "u-ktv2", name: "Hoàng Văn F", email: "ktv2@dau.edu.vn", role: "TECHNICIAN", unit: "Tổ điện nước", active: true, team: "Tổ điện nước", openTasks: 0 },
  { id: "u-ql1", name: "Phòng Quản trị", email: "ql1@dau.edu.vn", role: "MANAGER", unit: "Phòng Quản trị", active: true, team: null, openTasks: 0 },
  { id: "u-sv3", name: "Phạm Thu Hà", email: "ha_230003@dau.edu.vn", role: "STUDENT", unit: "Lớp 23KT1", active: false, team: null, openTasks: 0 },
];

const ROLE_LABEL: Record<Role, RoleLabel> = { STUDENT: "Sinh viên", LECTURER: "Giảng viên", TECHNICIAN: "Nhân viên", MANAGER: "Quản lý" };
/** Tài khoản → dòng bảng; KTV có việc đang mở hiện "Đang làm nhiệm vụ" */
const toRow = (u: ApiUser) => ({
  id: u.id,
  active: u.active,
  openTasks: u.openTasks,
  n: u.name,
  e: u.email,
  r: ROLE_LABEL[u.role],
  dep: u.team ?? u.unit,
  s: !u.active ? "Tạm khoá" : u.openTasks > 0 ? `Đang làm nhiệm vụ · ${u.openTasks} việc` : "Hoạt động",
});

/** 0 = không, 1 = đầy đủ, 2 = giới hạn */
type Level = 0 | 1 | 2;
const INITIAL: [string, Level[]][] = [
  ["Báo cáo sự cố", [1, 1, 1, 1]],
  ["Theo dõi & xác nhận sự cố của mình", [1, 1, 1, 1]],
  // Quản lý: chỉ tạm hoãn / tiếp tục / xác nhận thay người báo (domain/lifecycle.ts) → giới hạn
  ["Xử lý sự cố được giao", [0, 0, 1, 2]],
  ["Điều phối nhân viên", [0, 0, 0, 1]],
  ["Chat theo sự cố", [1, 1, 1, 1]],
  ["Nhận thông báo khu vực", [1, 1, 1, 1]],
  ["Phát thông báo khẩn", [0, 0, 0, 1]],
  ["Quản lý cơ sở vật chất & QR", [0, 0, 2, 1]],
  ["Hạn xử lý & danh mục", [0, 0, 0, 1]],
  // Mọi route quản trị là @Roles("MANAGER") (admin.module.ts)
  ["Dashboard quản trị", [0, 0, 0, 1]],
  ["Xem nhật ký hệ thống", [0, 0, 0, 1]],
];
const LEVEL_TEXT = ["Không có quyền", "Đầy đủ", "Giới hạn"];

export function UsersView() {
  const [m, setM] = useState(INITIAL);
  const me = useApp((s) => s.session?.user.id ?? "u-ql1");
  // Chế độ API: GET /users (không trả mật khẩu)
  const live = useQuery({ queryKey: ["users"], queryFn: () => api<ApiUser[]>("/users"), enabled: apiMode });
  const [demoUsers, setDemoUsers] = useState(DEMO_USERS);
  const rows = (apiMode ? (live.data ?? []) : demoUsers).map(toRow);
  /** Khoá idempotency sinh khi mở form, giữ qua mọi lần bấm "Tạo" của cùng form */
  const [formKey, setFormKey] = useState<string | null>(null);
  const [rowError, setRowError] = useState<{ id: string; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"users" | "matrix">("users");
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<"Tất cả" | RoleLabel>("Tất cả");
  const filteredRows = rows.filter((u) => {
    const okRole = roleFilter === "Tất cả" || u.r === roleFilter;
    const okQ = !q || `${u.n} ${u.e} ${u.dep}`.toLowerCase().includes(q.toLowerCase());
    return okRole && okQ;
  });

  /** POST /users (Idempotency-Key) → user.created; trả mật khẩu tạm (null khi gửi lại) */
  const addUser = async (u: NewUser) => {
    if (!formKey) return null;
    if (!apiMode) {
      setDemoUsers((list) => [
        ...list,
        { id: `u-${formKey.slice(0, 8)}`, ...u, active: true, team: u.role === "TECHNICIAN" ? u.unit : null, openTasks: 0 },
      ]);
      return formKey.replace(/-/g, "").slice(0, 12);
    }
    const r = await api<{ tempPassword: string | null }>("/users", { body: u, headers: { "Idempotency-Key": formKey } });
    await live.refetch();
    return r.tempPassword;
  };

  /** PATCH /users/:id { active } → user.updated (khoá có hiệu lực ngay, ngắt realtime) */
  const toggle = async (id: string, active: boolean) => {
    setRowError(null);
    setBusy(id);
    try {
      if (apiMode) {
        await api(`/users/${id}`, { method: "PATCH", body: { active } });
        await live.refetch();
      } else {
        const u = demoUsers.find((x) => x.id === id);
        if (!active && u?.openTasks) throw new Error(`Còn ${u.openTasks} việc đang giao cho tài khoản này – phân công lại trước khi khoá`);
        setDemoUsers((list) => list.map((x) => (x.id === id ? { ...x, active } : x)));
      }
    } catch (e) {
      setRowError({ id, text: e instanceof Error ? e.message : "Không đổi được trạng thái" });
    } finally {
      setBusy(null);
    }
  };
  const flip = (ri: number, ci: number) =>
    setM(m.map(([f, v], i) => [f, i === ri ? v.map((x, j) => (j === ci ? (((x + 1) % 3) as Level) : x)) : v]));

  return (
    <AdminShell
      active="users"
      title="Tài khoản & phân quyền"
      subtitle={`${apiMode ? (live.data?.length ?? 0).toLocaleString("vi-VN") : "7.214"} tài khoản · Phân quyền theo vai trò (RBAC)`}
      actions={
        <Button onClick={() => setFormKey(crypto.randomUUID())} disabled={!!formKey}>
          <Plus size={16} aria-hidden />
          Thêm tài khoản
        </Button>
      }
    >
      <MobileTabs
        value={mobileTab}
        onChange={setMobileTab}
        tabs={[
          { key: "users", label: "Người dùng", badge: filteredRows.length },
          { key: "matrix", label: "Ma trận quyền" },
        ]}
      />

      <div className="flex flex-wrap items-start gap-4">
        <Panel title="Người dùng" className={cn("flex-[1_1_460px] px-2 pb-2", mobileTab !== "users" && "hidden lg:block")}>
          <div className="mb-3 flex flex-col gap-2 px-2">
            <label htmlFor="user-search" className="sr-only">
              Tìm người dùng
            </label>
            <input
              id="user-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm họ tên, email, đơn vị…"
              className="h-11 w-full rounded-[10px] border border-line-strong bg-white px-3 text-[13px]"
            />
            <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Lọc theo vai trò">
              {(["Tất cả", ...ROLES] as const).map((r) => {
                const active = roleFilter === r;
                return (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRoleFilter(r)}
                    className={cn(
                      "hit-44 relative h-8 shrink-0 rounded-full border px-3 text-xs font-semibold",
                      active ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:text-ink",
                    )}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          {rowError && (
            <p role="alert" className="mx-2 mb-2 rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger-strong">
              {rows.find((r) => r.id === rowError.id)?.n}: {rowError.text}
            </p>
          )}

          {/* Mobile cards người dùng */}
          <div className="divide-y divide-[#eef1f4] px-2 md:hidden">
            {filteredRows.map((u) => (
              <div key={u.id} className="flex items-start justify-between gap-2.5 py-3 first:pt-1 last:pb-1">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <b className="text-[14px] text-ink">{u.n}</b>
                    <Badge tone={ROLE_TONE[u.r]} pill={false}>
                      {u.r}
                    </Badge>
                  </div>
                  <div className="truncate text-xs text-muted">{u.e}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs">
                    <span className="text-muted">{u.dep}</span>
                    <span className="text-muted">·</span>
                    <span className={cn(u.s === "Tạm khoá" ? "font-semibold text-danger" : "text-success")}>{u.s}</span>
                  </div>
                </div>
                {u.id !== me && (
                  <button
                    type="button"
                    disabled={busy === u.id}
                    onClick={() => void toggle(u.id, !u.active)}
                    aria-label={`${u.active ? "Khoá" : "Mở khoá"} tài khoản ${u.n}`}
                    title={u.active ? "Khoá tài khoản" : "Mở khoá tài khoản"}
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-control border border-line hover:bg-canvas disabled:opacity-60",
                      u.active ? "text-muted hover:text-danger" : "text-danger hover:text-ink",
                    )}
                  >
                    {u.active ? <Lock size={16} aria-hidden /> : <LockOpen size={16} aria-hidden />}
                  </button>
                )}
              </div>
            ))}
            {filteredRows.length === 0 && <p className="py-6 text-center text-[13px] text-muted">Không có tài khoản khớp bộ lọc.</p>}
          </div>

          <div className="hidden md:block">
            <Table head={["Họ tên", "Vai trò", "Đơn vị", "Trạng thái", ""]}>
              {filteredRows.map((u) => (
                <tr key={u.id}>
                  <Td>
                    <b>{u.n}</b>
                    <div className="text-[11.5px] text-muted">{u.e}</div>
                  </Td>
                  <Td>
                    <Badge tone={ROLE_TONE[u.r]} pill={false}>
                      {u.r}
                    </Badge>
                  </Td>
                  <Td className="whitespace-nowrap text-muted">{u.dep}</Td>
                  <Td className={cn("whitespace-nowrap", u.s === "Tạm khoá" ? "font-semibold text-danger" : "text-success")}>{u.s}</Td>
                  <Td>
                    {u.id !== me && (
                      <button
                        type="button"
                        disabled={busy === u.id}
                        onClick={() => void toggle(u.id, !u.active)}
                        aria-label={`${u.active ? "Khoá" : "Mở khoá"} tài khoản ${u.n}`}
                        title={u.active ? "Khoá tài khoản" : "Mở khoá tài khoản"}
                        className={cn(
                          "flex size-11 items-center justify-center rounded-control hover:bg-canvas disabled:opacity-60",
                          u.active ? "text-muted hover:text-danger" : "text-danger hover:text-ink",
                        )}
                      >
                        {u.active ? <Lock size={16} aria-hidden /> : <LockOpen size={16} aria-hidden />}
                      </button>
                    )}
                  </Td>
                </tr>
              ))}
            </Table>
          </div>
        </Panel>

        <Panel
          title="Ma trận quyền"
          action={
            <span className="text-xs text-muted">{apiMode ? "Quyền gắn với vai trò, kiểm tra ở máy chủ" : "Bấm ô để đổi: đầy đủ → không → giới hạn"}</span>
          }
          className={cn("flex-[1_1_460px] px-2 pb-2", mobileTab !== "matrix" && "hidden lg:block")}
        >
          <Table head={["Chức năng", ...ROLES.map((r) => <span key={r} className="block text-center">{r}</span>)]}>
            {m.map(([f, vals], ri) => (
              <tr key={f}>
                <Td className="py-2">{f}</Td>
                {vals.map((v, ci) => (
                  <Td key={ci} className="py-1.5 text-center">
                    {(() => {
                      const look = cn(
                        "hit-44 relative inline-flex h-9 w-11 items-center justify-center rounded-lg border text-xs font-bold",
                        v === 1 && "border-brand/30 bg-brand-soft text-brand",
                        v === 2 && "border-accent/30 bg-warn-soft text-accent-ink",
                        v === 0 && "border-line bg-white text-subtle",
                      );
                      const icon = v === 1 ? <Check size={15} aria-hidden /> : v === 2 ? "½" : <Minus size={15} aria-hidden />;
                      const label = `${f} – ${ROLES[ci]}: ${LEVEL_TEXT[v]}`;
                      // Chế độ API: ma trận phản ánh @Roles của API – chỉ đọc (D29)
                      return apiMode ? (
                        <span role="img" aria-label={label} className={look}>
                          {icon}
                        </span>
                      ) : (
                        <button type="button" aria-label={label} onClick={() => flip(ri, ci)} className={look}>
                          {icon}
                        </button>
                      );
                    })()}
                  </Td>
                ))}
              </tr>
            ))}
          </Table>
          <div className="flex flex-wrap gap-4 px-3 pt-3 text-xs text-muted">
            <span className="flex items-center gap-1.5"><Check size={13} className="text-brand" aria-hidden />Đầy đủ</span>
            <span className="flex items-center gap-1.5"><b className="text-accent-ink">½</b>Giới hạn (một phần thao tác)</span>
            <span className="flex items-center gap-1.5"><Minus size={13} aria-hidden />Không có quyền</span>
          </div>
        </Panel>
      </div>

      <Modal open={!!formKey} onClose={() => setFormKey(null)} label="Thêm tài khoản" title="Thêm tài khoản">
        {formKey && <UserForm key={formKey} onSave={addUser} onClose={() => setFormKey(null)} />}
      </Modal>
    </AdminShell>
  );
}
