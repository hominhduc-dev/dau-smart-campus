import { notFound } from "next/navigation";
import { apiMode } from "@/lib/api";
import { EVENTS, eventBySlug } from "@/lib/future-data";
import { EventDetailView } from "./event-detail-view";

export function generateStaticParams() {
  return EVENTS.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<"/events/[slug]">) {
  const { slug } = await params;
  return { title: eventBySlug(slug)?.title ?? "Sự kiện" };
}

export default async function EventDetailPage({ params }: PageProps<"/events/[slug]">) {
  const { slug } = await params;
  const event = eventBySlug(slug);
  if (!event && !apiMode) notFound();
  return <EventDetailView slug={slug} fallbackEvent={event} />;
}
