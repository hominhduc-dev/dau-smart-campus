import { notFound } from "next/navigation";
import { ALL_ROOMS, EQUIPMENT, equipmentByCode, roomBySlug } from "@/lib/mock-data";
import { EquipmentReport } from "./equipment-report";
import { ReportForm } from "./report-form";

/**
 * target = slug phòng (QR phòng) hoặc mã thiết bị (QR thiết bị).
 * Phòng cố định nên sinh tĩnh đủ; thiết bị quản lý thêm sau (chế độ API) được render khi có request đầu tiên.
 */
export function generateStaticParams() {
  return [...ALL_ROOMS.map((r) => ({ target: r.slug })), ...EQUIPMENT.map((e) => ({ target: e.code }))];
}

export const metadata = { title: "Báo cáo sự cố" };

export default async function ReportPage({ params }: PageProps<"/report/[target]">) {
  const { target } = await params;
  const room = roomBySlug(target);
  if (room) return <ReportForm room={room} />;
  if (/^TB-[A-Z0-9-]{1,60}$/.test(target)) return <EquipmentReport code={target} demo={equipmentByCode(target)} />;
  notFound();
}
