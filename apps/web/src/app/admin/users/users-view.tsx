"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Table, Td } from "@/components/admin/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { api, apiMode, type ApiUser } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { Role } from "@/lib/types";

const ROLES = ["Sinh viên", "Giảng viên", "Nhân viên", "Quản lý"] as const;
type RoleLabel = (typeof ROLES)[number];
const ROLE_TONE: Record<RoleLabel, "brand" | "violet" | "success" | "dark"> = {
  "Sinh viên": "brand",
  "Giảng viên": "violet",
  "Nhân viên": "success",
  "Quản lý": "dark",
};

const USERS: { n: string; e: string; r: RoleLabel; dep: string; s: string }[] = [
  { n: "Nguyễn Minh Anh", e: "minhanh@st.dau.edu.vn", r: "Sinh viên", dep: "Lớp 23KT2", s: "Hoạt động" },
  { n: "Lê Hoàng Phúc", e: "phuc.lh@st.dau.edu.vn", r: "Sinh viên", dep: "Lớp 23KT2", s: "Hoạt động" },
  { n: "TS. Đỗ Thanh Tùng", e: "tung.dt@dau.edu.vn", r: "Giảng viên", dep: "Khoa Kiến trúc", s: "Hoạt động" },
  { n: "Trần Văn B", e: "b.tv@dau.edu.vn", r: "Nhân viên", dep: "Tổ kỹ thuật AV", s: "Đang làm nhiệm vụ" },
  { n: "Hoàng Văn F", e: "f.hv@dau.edu.vn", r: "Nhân viên", dep: "Tổ điện nước", s: "Hoạt động" },
  { n: "Phòng Quản trị", e: "quantri@dau.edu.vn", r: "Quản lý", dep: "Phòng Quản trị", s: "Hoạt động" },
  { n: "Phạm Thu Hà", e: "ha.pt@st.dau.edu.vn", r: "Sinh viên", dep: "Lớp 23KT1", s: "Tạm khoá" },
];

const ROLE_LABEL: Record<Role, RoleLabel> = { STUDENT: "Sinh viên", LECTURER: "Giảng viên", TECHNICIAN: "Nhân viên", MANAGER: "Quản lý" };
/** Tài khoản từ API → dòng bảng; KTV có việc đang mở hiện "Đang làm nhiệm vụ" */
const toRow = (u: ApiUser) => ({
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
  ["Xử lý sự cố được giao", [0, 0, 1, 1]],
  ["Điều phối nhân viên", [0, 0, 0, 1]],
  ["Chat theo sự cố", [1, 1, 1, 1]],
  ["Nhận thông báo khu vực", [1, 1, 1, 1]],
  ["Phát thông báo khẩn", [0, 0, 0, 1]],
  ["Quản lý cơ sở vật chất & QR", [0, 0, 2, 1]],
  ["Cấu hình SLA & danh mục", [0, 0, 0, 1]],
  ["Dashboard quản trị", [0, 0, 2, 1]],
  ["Xem nhật ký hệ thống", [0, 0, 0, 1]],
];
const LEVEL_TEXT = ["Không có quyền", "Đầy đủ", "Giới hạn"];

export function UsersView() {
  const [m, setM] = useState(INITIAL);
  // Chế độ API: GET /users (không trả mật khẩu)
  const live = useQuery({ queryKey: ["users"], queryFn: () => api<ApiUser[]>("/users"), enabled: apiMode });
  const rows = apiMode ? (live.data ?? []).map(toRow) : USERS;
  const flip = (ri: number, ci: number) =>
    setM(m.map(([f, v], i) => [f, i === ri ? v.map((x, j) => (j === ci ? (((x + 1) % 3) as Level) : x)) : v]));

  return (
    <AdminShell
      active="users"
      title="Tài khoản & phân quyền"
      subtitle={`${apiMode ? (live.data?.length ?? 0).toLocaleString("vi-VN") : "7.214"} tài khoản · Phân quyền theo vai trò (RBAC)`}
      actions={
        <Button>
          <Plus size={16} aria-hidden />
          Thêm tài khoản
        </Button>
      }
    >
      <div className="flex flex-wrap items-start gap-4">
        <Panel title="Người dùng" className="flex-[1_1_460px] px-2 pb-2">
          <Table head={["Họ tên", "Vai trò", "Đơn vị", "Trạng thái"]}>
            {rows.map((u) => (
              <tr key={u.e}>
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
              </tr>
            ))}
          </Table>
        </Panel>

        <Panel
          title="Ma trận quyền"
          action={<span className="text-xs text-muted">Bấm ô để đổi: đầy đủ → không → giới hạn</span>}
          className="flex-[1_1_460px] px-2 pb-2"
        >
          <Table head={["Chức năng", ...ROLES.map((r) => <span key={r} className="block text-center">{r}</span>)]}>
            {m.map(([f, vals], ri) => (
              <tr key={f}>
                <Td className="py-2">{f}</Td>
                {vals.map((v, ci) => (
                  <Td key={ci} className="py-1.5 text-center">
                    <button
                      type="button"
                      aria-label={`${f} – ${ROLES[ci]}: ${LEVEL_TEXT[v]}`}
                      onClick={() => flip(ri, ci)}
                      className={cn(
                        "inline-flex h-9 w-11 items-center justify-center rounded-lg border text-xs font-bold",
                        v === 1 && "border-brand/30 bg-brand-soft text-brand",
                        v === 2 && "border-accent/30 bg-warn-soft text-accent-ink",
                        v === 0 && "border-line bg-white text-subtle",
                      )}
                    >
                      {v === 1 ? <Check size={15} aria-hidden /> : v === 2 ? "½" : <Minus size={15} aria-hidden />}
                    </button>
                  </Td>
                ))}
              </tr>
            ))}
          </Table>
          <div className="flex flex-wrap gap-4 px-3 pt-3 text-xs text-muted">
            <span className="flex items-center gap-1.5"><Check size={13} className="text-brand" aria-hidden />Đầy đủ</span>
            <span className="flex items-center gap-1.5"><b className="text-accent-ink">½</b>Giới hạn (chỉ trong tổ/khu vực của mình)</span>
            <span className="flex items-center gap-1.5"><Minus size={13} aria-hidden />Không có quyền</span>
          </div>
        </Panel>
      </div>
    </AdminShell>
  );
}
