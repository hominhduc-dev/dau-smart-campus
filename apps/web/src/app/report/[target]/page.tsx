import { notFound } from "next/navigation";
import { EQUIPMENT, ROOMS, equipmentByCode, roomByCode, roomBySlug } from "@/lib/mock-data";
import { ReportForm } from "./report-form";

/** target = slug phòng (QR phòng) hoặc mã thiết bị (QR thiết bị) */
export function generateStaticParams() {
  return [...ROOMS.map((r) => ({ target: r.slug })), ...EQUIPMENT.map((e) => ({ target: e.code }))];
}

export const metadata = { title: "Báo cáo sự cố" };

export default async function ReportPage({ params }: PageProps<"/report/[target]">) {
  const { target } = await params;
  const equipment = equipmentByCode(target);
  const room = equipment ? roomByCode(equipment.roomCode) : roomBySlug(target);
  if (!room) notFound();
  return <ReportForm room={room} equipment={equipment} />;
}
