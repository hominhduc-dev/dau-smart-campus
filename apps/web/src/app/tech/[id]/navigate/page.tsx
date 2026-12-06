import { Suspense } from "react";
import { INCIDENTS } from "@/lib/mock-data";
import { NavigateView } from "./navigate-view";

export const metadata = { title: "Dẫn đường tới phòng" };

export function generateStaticParams() {
  return INCIDENTS.map((i) => ({ id: i.id }));
}

async function NavigateContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <NavigateView id={id} />;
}

export default function TechNavigatePage({ params }: PageProps<"/tech/[id]/navigate">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <NavigateContent params={params} />
    </Suspense>
  );
}
