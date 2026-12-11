"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ChevronRight } from "lucide-react";
import { MobileShell, TabBar, TechNav } from "@/components/mobile/shell";
import { Badge, Switch } from "@/components/ui/primitives";
import { apiMode } from "@/lib/api";
import { cn } from "@/lib/cn";
import { installState, installStateServer, subscribeInstall } from "@/lib/install-prompt";
import { userById } from "@/lib/mock-data";
import { readPerm, readPermServer, subscribePerm, type Perm } from "@/lib/platform";
import { sendTestPush, subscribeWebPush, unsubscribeWebPush } from "@/lib/push";
import { useApp } from "@/lib/store";

/** Bản demo: sự cố cũ đã lưu trữ không nạp vào dữ liệu giả lập. Chế độ API đếm số thật. */
const ARCHIVED = apiMode ? 0 : 4;
const DEMO_OPEN_REQUESTS = apiMode ? 0 : 2;
const PERM_HINT: Partial<Record<Perm, string>> = {
  denied: "Trình duyệt đang chặn thông báo. Bật lại trong cài đặt quyền của trang.",
  unsupported: "Trình duyệt này không hỗ trợ thông báo đẩy. Cài ứng dụng lên màn hình chính để nhận.",
};

const ROLE_LABEL = { STUDENT: "Sinh viên", LECTURER: "Giảng viên", TECHNICIAN: "Kỹ thuật viên", MANAGER: "Quản lý" } as const;

