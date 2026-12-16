"use client";

import { cn } from "@/lib/cn";

export interface MobileTabItem<T extends string> {
  key: T;
  label: string;
  badge?: number;
}

/** Thanh chuyển tab gọn cho màn hình mobile/tablet (< lg hoặc < md tuỳ className) */
export function MobileTabs<T extends string>({
  tabs,
  value,
  onChange,
  ariaLabel = "Chuyển mục hiển thị",
  className,
}: {
  tabs: readonly MobileTabItem<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn("flex gap-1.5 rounded-[12px] border border-line bg-white p-1 lg:hidden", className)}
    >
      {tabs.map((tab) => {
        const active = tab.key === value;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.key)}
            className={cn(
              "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[9px] px-3 text-[13px] font-semibold transition-colors",
              active ? "bg-ink text-white" : "text-muted hover:bg-canvas hover:text-ink",
            )}
          >
            <span className="truncate">{tab.label}</span>
            {typeof tab.badge === "number" && tab.badge > 0 && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none tabular-nums",
                  active ? "bg-accent text-white" : "bg-canvas text-ink",
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
