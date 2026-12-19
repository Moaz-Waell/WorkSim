import { cn } from "@/lib/utils";

/** Diagonal tape for incidents. Decorative: the word "Incident" carries the meaning. */
export function HazardStripe({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "block h-2 w-full bg-surface-sunken bg-[repeating-linear-gradient(-45deg,var(--warning-stripe)_0_4px,transparent_4px_8px)]",
        className,
      )}
    />
  );
}
