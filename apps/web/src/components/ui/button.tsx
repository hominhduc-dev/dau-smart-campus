import { cn } from "@/lib/cn";

type Variant = "primary" | "accent" | "success" | "danger" | "dark" | "outline" | "ghost" | "soft";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-ink",
  accent: "bg-accent text-white hover:bg-accent-ink",
  success: "bg-success text-white hover:brightness-95",
  danger: "bg-danger text-white hover:bg-danger-strong",
  dark: "bg-ink text-white hover:bg-black",
  outline: "border border-line-strong bg-white text-ink hover:bg-canvas",
  ghost: "bg-transparent text-ink hover:bg-canvas",
  soft: "bg-brand-soft text-brand hover:brightness-95",
};

const sizes: Record<Size, string> = {
  sm: "relative hit-44 h-9 px-3 text-[13px] rounded-[10px]",
  md: "h-11 px-4 text-sm rounded-control",
  lg: "h-[52px] px-5 text-[15px] rounded-[14px]",
  icon: "h-11 w-11 rounded-control",
};

/** Dùng cho cả <button> và <Link>: className={buttonVariants({...})} */
export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 font-semibold transition-[filter,background-color] select-none",
    "disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
    variants[variant],
    sizes[size],
    className,
  );
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={buttonVariants({ variant, size, className })} {...props} />;
}