export function ProfileView() {
  const router = useRouter();
  const role = useApp((s) => s.role);
  const signOut = useApp((s) => s.signOut);
  const userId = useApp((s) => s.userId);
  const incidents = useApp((s) => s.incidents);
  const session = useApp((s) => s.session);
  const mock = userById(userId);
  // Chế độ API: tên/đơn vị lấy từ phiên đăng nhập (tài khoản tạo mới không có trong dữ liệu giả lập)
  const name = session?.user.name ?? mock?.name ?? "";
  const unit = session?.user.unit ?? mock?.unit ?? "";
  const initials = mock?.initials ?? name.split(" ").slice(-2).map((w) => w[0]).join("").toUpperCase();
  const [pushWanted, setPushWanted] = useState(true);
  const [pushMsg, setPushMsg] = useState<string | null>(null);
  const perm = useSyncExternalStore(subscribePerm, readPerm, readPermServer);
  const push = pushWanted && perm === "granted";
  const techOnShift = useApp((s) => s.techOnShift);
  const setTechOnShift = useApp((s) => s.setTechOnShift);

  useEffect(() => {
    if (apiMode && pushWanted && perm === "granted") {
      void subscribeWebPush().catch(() => {});
    }
  }, [pushWanted, perm]);
  const togglePush = async (on: boolean) => {
    setPushMsg(null);
    if (on) {
      const res = await subscribeWebPush();
      if (!res.ok) {
        setPushMsg(res.reason ?? "Không bật được thông báo đẩy.");
        setPushWanted(false);
        return;
      }
      setPushWanted(true);
      setPushMsg("Đã đăng ký nhận thông báo đẩy trên thiết bị này.");
    } else {
      await unsubscribeWebPush();
      setPushWanted(false);
      setPushMsg("Đã tắt thông báo đẩy trên thiết bị này.");
    }
  };
  const [sound, setSound] = useState(true);
  const install = useSyncExternalStore(subscribeInstall, installState, installStateServer);
  const isTech = role === "TECHNICIAN";
  const reported = incidents.filter((i) => i.reporterId === userId);
  const open = reported.filter((i) => i.status !== "RESOLVED").length;
  const assigned = incidents.filter((i) => i.assigneeId === userId);
  const assignedOpen = assigned.filter((i) => i.status !== "RESOLVED");
  const assignedDone = assigned.filter((i) => i.status === "RESOLVED");
  const assignedSoon = assignedOpen.filter((i) => i.status !== "AWAITING_CONFIRMATION" && i.slaRemainingMin < 60).length;

  const stats: [string, string][] = isTech
    ? [
        [String(assignedOpen.length), "Việc đang mở"],
        [String(assignedSoon), "Sắp quá hạn"],
        [String(assignedDone.length), "Đã hoàn thành"],
      ]
    : [
        [String(reported.length + ARCHIVED), "Sự cố đã báo"],
        ["9", "Sự kiện"],
        ["94%", "Chuyên cần"],
      ];

  return (
    <MobileShell
      nav={isTech ? <TechNav active="me" /> : <TabBar active="me" />}
      web={{
        active: "me",
        techActive: "me",
        title: "Cá nhân",
        sub: isTech ? "Thông tin kỹ thuật viên, ca trực và cài đặt thông báo." : "Thông tin tài khoản, hoạt động và cài đặt.",
      }}
    >
      <div className="border-b border-line bg-white px-5 pb-4 pt-5 lg:flex lg:items-center lg:gap-8 lg:rounded-card lg:border lg:p-6">
        <div className="flex items-center gap-3.5 lg:flex-1">
          <div className={cn("flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-[20px] text-xl font-bold text-white", isTech ? "bg-success" : "bg-brand")}>
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-[19px] font-bold">{name}</h1>
            <div className="text-[12.5px] text-muted">{unit}</div>
            <Badge tone={isTech ? "success" : "brand"} className="mt-1.5">
              Vai trò: {ROLE_LABEL[role]}
            </Badge>
          </div>
        </div>
        <div className="mt-4 flex rounded-[14px] bg-canvas py-3 text-center lg:mt-0 lg:w-[420px] lg:shrink-0">
          {stats.map(([v, l], i) => (
            <div key={l} className={cn("flex-1", i === 1 && "border-x border-line")}>
              <div className="text-lg font-bold tabular-nums">{v}</div>
              <div className="text-[11.5px] text-muted">{l}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3.5 p-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:px-0 lg:py-6">
        <section>
          <h2 className="mb-1.5 ml-1 text-[12.5px] font-semibold text-muted">{isTech ? "CÔNG VIỆC CỦA TÔI" : "HOẠT ĐỘNG CỦA TÔI"}</h2>
          <div className="overflow-hidden rounded-card border border-line bg-white">
            {isTech ? (
              <>
                <div className="flex min-h-[54px] items-center gap-3 border-b border-[#eef1f4] px-3.5 py-2 text-sm">
                  <span className="flex-1">
                    Trạng thái ca trực
                    <span className="block text-[12px] text-muted">{techOnShift ? "Đang trực · sẵn sàng nhận điều phối" : "Ngoài ca · tạm ngưng nhận việc mới"}</span>
                  </span>
                  <Switch checked={techOnShift} onChange={setTechOnShift} label="Trạng thái ca trực" />
                </div>
                <Link href="/tech" className="flex min-h-[50px] items-center gap-3 border-b border-[#eef1f4] px-3.5 text-sm">
                  Việc của tôi
                  <span className="ml-auto rounded-full bg-success-soft px-2 py-0.5 text-[11.5px] font-semibold tabular-nums text-success-ink">
                    {assignedOpen.length} đang mở
                  </span>
                </Link>
                {[
                  ["/tech/maintenance", "Bảo trì định kỳ"],
                  ["/messages", "Tin nhắn sự cố"],
                  ["/map", "Sơ đồ mặt bằng"],
                ].map(([href, label]) => (
                  <Link key={href} href={href} className="flex min-h-[50px] items-center border-b border-[#eef1f4] px-3.5 text-sm last:border-b-0">
                    <span className="flex-1">{label}</span>
                    <ChevronRight className="h-4 w-4 text-subtle" aria-hidden />
                  </Link>
                ))}
              </>
            ) : (
              <>
                <Link href="/incidents" className="flex min-h-[50px] items-center gap-3 border-b border-[#eef1f4] px-3.5 text-sm">
                  Báo cáo & yêu cầu
                  <span className="ml-auto rounded-full bg-warn-soft px-2 py-0.5 text-[11.5px] font-semibold text-accent-ink">{open + DEMO_OPEN_REQUESTS} đang mở</span>
                </Link>
                {[
                  ["/booking", "Lịch đặt phòng"],
                  ["/events", "Sự kiện đã đăng ký"],
                  ["/attendance", "Lịch sử điểm danh"],
                ].map(([href, label]) => (
                  <Link key={href} href={href} className="flex min-h-[50px] items-center border-b border-[#eef1f4] px-3.5 text-sm last:border-b-0">
                    <span className="flex-1">{label}</span>
                    <ChevronRight className="h-4 w-4 text-subtle" aria-hidden />
                  </Link>
                ))}
              </>
            )}
          </div>
        </section>
        <section>
          <h2 className="mb-1.5 ml-1 text-[12.5px] font-semibold text-muted">CÀI ĐẶT</h2>
          <div className="overflow-hidden rounded-card border border-line bg-white">
            <div className="border-b border-[#eef1f4] px-3.5 py-2.5 text-sm">
              <div className="flex min-h-[30px] items-center gap-3">
                <span className="flex-1">
                  Thông báo đẩy
                  <span className="block text-[12px] text-muted">
                    {isTech ? "Việc mới được phân công, nhắc SLA và cảnh báo khẩn" : "Sự cố, lớp và cảnh báo khẩn – kể cả khi đóng trang"}
                  </span>
                </span>
                <Switch checked={push} onChange={(on) => void togglePush(on)} label="Thông báo đẩy" />
              </div>
              {PERM_HINT[perm] && <p className="mt-1.5 text-[12px] text-accent-ink">{PERM_HINT[perm]}</p>}
              {pushMsg && <p className={cn("mt-1.5 text-[12px]", isTech ? "text-success" : "text-brand")}>{pushMsg}</p>}
              {apiMode && push && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      let res = await sendTestPush();
                      if (res.sent === 0) {
                        const sub = await subscribeWebPush();
                        if (!sub.ok) {
                          setPushMsg(sub.reason ?? "Không đăng ký được thông báo đẩy.");
                          return;
                        }
                        res = await sendTestPush();
                      }
                      setPushMsg(
                        res.sent > 0
                          ? "Đã gửi thông báo đẩy thử nghiệm tới thiết bị."
                          : "Máy chủ chưa gửi được tới thiết bị này. Tắt rồi bật lại thông báo; trên iPhone cần mở ứng dụng từ màn hình chính.",
                      );
                    } catch (e) {
                      setPushMsg(e instanceof Error ? e.message : "Gửi thử thất bại.");
                    }
                  }}
                  className={cn("mt-2 min-h-9 rounded-control border border-line px-3 text-xs font-semibold hover:bg-canvas", isTech ? "text-success" : "text-brand")}
                >
                  Gửi thử thông báo đẩy
                </button>
              )}
            </div>
            <div className="flex min-h-[50px] items-center gap-3 border-b border-[#eef1f4] px-3.5 text-sm">
              <span className="flex-1">Cảnh báo khẩn cấp (luôn bật âm thanh)</span>
              <Switch checked={sound} onChange={setSound} label="Cảnh báo khẩn cấp (luôn bật âm thanh)" />
            </div>
            <div className="flex min-h-[50px] items-center gap-3 border-b border-[#eef1f4] px-3.5 text-sm">
              Ngôn ngữ
              <span className="ml-auto text-[13px] text-muted">Tiếng Việt</span>
            </div>
            <Link
              href="/install"
              className={cn("flex min-h-[50px] w-full items-center gap-3 border-b border-[#eef1f4] px-3.5 text-left text-sm font-semibold", isTech ? "text-success" : "text-brand")}
            >
              <span className="flex-1">
                {install === "installed" ? "Đã cài ứng dụng trên thiết bị này" : "Cài ứng dụng lên màn hình chính"}
                <span className="block text-[12px] font-normal text-muted">Hướng dẫn cho iPhone và Android, kèm bật thông báo</span>
              </span>
              <ChevronRight className="h-4 w-4 text-subtle" aria-hidden />
            </Link>
            <button type="button" onClick={() => {
                signOut();
                router.push("/");
              }}
              className="flex min-h-[50px] w-full items-center px-3.5 text-left text-sm font-semibold text-danger">
              Đăng xuất
            </button>
          </div>
        </section>
      </div>
    </MobileShell>
  );
}
