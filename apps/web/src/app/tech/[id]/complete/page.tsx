import { INCIDENTS } from "@/lib/mock-data";
import { CompleteForm } from "./complete-form";

export function generateStaticParams() {
  return INCIDENTS.map((i) => ({ id: i.id }));
}

export const metadata = { title: "Báo kết quả xử lý" };

export default async function CompletePage({ params }: PageProps<"/tech/[id]/complete">) {
  const { id } = await params;
  return <CompleteForm id={id} />;
}
