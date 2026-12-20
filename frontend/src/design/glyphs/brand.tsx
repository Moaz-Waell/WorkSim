import { en } from "@/content/strings/en";
import { cn } from "@/lib/utils";

/** The registration mark: a crosshair circle with the signal-orange centre. */
export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden
      className="shrink-0"
    >
      <circle cx={12} cy={12} r={7} />
      <path d="M12 1v6M12 17v6M1 12h6M17 12h6" />
      <circle cx={12} cy={12} r={3} fill="var(--signal)" stroke="none" />
    </svg>
  );
}

/** Mark and name in expanded Archivo. The text is the accessible name. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "type-heading-lg inline-flex items-center gap-2 [font-stretch:125%]",
        className,
      )}
    >
      <BrandMark />
      {en["app.name"]}
    </span>
  );
}
