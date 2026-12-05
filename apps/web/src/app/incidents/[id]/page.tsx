import { INCIDENTS } from "@/lib/mock-data";
import { IncidentThread } from "./incident-thread";

/** Prerender các sự cố có sẵn; sự cố tạo mới lúc demo được render khi truy cập */
export function generateStaticParams() {
  return INCIDENTS.map((i) => ({ id: i.id }));
}

export async function generateMetadata({ params }: PageProps<"/incidents/[id]">) {
  const { id } = await params;
  return { title: `#${id}` };
}

export default async function IncidentPage({ params }: PageProps<"/incidents/[id]">) {
  const { id } = await params;
  return <IncidentThread id={id} />;
}
