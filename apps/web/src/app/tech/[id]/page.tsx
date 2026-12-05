import { INCIDENTS } from "@/lib/mock-data";
import { TechTaskDetail } from "./task-detail";

export function generateStaticParams() {
  return INCIDENTS.map((i) => ({ id: i.id }));
}

export const metadata = { title: "Chi tiết công việc" };

export default async function TechTaskPage({ params }: PageProps<"/tech/[id]">) {
  const { id } = await params;
  return <TechTaskDetail id={id} />;
}
