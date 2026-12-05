import { notFound } from "next/navigation";
import { AdminShell, Panel, type AdminSection } from "@/components/admin/shell";

/** Các màn Admin sẽ code ở đợt tiếp theo – đã có thiết kế trên canvas */
const SECTIONS: Record<string, { key: AdminSection; title: string; items: string[] }> = {
  facilities: {
    key: "facilities",
    title: "Cơ sở vật chất & QR",
    items: ["Cây vị trí: toà nhà → tầng → phòng (theo sơ đồ 8 tầng)", "Danh sách thiết bị, số lần hỏng 90 ngày, gợi ý thay thế", "Sinh và in nhãn QR phòng / thiết bị hàng loạt"],
  },
  alerts: {
    key: "alerts",
    title: "Thông báo & cảnh báo khẩn",
    items: ["Soạn thông báo theo phạm vi: cá nhân, lớp, khoa, khu vực, toàn trường", "AI đề xuất mức độ, người có thẩm quyền xác nhận trước khi phát", "Theo dõi realtime: đã gửi, đã xem, báo an toàn, cần hỗ trợ"],
  },
  sla: {
    key: "sla",
    title: "Cấu hình SLA & danh mục",
    items: ["Thời hạn xử lý theo mức ưu tiên, chỉ tính giờ làm việc", "3 bậc chuyển cấp (BullMQ delayed job)", "Danh mục sự cố, tổ phụ trách, từ khoá luật dự phòng"],
  },
  users: {
    key: "users",
    title: "Tài khoản & phân quyền",
    items: ["Danh sách người dùng theo vai trò và đơn vị", "Ma trận quyền RBAC: sinh viên, giảng viên, nhân viên, quản lý"],
  },
  audit: {
    key: "audit",
    title: "Nhật ký hệ thống",
    items: ["Audit log mọi thay đổi dữ liệu (ai, khi nào, trước/sau)", "Luồng domain event theo từng sự cố"],
  },
};

export function generateStaticParams() {
  return Object.keys(SECTIONS).map((section) => ({ section }));
}

export async function generateMetadata({ params }: PageProps<"/admin/[section]">) {
  const { section } = await params;
  return { title: SECTIONS[section]?.title ?? "Quản trị" };
}

export default async function AdminSectionPage({ params }: PageProps<"/admin/[section]">) {
  const { section } = await params;
  const s = SECTIONS[section];
  if (!s) notFound();
  return (
    <AdminShell active={s.key} title={s.title} subtitle="Màn này đã có trong thiết kế, sẽ được code ở đợt tiếp theo">
      <Panel title="Phạm vi màn hình">
        <ul className="list-disc pl-5 text-sm leading-7 text-[#334155]">
          {s.items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </Panel>
    </AdminShell>
  );
}
