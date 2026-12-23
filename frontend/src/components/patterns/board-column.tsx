import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import { COLUMN_GLYPHS } from "@/design/glyphs/columns";
import type { KanbanColumn, TicketView } from "@/lib/api/contracts";

import { TicketCard } from "./ticket-card";

interface BoardColumnProps {
  column: KanbanColumn;
  tickets: TicketView[];
  learner: string;
}

/** One column of the board: glyph, name, item count, total of points (UI-22), then its cards. */
export function BoardColumn({ column, tickets, learner }: BoardColumnProps) {
  const Glyph = COLUMN_GLYPHS[column];
  const points = tickets.reduce(
    (total, { storyPoints = 0 }) => total + storyPoints,
    0,
  );
  return (
    <div className="min-w-0 border border-line-strong bg-surface-sunken">
      <p className="flex max-w-none items-center gap-2 border-b border-line-strong bg-surface px-3 py-2">
        <Glyph size={18} className="shrink-0" />
        <span className="type-label">{en[`column.${column}`]}</span>
        <span className="type-mono-sm ml-auto text-ink-muted">
          {format(en["column.totals"], { count: tickets.length, points })}
        </span>
      </p>
      <ul className="grid gap-2 p-2">
        {tickets.map((ticket) => (
          <li key={ticket.id} className="min-w-0">
            <TicketCard ticket={ticket} learner={learner} />
          </li>
        ))}
      </ul>
    </div>
  );
}
