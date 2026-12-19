import { cn } from "@/lib/utils";

export type ButtonVariant =
  "primary" | "secondary" | "ghost" | "danger" | "link";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-fg hover:bg-primary-hover active:bg-primary-hover",
  secondary:
    "border-line-input bg-surface text-ink hover:bg-surface-sunken active:bg-primary-soft active:text-primary-soft-fg",
  ghost:
    "text-ink-muted hover:bg-surface-sunken hover:text-ink active:bg-primary-soft active:text-primary-soft-fg",
  danger:
    "bg-danger text-primary-fg hover:bg-[color-mix(in_oklab,var(--danger),var(--ink)_14%)] active:bg-[color-mix(in_oklab,var(--danger),var(--ink)_14%)]",
  link: "cursor-pointer text-primary underline underline-offset-3 hover:text-primary-hover hover:decoration-2 active:text-primary-hover",
};

const BLOCKED: Record<ButtonVariant, string> = {
  primary: "border-line bg-surface-sunken text-ink-subtle",
  secondary: "border-line bg-surface-sunken text-ink-subtle",
  danger: "border-line bg-surface-sunken text-ink-subtle",
  ghost: "text-ink-subtle",
  link: "text-ink-subtle",
};

const HEIGHTS: Record<ButtonSize, string> = {
  sm: "h-7",
  md: "h-8",
  lg: "h-10",
};

const PADDING: Record<ButtonSize, string> = {
  sm: "px-3",
  md: "px-3",
  lg: "px-4",
};

const SQUARE: Record<ButtonSize, string> = { sm: "w-7", md: "w-8", lg: "w-10" };

interface ButtonStyle {
  variant?: ButtonVariant;
  size?: ButtonSize;
  square?: boolean;
  blocked?: boolean;
}

/** Also usable on a `<Link>` that should look like a button. */
export function buttonStyles({
  variant = "primary",
  size = "md",
  square = false,
  blocked = false,
}: ButtonStyle = {}): string {
  return cn(
    "type-body-strong relative inline-flex shrink-0 items-center justify-center gap-2 rounded-sm border border-transparent whitespace-nowrap select-none",
    HEIGHTS[size],
    square ? SQUARE[size] : variant === "link" ? "px-0" : PADDING[size],
    blocked ? BLOCKED[variant] : VARIANTS[variant],
  );
}
