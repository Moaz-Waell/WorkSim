import Link from "next/link";
import { useId } from "react";

import { buttonStyles } from "@/components/ui/button-styles";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import type { EnrollmentCard, TimeZone } from "@/lib/api/contracts";

import { useDrawings } from "./drawings-context";
import { enrollmentName } from "./enrollment-sheet";
import { formatDate } from "./format";

interface CompletedRowProps {
  card: EnrollmentCard;
  zone: TimeZone;
}

function CompletedRow({ card, zone }: CompletedRowProps) {
  const { chips } = useDrawings();
  const name = useId();
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <div className="min-w-0 flex-1 basis-60">
        <h3 id={name} className="type-heading-sm break-words">
          {enrollmentName(card)}
        </h3>
        {card.completedAt && (
          <p className="text-ink-muted">
            {format(en["enrollment.completedOn"], {
              date: formatDate(card.completedAt, zone),
            })}
          </p>
        )}
      </div>
      {chips[card.status]}
      <Link
        // The page comes in P8.2.
        prefetch={false}
        href={`/enrollments/${card.id}/complete`}
        aria-describedby={name}
        className={buttonStyles({ variant: "secondary" })}
      >
        {en["action.viewCompletion"]}
      </Link>
    </li>
  );
}

interface CompletedListProps {
  cards: EnrollmentCard[];
  zone: TimeZone;
}

export function CompletedList({ cards, zone }: CompletedListProps) {
  const title = useId();
  return (
    <section aria-labelledby={title} className="grid gap-3">
      <h2 id={title} className="type-heading-md">
        {en["dashboard.completed"]}
      </h2>
      <ul className="divide-y divide-line border border-line-strong bg-surface">
        {cards.map((card) => (
          <CompletedRow key={card.id} card={card} zone={zone} />
        ))}
      </ul>
    </section>
  );
}
