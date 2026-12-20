import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr/SealCheck";

import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import type { Instant } from "@/lib/api/contracts";
import { formatRecordedAt } from "@/lib/dates";

/** The integrity marker of a record (FR-87, UI-54). */
export function RecordMark({ at }: { at: Instant }) {
  return (
    <p className="type-mono-sm flex items-center gap-1.5 text-ink-muted">
      <SealCheckIcon size={16} aria-hidden className="shrink-0 text-primary" />
      {format(en["marker.recordedAt"], { time: formatRecordedAt(at) })}
    </p>
  );
}
