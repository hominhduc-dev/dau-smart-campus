"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  label: string;
  title?: string;
  overlayClassName?: string;
  panelClassName?: string;
  children: React.ReactNode;
}

/** Hộp thoại bật nổi dùng chung (có nút đóng ≥ 44 px, bấm nền tối hoặc Escape để đóng) */
export function Modal({ open, onClose, label, title, overlayClassName, panelClassName, children }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={onClose}
      className={cn("fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4", overlayClassName)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative flex max-h-[90vh] w-full max-w-[540px] flex-col gap-3.5 overflow-y-auto rounded-card border border-line bg-white p-5 shadow-xl",
          panelClassName,
        )}
      >
        {title ? (
          <div className="flex items-center justify-between border-b border-line pb-2.5">
            <span className="text-sm font-bold text-ink">{title}</span>
            <button
              type="button"
              aria-label="Đóng"
              onClick={onClose}
              className="-mr-2 flex h-11 w-11 items-center justify-center rounded-control text-muted hover:bg-canvas hover:text-ink"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
        ) : (
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-control text-muted hover:bg-canvas hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
