"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

interface OtpInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  "aria-label"?: string;
}

/**
 * Ô nhập mã xác thực 6 chữ số theo chuẩn NameThatUI / shadcn InputOTP:
 * 6 ô tách thành 2 nhóm 3 chữ số ngăn bởi dấu gạch ngắn; phía trên/dưới là duy nhất một
 * <input type="text" inputMode="numeric" autoComplete="one-time-code"> thật để giữ autofill và dán (paste).
 */
export function OtpInput({
  id,
  value,
  onChange,
  disabled,
  invalid,
  autoFocus,
  "aria-label": ariaLabel = "Mã xác thực 6 chữ số",
}: OtpInputProps) {
  const [focused, setFocused] = useState(false);
  const digits = value.replace(/\D/g, "").slice(0, 6);
  const activeIdx = focused ? Math.min(digits.length, 5) : -1;

  const renderSlot = (index: number, groupPos: "first" | "middle" | "last") => {
    const char = digits[index] ?? "";
    const isActive = index === activeIdx;
    const showCaret = isActive && !char;
    return (
      <div
        key={index}
        aria-hidden
        className={cn(
          "relative flex h-12 flex-1 items-center justify-center border-y border-r bg-white text-lg font-bold tabular-nums text-ink transition-colors",
          groupPos === "first" && "rounded-l-control border-l",
          groupPos === "last" && "rounded-r-control",
          invalid ? "border-danger" : "border-line-strong",
          isActive && (invalid ? "z-10 border-danger ring-2 ring-danger/25" : "z-10 border-brand ring-2 ring-brand/25"),
          disabled && "bg-canvas text-muted",
        )}
      >
        {char}
        {showCaret && <span className="otp-caret pointer-events-none h-5 w-[1.5px] rounded-full bg-brand" />}
      </div>
    );
  };

  return (
    <div className={cn("relative flex items-center gap-2.5", disabled && "opacity-70")}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={6}
        value={digits}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-label={ariaLabel}
        aria-invalid={invalid}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
        className="absolute inset-0 z-20 h-full w-full cursor-text opacity-0 disabled:cursor-not-allowed"
      />
      <div className="flex flex-1">
        {renderSlot(0, "first")}
        {renderSlot(1, "middle")}
        {renderSlot(2, "last")}
      </div>
      <span aria-hidden className="h-0.5 w-3 shrink-0 rounded-full bg-line-strong" />
      <div className="flex flex-1">
        {renderSlot(3, "first")}
        {renderSlot(4, "middle")}
        {renderSlot(5, "last")}
      </div>
    </div>
  );
}
