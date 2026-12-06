"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { AdminNavLinks } from "./nav-links";
import { NAV, type AdminSection } from "./shell";

/** Thanh trên cùng của Web Admin khi màn hình < 1024 px: logo, mục đang mở, nút mở menu ngăn kéo */
export function AdminTopBar({ active }: { active: AdminSection }) {
  const [open, setOpen] = useState(false);
  const current = NAV.find((n) => n.key === active);

  // Esc đóng menu; khoá cuộn trang phía sau khi menu mở
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="sticky top-0 z-40 lg:hidden">
      <header className="flex h-14 items-center gap-2.5 bg-ink px-3 text-white">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Mở menu quản trị"
          aria-expanded={open}
          aria-controls="admin-drawer"
          className="flex h-11 w-11 items-center justify-center rounded-[10px] hover:bg-white/10"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>
        <Link href="/admin" className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/dau-logo.png" alt="Logo Trường Đại học Kiến trúc Đà Nẵng" width={24} height={24} className="h-6 w-6 object-contain" />
          </span>
          <span className="hidden truncate text-[14px] font-bold min-[400px]:inline">Smart Campus</span>
        </Link>
        <span className="ml-auto truncate pl-2 text-[12.5px] text-[#9aa6b8]">{current?.label}</span>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 flex">
          <nav id="admin-drawer" aria-label="Quản trị" className="flex h-dvh w-[280px] max-w-[85vw] flex-col gap-1 overflow-y-auto bg-ink px-4 py-4">
            <div className="flex items-center justify-between px-1 pb-4">
              <span className="text-[15px] font-bold text-white">
                Smart Campus
                <span className="block text-[11.5px] font-normal text-[#9aa6b8]">Web Admin</span>
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng menu"
                className="flex h-11 w-11 items-center justify-center rounded-[10px] text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <AdminNavLinks active={active} onNavigate={() => setOpen(false)} />
          </nav>
          <button type="button" aria-label="Đóng menu" onClick={() => setOpen(false)} className="flex-1 bg-black/45" />
        </div>
      )}
    </div>
  );
}
