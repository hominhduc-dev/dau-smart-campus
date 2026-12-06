import { notFound, redirect } from "next/navigation";
import { ALL_ROOMS, roomBySlug } from "@/lib/mock-data";

/** QR phòng in trên nhãn: <QR_BASE>/r/<slug> → trang phòng. Camera điện thoại mở thẳng được (lib/qr.ts). */
export function generateStaticParams() {
  return ALL_ROOMS.map((r) => ({ slug: r.slug }));
}

export default async function RoomQrRedirect({ params }: PageProps<"/r/[slug]">) {
  const { slug } = await params;
  if (!roomBySlug(slug)) notFound();
  redirect(`/rooms/${slug}`);
}
