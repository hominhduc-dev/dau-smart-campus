import { notFound } from "next/navigation";
import { ALL_ROOMS, roomBySlug } from "@/lib/mock-data";
import { RoomView } from "./room-view";

export function generateStaticParams() {
  return ALL_ROOMS.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: PageProps<"/rooms/[slug]">) {
  const { slug } = await params;
  return { title: roomBySlug(slug)?.code ?? "Phòng" };
}

export default async function RoomPage({ params }: PageProps<"/rooms/[slug]">) {
  const { slug } = await params;
  const room = roomBySlug(slug);
  if (!room) notFound();
  return <RoomView room={room} />;
}
