import { cn } from "@/lib/utils";

const CORNERS = [
  "top-0 left-0 border-t border-l",
  "top-0 right-0 border-t border-r",
  "bottom-0 left-0 border-b border-l",
  "right-0 bottom-0 border-r border-b",
];

/** Registration corners for a sheet. The parent has to be positioned. */
export function CornerTicks({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("pointer-events-none absolute inset-2", className)}
    >
      {CORNERS.map((corner) => (
        <span
          key={corner}
          className={cn("absolute size-3 border-line-input", corner)}
        />
      ))}
    </span>
  );
}
