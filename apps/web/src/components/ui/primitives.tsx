import { cn } from "@/lib/cn";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-card border border-line bg-white p-4", className)} {...props} />;
}

type Tone = "brand" | "accent" | "warn" | "success" | "danger" | "violet" | "neutral" | "dark" | "solidDanger";
const tones: Record<Tone, string> = {
  brand: "bg-brand-soft text-brand-ink",
  accent: "bg-accent-soft text-accent-ink",
  warn: "bg-warn-soft text-accent-ink",
  success: "bg-success-soft text-success-ink",
  danger: "bg-danger-soft text-danger-strong",
  violet: "bg-violet-soft text-violet",
  neutral: "bg-[#f1f3f6] text-[#334155]",
  dark: "bg-ink text-white",
  solidDanger: "bg-danger text-white",
};

export function Badge({
  tone = "neutral",
  pill = true,
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone; pill?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-[3px] text-[11.5px] font-semibold",
        pill ? "rounded-full" : "rounded-md",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-2 block text-[12.5px] font-semibold text-[#334155]", className)} {...props} />;
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-12 w-full rounded-control border border-line-strong bg-white px-3.5 text-[14.5px] text-ink placeholder:text-subtle",
        "focus:outline-2 focus:outline-brand",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full resize-none rounded-control border border-line-strong bg-white px-3 py-2.5 text-[13.5px] leading-relaxed text-ink",
        "focus:outline-2 focus:outline-brand",
        className,
      )}
      {...props}
    />
  );
}

export function Switch({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        // Vùng chạm 44 px (before) quanh công tắc 28 px – kích thước nhìn thấy giữ theo thiết kế
        "relative h-7 w-12 shrink-0 rounded-full transition-colors before:absolute before:-inset-y-2 before:inset-x-0 before:content-['']",
        checked ? "bg-brand" : "bg-[#c7ced8]",
        className,
      )}
    >
      <span
        className={cn(
          "absolute top-[3px] h-[22px] w-[22px] rounded-full bg-white transition-[left]",
          checked ? "left-[23px]" : "left-[3px]",
        )}
      />
    </button>
  );
}

/** Nhóm chip lọc (Tất cả / Sự cố / …) */
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("no-scrollbar -my-1.5 flex gap-2 overflow-x-auto py-1.5", className)}>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          aria-pressed={o === value}
          className={cn(
            // Chip cao 32 px, vùng chạm 44 px (before); nhóm cần py-1.5 để vùng chạm không bị cắt khi cuộn ngang
            "relative h-8 shrink-0 rounded-full border px-3 text-[12.5px] font-medium before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-['']",
            o === value ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink",
          )}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

/** Tab gạch chân */
export function UnderlineTabs<T extends string>({
  tabs,
  value,
  onChange,
  activeColor = "brand",
}: {
  tabs: readonly { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  activeColor?: "brand" | "success";
}) {
  return (
    <div role="tablist" className="flex">
      {tabs.map((t) => {
        const on = t.id === value;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={on}
            type="button"
            onClick={() => onChange(t.id)}
            className={cn(
              "h-11 flex-1 border-b-2 text-[13.5px] font-semibold",
              on
                ? activeColor === "success"
                  ? "border-success text-success"
                  : "border-brand text-brand"
                : "border-transparent text-muted",
            )}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between">
      <h2 className="text-[15px] font-bold">{children}</h2>
      {action}
    </div>
  );
}

export function EmptyState({ title, hint, icon }: { title: string; hint?: string; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
      {icon && <div className="mb-1 text-subtle">{icon}</div>}
      <p className="text-sm font-semibold">{title}</p>
      {hint && <p className="max-w-[260px] text-[12.5px] text-muted">{hint}</p>}
    </div>
  );
}
