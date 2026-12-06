"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, SendHorizontal, Sparkles } from "lucide-react";
import { MobileShell, TabBar } from "@/components/mobile/shell";
import { cn } from "@/lib/cn";

type Msg = { me: boolean; node: React.ReactNode };

const SEED: Msg[] = [
  { me: true, node: "Chiều nay có phòng nào trống để nhóm mình làm đồ án không?" },
  {
    me: false,
    node: (
      <>
        Hiện có <b>2 phòng</b> phù hợp với nhu cầu của bạn:
        <div className="my-2 flex flex-col gap-1.5">
          {[
            ["P. Studio · Tầng 2", "14:00 – 17:00"],
            ["P.205 · Tầng 2", "15:00 – 18:00"],
          ].map(([r, t]) => (
            <div key={r} className="flex justify-between gap-2 rounded-[10px] bg-white px-3 py-2 text-[12.5px]">
              <span className="font-semibold">{r}</span>
              <span className="text-muted">{t}</span>
            </div>
          ))}
        </div>
        Bạn muốn gửi yêu cầu đặt phòng nào?
      </>
    ),
  },
  { me: true, node: "Đặt P. Studio từ 14h đến 16h cho 5 người." },
  {
    me: false,
    node: (
      <>
        Yêu cầu đặt phòng đã được tạo và đang chờ phê duyệt. Bạn sẽ nhận được thông báo khi có kết quả.
        <dl className="my-2 flex flex-col gap-1 rounded-[10px] bg-white px-3 py-2 text-[12.5px]">
          <div className="flex justify-between">
            <dt className="text-muted">Mã yêu cầu</dt>
            <dd className="font-bold">BK-2412-031</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">P. Studio</dt>
            <dd>14:00–16:00 · 5 người</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Trạng thái</dt>
            <dd className="font-semibold text-accent-ink">Chờ duyệt</dd>
          </div>
        </dl>
        <Link href="/booking" className="font-semibold text-brand">
          Xem chi tiết đặt phòng
        </Link>
      </>
    ),
  },
];

const QUICK: [string, React.ReactNode][] = [
  [
    "Báo sự cố bằng hội thoại",
    <>
      Mình có thể tạo báo cáo giúp bạn. Hãy mô tả sự cố và vị trí, hoặc{" "}
      <Link href="/scan" className="font-semibold text-brand">
        quét QR tại phòng
      </Link>{" "}
      để điền sẵn thiết bị.
    </>,
  ],
  [
    "Tiến độ sửa chữa",
    <>
      Sự cố{" "}
      <Link href="/incidents/SC-0128" className="font-semibold text-brand">
        #SC-0128
      </Link>{" "}
      (máy chiếu P.302) đã có kỹ thuật viên Trần Văn B phụ trách, hạn xử lý 18:06 hôm nay.
    </>,
  ],
  [
    "Sự kiện tuần này",
    <>
      Tuần này có{" "}
      <Link href="/events/workshop-thiet-ke" className="font-semibold text-brand">
        Workshop thiết kế kiến trúc
      </Link>{" "}
      (đã đổi sang P.308) và Triển lãm đồ án tốt nghiệp ngày 12/12.
    </>,
  ],
];

const RECENT_TOPICS = [
  "Phòng trống chiều nay",
  "Quy định mượn máy chiếu",
  "Báo vòi nước rò WC tầng 2",
  "Lịch thi học kỳ I",
];

