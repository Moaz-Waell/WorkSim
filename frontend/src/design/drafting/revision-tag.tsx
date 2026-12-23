import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";

/** "Rev 2", as in the revision column of a drawing. */
export function RevisionTag({ rev }: { rev: string | number }) {
  return (
    <span className="type-label inline-flex h-5 items-center border border-line-input bg-surface px-1.5 whitespace-nowrap text-ink tabular-nums">
      {format(en["revision.tag"], { revision: rev })}
    </span>
  );
}
