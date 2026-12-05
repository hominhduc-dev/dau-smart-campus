import { Badge } from "@/components/ui/primitives";

/** Nhãn đánh dấu màn thuộc phần "Hướng phát triển" – ngoài phạm vi đồ án (D01) */
export function FutureTag({ className }: { className?: string }) {
  return (
    <Badge tone="violet" className={className} title="Màn trình diễn tầm nhìn, chưa nằm trong phạm vi đồ án">
      Hướng phát triển
    </Badge>
  );
}
