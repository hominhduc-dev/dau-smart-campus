import { notFound, redirect } from "next/navigation";
import { EQUIPMENT } from "@/lib/mock-data";

/**
 * QR thiết bị in trên nhãn: <QR_BASE>/e/<mã> → trang báo sự cố của thiết bị.
 * Thiết bị thêm sau (chế độ API) không có trong danh sách tĩnh – render khi có request đầu tiên.
 */
export function generateStaticParams() {
  return EQUIPMENT.map((e) => ({ code: e.code }));
}

export default async function EquipmentQrRedirect({ params }: PageProps<"/e/[code]">) {
  // Mã thiết bị không phân biệt hoa/thường (camera hoặc người gõ tay có thể đổi chữ)
  const code = (await params).code.toUpperCase();
  if (!/^TB-[A-Z0-9-]{1,60}$/.test(code)) notFound();
  redirect(`/report/${code}`);
}
