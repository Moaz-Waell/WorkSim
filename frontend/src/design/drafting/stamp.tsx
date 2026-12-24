import { en } from "@/content/strings/en";
import { cn } from "@/lib/utils";

const INKS = {
  approved: "text-success",
  changes: "text-danger",
  merged: "text-success",
  void: "text-danger",
  recorded: "text-primary",
  verified: "text-success",
};

export type StampKind = keyof typeof INKS;

interface StampProps {
  kind: StampKind;
  /**
   * The verdict has just come in: the stamp lands on the sheet (MO-05). Leave it out for
   * a verdict that was already there when the page opened.
   */
  arriving?: boolean;
}

/** An ink stamp for verdicts and records. */
export function Stamp({ kind, arriving = false }: StampProps) {
  return (
    <span
      data-stamp={kind}
      className={cn(
        "type-heading-md inline-block -rotate-2 rounded-xs border-2 border-current px-3 py-1 font-display tracking-[0.06em] whitespace-nowrap uppercase outline-1 -outline-offset-5 outline-current",
        INKS[kind],
        arriving && "motion-safe:animate-stamp",
      )}
    >
      {en[`stamp.${kind}`]}
    </span>
  );
}
