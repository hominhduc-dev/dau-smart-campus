"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ChevronLeft, SendHorizontal, Sparkles } from "lucide-react";
import { MobileShell, TabBar } from "@/components/mobile/shell";
import { apiMode, askAssistant } from "@/lib/api";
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
];

const QUICK = ["Phòng trống hôm nay", "Tiến độ sự cố", "Sự kiện tuần này", "Đồ thất lạc"] as const;

const RECENT_TOPICS = ["Phòng trống chiều nay", "Quy định mượn máy chiếu", "Báo vòi nước rò WC tầng 2", "Lịch thi học kỳ I"];

/** Chế độ API: mở đầu bằng lời giới thiệu (không có hội thoại mẫu), gợi ý là câu hỏi trả lời được từ dữ liệu thật */
const INTRO: Msg[] = [
  {
    me: false,
    node: "Mình trả lời dựa trên dữ liệu thật của hệ thống: sự cố bạn đang theo dõi, sự kiện sắp tới và đồ thất lạc. Chọn một gợi ý hoặc gõ câu hỏi bên dưới.",
  },
];
const SUGGESTED = ["Sự cố của tôi đang xử lý tới đâu?", "Sự kiện tuần này", "Có ai nhặt được đồ thất lạc không?"];
const START = apiMode ? INTRO : SEED;
const TOPICS = apiMode ? SUGGESTED : RECENT_TOPICS;

export function AssistantView() {
  const [msgs, setMsgs] = useState(START);
  const [text, setText] = useState("");
  const [topic, setTopic] = useState<string | null>(apiMode ? null : RECENT_TOPICS[0]);

  const chatMut = useMutation({
    mutationFn: (q: string) => askAssistant(q),
    onSuccess: (res) => {
      setMsgs((m) => [
        ...m,
        {
          me: false,
          node: (
            <>
              <div>{res.reply}</div>
              {res.booking && (
                <dl className="my-2 flex flex-col gap-1 rounded-[10px] bg-white px-3 py-2 text-[12.5px]">
                  <div className="flex justify-between">
                    <dt className="text-muted">Mã yêu cầu</dt>
                    <dd className="font-bold">{res.booking.id}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">{res.booking.resource}</dt>
                    <dd>{res.booking.time}</dd>
                  </div>
                </dl>
              )}
              {res.links && res.links.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {res.links.map((l) => (
                    <Link key={l.href} href={l.href} className="font-semibold text-brand">
                      {l.label} →
                    </Link>
                  ))}
                </div>
              )}
            </>
          ),
        },
      ]);
    },
    onError: () => {
      setMsgs((m) => [...m, { me: false, node: "Không kết nối được trợ lý AI, vui lòng thử lại sau." }]);
    },
  });

  const sendText = (qRaw: string) => {
    const q = qRaw.trim();
    if (!q) return;
    setText("");
    setMsgs((m) => [...m, { me: true, node: q }]);
    if (!apiMode) {
      setMsgs((m) => [
        ...m,
        { me: false, node: "Chế độ demo: bật NEXT_PUBLIC_API_URL để trợ lý AI truy xuất dữ liệu thật và đặt phòng tự động." },
      ]);
      return;
    }
    chatMut.mutate(q);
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
            onClick={() => setMsgs(START)}
            className="min-h-11 rounded-control bg-ink px-4 text-sm font-semibold text-white hover:bg-ink/90"
          >
            Cuộc trò chuyện mới
          </button>
          <div className="pt-1 text-xs font-semibold text-muted">{apiMode ? "Gợi ý" : "Gần đây"}</div>
          <ul className="flex flex-col gap-1">
            {TOPICS.map((t) => (
              <li key={t}>
                <button
                  type="button"
                  onClick={() => {
                    setTopic(t);
                    sendText(t);
                  }}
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
            <div className="text-center text-[11.5px] text-muted lg:hidden">Hôm nay</div>
            {msgs.map((m, i) =>
              m.me ? (
                <div key={i} className="max-w-[82%] self-end rounded-[18px] rounded-br-md bg-brand px-3.5 py-2.5 text-[13.5px] text-white">
                  {m.node}
                </div>
              ) : (
                <div
                  key={i}
                  className="max-w-[88%] self-start rounded-[18px] rounded-bl-md border border-violet/15 bg-violet-soft px-3.5 py-2.5 text-[13.5px] leading-relaxed lg:max-w-[75%] lg:border-line lg:bg-canvas/70"
                >
                  {m.node}
                </div>
              ),
            )}
            {chatMut.isPending && <div className="self-start text-xs text-muted">Đang tra cứu dữ liệu...</div>}
          </div>

          <div className="sticky bottom-0 flex flex-col gap-2.5 border-t border-line bg-white px-4 pb-6 pt-3 lg:static lg:p-4">
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {QUICK.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendText(q)}
                  className="h-9 shrink-0 rounded-full border border-violet/25 bg-white px-3 text-[12.5px] font-medium text-violet"
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                sendText(text);
              }}
            >
              <label htmlFor="msg" className="sr-only">
                Tin nhắn cho trợ lý
              </label>
              <input
                id="msg"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Hỏi hoặc yêu cầu đặt phòng..."
                className="h-12 flex-1 rounded-[14px] border border-line-strong px-3.5 text-[14px] outline-none focus:border-violet"
              />
              <button
                type="submit"
                aria-label="Gửi"
                disabled={chatMut.isPending}
                className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-violet text-white disabled:opacity-50 lg:bg-brand"
              >
                <SendHorizontal size={19} aria-hidden />
              </button>
            </form>
          </div>
        </div>
      </div>
    </MobileShell>
  );
}
