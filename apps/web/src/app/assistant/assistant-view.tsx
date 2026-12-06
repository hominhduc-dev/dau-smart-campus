"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ChevronLeft, SendHorizontal, Sparkles } from "lucide-react";
import { MobileShell } from "@/components/mobile/shell";
import { apiMode, askAssistant } from "@/lib/api";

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

export function AssistantView() {
  const [msgs, setMsgs] = useState(SEED);
  const [text, setText] = useState("");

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
    <MobileShell className="bg-white">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-white px-3 py-2.5">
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

      <div className="flex flex-1 flex-col gap-3 bg-canvas px-4 py-4" aria-live="polite">
        <div className="text-center text-[11.5px] text-muted">Hôm nay</div>
        {msgs.map((m, i) =>
          m.me ? (
            <div key={i} className="max-w-[82%] self-end rounded-[18px] rounded-br-md bg-brand px-3.5 py-2.5 text-[13.5px] text-white">
              {m.node}
            </div>
          ) : (
            <div key={i} className="max-w-[88%] self-start rounded-[18px] rounded-bl-md border border-violet/15 bg-violet-soft px-3.5 py-2.5 text-[13.5px] leading-relaxed">
              {m.node}
            </div>
          ),
        )}
        {chatMut.isPending && <div className="self-start text-xs text-muted">Đang tra cứu dữ liệu...</div>}
      </div>

      <div className="sticky bottom-0 flex flex-col gap-2.5 border-t border-line bg-white px-4 pb-6 pt-3">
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
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Hỏi hoặc yêu cầu đặt phòng..."
            aria-label="Câu hỏi cho trợ lý AI"
            className="h-11 flex-1 rounded-full border border-line-strong bg-white px-4 text-[14px] outline-none focus:border-violet"
          />
          <button
            type="submit"
            aria-label="Gửi"
            disabled={chatMut.isPending}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet text-white disabled:opacity-50"
          >
            <SendHorizontal className="h-[18px] w-[18px]" />
          </button>
        </form>
      </div>
    </MobileShell>
  );
}
