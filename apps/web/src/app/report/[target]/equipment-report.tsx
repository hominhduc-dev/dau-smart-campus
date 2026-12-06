"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MobileShell, PageHeader } from "@/components/mobile/shell";
import { buttonVariants } from "@/components/ui/button";
import { ApiError, type ApiEquipmentPublic, api, apiMode } from "@/lib/api";
import { roomByCode } from "@/lib/mock-data";
import type { Equipment } from "@/lib/types";
import { ReportForm } from "./report-form";

/**
 * Báo sự cố từ QR thiết bị. Chế độ API: GET /equipment/:code (công khai) – đúng phòng hiện tại kể cả khi thiết bị
 * đã được chuyển phòng hoặc vừa được thêm. Chế độ giả lập: dữ liệu demo.
 */
export function EquipmentReport({ code, demo }: { code: string; demo?: Equipment }) {
  const live = useQuery({
    queryKey: ["equipment-public", code],
    queryFn: () => api<ApiEquipmentPublic>(`/equipment/${encodeURIComponent(code)}`, { token: null }),
    enabled: apiMode,
    retry: (n, e) => !(e instanceof ApiError && e.status === 404) && n < 2,
  });
  const equipment: Equipment | undefined = apiMode ? live.data : demo;
  const room = equipment ? roomByCode(equipment.roomCode) : undefined;
  if (equipment && room) return <ReportForm room={room} equipment={equipment} />;

  const loading = apiMode && live.isPending;
  return (
    <MobileShell web={{ active: "scan", title: "Báo cáo sự cố", sub: `Thiết bị ${code}`, back: "/scan", backLabel: "Quét QR phòng" }}>
      <PageHeader back="/scan" title="Báo cáo sự cố" className="px-4 pb-3 pt-4" />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center lg:flex-none lg:rounded-card lg:border lg:border-line lg:bg-white lg:py-12">
        {loading ? (
          <p className="text-sm text-muted" role="status">
            Đang tải thông tin thiết bị {code}…
          </p>
        ) : (
          <>
            <p className="text-[15px] font-semibold">Không tìm thấy thiết bị {code}</p>
            <p className="text-[13px] text-muted">
              {live.error && !(live.error instanceof ApiError && live.error.status === 404)
                ? "Không kết nối được máy chủ – thử lại sau hoặc báo theo phòng."
                : "Mã QR có thể đã cũ. Bạn vẫn có thể quét QR phòng để báo sự cố."}
            </p>
            <Link href="/scan" className={buttonVariants({ variant: "outline" })}>
              Quét lại
            </Link>
          </>
        )}
      </div>
    </MobileShell>
  );
}
