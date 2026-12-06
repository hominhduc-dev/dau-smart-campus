import Link from "next/link";
import { QrCode } from "lucide-react";
import { MobileShell, PageHeader, TabBar } from "@/components/mobile/shell";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Card, SectionTitle } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { ATTENDANCE_SUBJECTS, ATTENDANCE_TODAY } from "@/lib/future-data";

export const metadata = { title: "Điểm danh" };

export default function AttendancePage() {
  const attended = 32;
  const total = 34;
  const pct = Math.round((attended / total) * 100);

  return (
    <MobileShell
      nav={<TabBar active="home" />}
      web={{ active: "utilities", title: "Điểm danh", sub: "Học kỳ I 2026–2027", back: "/utilities", backLabel: "Tiện ích" }}
    >
      <PageHeader
        title="Điểm danh"
        back="/home"
        right={
          <Link href="/attendance/session" className="rounded-full bg-violet-soft px-3 py-2 text-xs font-semibold text-violet">
            Chế độ giảng viên
          </Link>
        }
      />
      <div className="flex flex-col gap-3.5 p-4 lg:grid lg:grid-cols-[1.05fr_1.35fr] lg:items-start lg:gap-6 lg:p-0">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4 rounded-[18px] bg-ink p-4 text-white lg:p-5">
            <div
              className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full"
              style={{ background: `conic-gradient(#60a5fa 0 ${pct}%, rgb(255 255 255 / .12) ${pct}% 100%)` }}
              role="img"
              aria-label={`Tỷ lệ chuyên cần ${pct}%`}
            >
              <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-ink text-[17px] font-bold">{pct}%</div>
            </div>
            <div className="flex-1">
              <div className="text-[12.5px] text-[#b8c2d3]">Tỷ lệ chuyên cần</div>
              <div className="mt-0.5 text-[15px] font-semibold">
                {attended}/{total} buổi có mặt
              </div>
              <div className="mt-1.5 flex gap-3 text-xs text-[#d6deea]">
                <span>Muộn: 1</span>
                <span>Vắng: 2</span>
                <span>Có phép: 1</span>
              </div>
            </div>
          </div>

          <section>
            <SectionTitle>Hôm nay · Thứ 7, 05/12</SectionTitle>
            <div className="flex flex-col gap-2.5">
              {ATTENDANCE_TODAY.map((s) => (
                <Card key={s.subject} className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-3">
                    <span className={cn("w-1 self-stretch rounded-sm", s.state === "present" ? "bg-success" : "bg-brand")} />
                    <div className="flex-1">
                      <div className="text-sm font-semibold">{s.subject}</div>
                      <div className="mt-0.5 text-xs text-muted">
                        {s.time} · {s.room}
                      </div>
                    </div>
                    <Badge tone={s.state === "present" ? "success" : "brand"}>{s.state === "present" ? `Có mặt ${s.at}` : "Đang mở"}</Badge>
                  </div>
                  {s.state === "open" && (
                    <Link href="/scan" className={buttonVariants({ className: "w-full" })}>
                      <QrCode size={18} aria-hidden />
                      Quét QR điểm danh
                    </Link>
                  )}
                </Card>
              ))}
            </div>
            <p className="mt-3 hidden text-xs leading-relaxed text-muted lg:block">
              Trên máy tính, dùng webcam quét mã trên máy chiếu hoặc nhập mã 6 số giảng viên đọc.
            </p>
          </section>
        </div>

        <section>
          <SectionTitle>Theo môn học</SectionTitle>
          <Card className="flex flex-col gap-3.5 lg:hidden">
            {ATTENDANCE_SUBJECTS.map(([n, a, t]) => {
              const p = Math.round((a / t) * 100);
              return (
                <div key={n}>
                  <div className="mb-1.5 flex justify-between text-[13px]">
                    <span className="font-medium">{n}</span>
                    <span className="text-muted">
                      {a}/{t} buổi
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#eef1f4]">
                    <div className={cn("h-1.5 rounded-full", p < 90 ? "bg-accent" : "bg-success")} style={{ width: `${p}%` }} />
                  </div>
                </div>
              );
            })}
          </Card>

          <Card className="hidden overflow-x-auto p-0 lg:block">
            <table className="w-full text-left text-[13.5px]">
              <thead className="border-b border-line bg-canvas/60 text-xs text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Môn học</th>
                  <th className="px-4 py-3 font-semibold">Có mặt</th>
                  <th className="px-4 py-3 font-semibold">Tỷ lệ</th>
                  <th className="px-4 py-3 font-semibold">Buổi gần nhất</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef1f4]">
                {ATTENDANCE_SUBJECTS.map(([n, a, t], idx) => {
                  const p = Math.round((a / t) * 100);
                  const latest = idx === 0 || idx === 2 ? { text: "Có mặt", tone: "success" as const } : idx === 1 ? { text: "Vắng có phép", tone: "warn" as const } : { text: "Vắng", tone: "danger" as const };
                  return (
                    <tr key={n}>
                      <td className="px-4 py-3 font-semibold">{n}</td>
                      <td className="px-4 py-3 tabular-nums text-muted">{a}/{t} buổi</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="h-1.5 w-20 rounded-full bg-[#eef1f4]">
                            <div className={cn("h-1.5 rounded-full", p < 90 ? "bg-accent" : "bg-success")} style={{ width: `${p}%` }} />
                          </div>
                          <span className="text-xs font-semibold tabular-nums">{p}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={latest.tone}>{latest.text}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          <p className="mt-2.5 text-xs leading-relaxed text-muted lg:hidden">
            Mã điểm danh làm mới mỗi 30 giây, gắn với tài khoản và vị trí phòng học để hạn chế điểm danh hộ.
          </p>
        </section>
      </div>
    </MobileShell>
  );
}