export function AssistantView() {
  const [msgs, setMsgs] = useState(SEED);
  const [text, setText] = useState("");
  const [topic, setTopic] = useState(RECENT_TOPICS[0]);

  const ask = (q: string, a: React.ReactNode) =>
    setMsgs((m) => [...m, { me: true, node: q }, { me: false, node: a }]);

  const send = () => {
    const q = text.trim();
    if (!q) return;
    setText("");
    ask(q, "Đây là bản trình diễn giao diện. Khi tích hợp, trợ lý sẽ truy xuất dữ liệu phòng, sự cố và sự kiện để trả lời câu hỏi này.");
  };

  return (
    <MobileShell
      nav={<TabBar active="home" />}
      web={{
        active: "utilities",
        title: "Trợ lý AI",
        sub: "Truy xuất dữ liệu phòng, sự cố, sự kiện và quy định",
        back: "/utilities",
        backLabel: "Tiện ích",
      }}
      className="bg-white lg:bg-canvas"
    >
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-white px-3 py-2.5 lg:hidden">
        <Link href="/home" aria-label="Quay lại" className="flex h-11 w-11 items-center justify-center rounded-control hover:bg-canvas">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <span className="flex h-10 w-10 items-center justify-center rounded-control bg-violet-soft text-violet">
          <Sparkles size={20} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-[16px] font-bold">DAU AI Assistant</h1>
          <div className="flex items-center gap-1.5 text-[11.5px] text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
            Truy xuất dữ liệu phòng, sự cố, sự kiện
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[260px_1fr] lg:gap-5">
        <aside className="hidden flex-col gap-3 rounded-card border border-line bg-white p-4 lg:flex">
          <button
            type="button"
            onClick={() => setMsgs(SEED)}
            className="min-h-11 rounded-control bg-ink px-4 text-sm font-semibold text-white hover:bg-ink/90"
          >
            Cuộc trò chuyện mới
          </button>
          <div className="pt-1 text-xs font-semibold text-muted">Gần đây</div>
          <ul className="flex flex-col gap-1">
            {RECENT_TOPICS.map((t) => (
              <li key={t}>
                <button
                  type="button"
                  onClick={() => setTopic(t)}
                  className={cn(
                    "min-h-11 w-full rounded-control px-3 text-left text-[13px]",
                    topic === t ? "bg-brand-soft font-semibold text-brand" : "text-ink hover:bg-canvas",
                  )}
                >
                  {t}
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div className="flex flex-1 flex-col overflow-hidden lg:rounded-card lg:border lg:border-line lg:bg-white">
          <div className="flex flex-1 flex-col gap-3 bg-canvas px-4 py-4 lg:bg-white lg:p-5" aria-live="polite">
            <div className="text-center text-[11.5px] text-muted lg:hidden">Hôm nay · 11:20</div>
            {msgs.map((m, i) =>
              m.me ? (
                <div key={i} className="max-w-[82%] self-end rounded-[18px] rounded-br-md bg-brand px-3.5 py-2.5 text-[13.5px] text-white">
                  {m.node}
                </div>
              ) : (
                <div key={i} className="max-w-[88%] self-start rounded-[18px] rounded-bl-md border border-violet/15 bg-violet-soft px-3.5 py-2.5 text-[13.5px] leading-relaxed lg:max-w-[75%] lg:border-line lg:bg-canvas/70">
                  {m.node}
                </div>
              ),
            )}
          </div>

          <div className="sticky bottom-0 flex flex-col gap-2.5 border-t border-line bg-white px-4 pb-6 pt-3 lg:static lg:p-4">
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {QUICK.map(([q, a]) => (
                <button key={q} type="button" onClick={() => ask(q, a)} className="h-9 shrink-0 rounded-full border border-violet/25 bg-white px-3 text-[12.5px] font-medium text-violet">
                  {q}
                </button>
              ))}
            </div>
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <label htmlFor="msg" className="sr-only">
                Tin nhắn cho trợ lý
              </label>
              <input
                id="msg"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Hỏi về phòng, sự cố, sự kiện…"
                className="h-12 flex-1 rounded-[14px] border border-line-strong px-3.5 text-[14px]"
              />
              <button type="submit" aria-label="Gửi" className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-violet text-white lg:bg-brand">
                <SendHorizontal size={19} aria-hidden />
              </button>
            </form>
          </div>
        </div>
      </div>
    </MobileShell>
  );
}
