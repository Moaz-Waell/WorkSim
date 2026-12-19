import { en } from "@/content/strings/en";

/** Always next to the name of an agent (UI-06, FR-54). Never animated. */
export function AiBadge() {
  return (
    <span className="type-mono-sm inline-flex h-5 shrink-0 items-center rounded-xs border border-ink-muted px-1 text-ink-muted">
      {en["ai.badge"]}
    </span>
  );
}
