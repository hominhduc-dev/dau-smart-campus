"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { MobileShell, TabBar } from "@/components/mobile/shell";
import { Badge, Switch } from "@/components/ui/primitives";
import { userById } from "@/lib/mock-data";
import { useApp } from "@/lib/store";

const ROLE_LABEL = { STUDENT: "Sinh viên", LECTURER: "Giảng viên", TECHNICIAN: "Kỹ thuật viên", MANAGER: "Quản lý" } as const;

export function ProfileView() {
  const router = useRouter();
  const role = useApp((s) => s.role);
  const userId = useApp((s) => s.userId);
  const incidents = useApp((s) => s.incidents);
  const user = userById(userId);
  const [push, setPush] = useState(true);
  const reported = incidents.filter((i) => i.reporterId === userId);
  const open = reported.filter((i) => i.status !== "RESOLVED").length;

  return (
    <MobileShell nav={<TabBar active="me" />}>
      <div className="border-b border-line bg-white px-5 pb-4 pt-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-[20px] bg-brand text-xl font-bold text-white">{user?.initials}</div>
          <div className="min-w-0 flex-1">
            <h1 className="text-[19px] font-bold">{user?.name}</h1>
            <div className="text-[12.5px] text-muted">{user?.unit}</div>
            <Badge tone="brand" className="mt-1.5">
              Vai trò: {ROLE_LABEL[role]}
            </Badge>
          </div>
        </div>
        <div className="mt-4 flex rounded-[14px] bg-canvas py-3 text-center">
          <div className="flex-1">
            <div className="text-lg font-bold">{reported.length}</div>
            <div className="text-[11.5px] text-muted">Sự cố đã báo</div>
          </div>
          <div className="flex-1 border-x border-line">
            <div className="text-lg font-bold">{open}</div>
            <div className="text-[11.5px] text-muted">Đang xử lý</div>
          </div>
          <div className="flex-1">
            <div className="text-lg font-bold">4,8</div>
            <div className="text-[11.5px] text-muted">Điểm đánh giá TB</div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3.5 p-4">
        <section>
          <h2 className="mb-1.5 ml-1 text-[12.5px] font-semibold text-muted">HOẠT ĐỘNG CỦA TÔI</h2>
          <div className="overflow-hidden rounded-card border border-line bg-white">
            {[
              ["/incidents", "Báo cáo sự cố của tôi"],
              ["/offline", "Hàng đợi ngoại tuyến"],
              ["/map", "Sơ đồ toà nhà"],
              ["/messages", "Tin nhắn"],
              ["/attendance", "Điểm danh"],
              ["/booking", "Đặt phòng của tôi"],
              ["/events", "Sự kiện đã đăng ký"],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="flex min-h-[50px] items-center border-b border-[#eef1f4] px-3.5 text-sm last:border-b-0">
                <span className="flex-1">{label}</span>
                <ChevronRight className="h-4 w-4 text-subtle" />
              </Link>
            ))}
          </div>
        </section>
        <section>
          <h2 className="mb-1.5 ml-1 text-[12.5px] font-semibold text-muted">CÀI ĐẶT</h2>
          <div className="overflow-hidden rounded-card border border-line bg-white">
            <div className="flex min-h-[50px] items-center gap-3 border-b border-[#eef1f4] px-3.5 text-sm">
              <span className="flex-1">Thông báo đẩy</span>
              <Switch checked={push} onChange={setPush} label="Thông báo đẩy" />
            </div>
            <div className="flex min-h-[50px] items-center gap-3 border-b border-[#eef1f4] px-3.5 text-sm">
              <span className="flex-1">
                Cảnh báo khẩn cấp
                <span className="block text-[11.5px] text-muted">Luôn bật, không thể tắt</span>
              </span>
              <Switch checked onChange={() => {}} label="Cảnh báo khẩn cấp" className="opacity-60" />
            </div>
            <button type="button" className="flex min-h-[50px] w-full items-center border-b border-[#eef1f4] px-3.5 text-left text-sm font-semibold text-brand">
              Cài ứng dụng lên màn hình chính
            </button>
            <button type="button" onClick={() => router.push("/")} className="flex min-h-[50px] w-full items-center px-3.5 text-left text-sm font-semibold text-danger">
              Đăng xuất
            </button>
          </div>
        </section>
      </div>
    </MobileShell>
  );
}
