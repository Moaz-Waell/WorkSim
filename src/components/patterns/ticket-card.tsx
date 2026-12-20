import { LockSimpleIcon } from "@phosphor-icons/react/dist/ssr/LockSimple";

import { Avatar } from "@/components/ui/avatar";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import { HazardStripe } from "@/design/drafting/hazard-stripe";
import { TICKET_GLYPHS } from "@/design/glyphs/tickets";
import type { TicketView } from "@/lib/api/contracts";
import { formatBusinessDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

import { AiBadge } from "./ai-badge";
import { StatusChip } from "./status-chip";

interface TicketCardProps {
  ticket: TicketView;
  /** Whose board it is: the assignee of every ticket that is not a peer's. */
  learner: string;
}

/**
 * A ticket on the board (§2.9), without behaviour: dragging, focus and the menu come around
 * it (P4.2). A peer's card has a dashed border and a lock, because it cannot be moved.
 */
export function TicketCard({ ticket, learner }: TicketCardProps) {
  const { type, displayKey, title, storyPoints, owner, assignee } = ticket;
  const TypeGlyph = TICKET_GLYPHS[type];
  const incident = type === "incident";
  const peer = owner === "peer";
  const name = assignee?.displayName ?? learner;
  return (
    <article
      className={cn(
        "grid min-w-0 gap-2 overflow-hidden rounded-md border bg-surface-raised p-3 text-ink",
        peer ? "border-dashed border-line-input" : "border-line-strong",
      )}
    >
      {incident && <HazardStripe className="-mx-3 -mt-3 w-auto" />}
      <div className="type-mono-sm flex items-center gap-1.5 text-ink-muted">
        <TypeGlyph size={16} className="shrink-0" />
        <span className="sr-only">{en[`ticketType.${type}`]}</span>
        <span>{displayKey}</span>
        {peer && (
          <>
            <LockSimpleIcon size={14} aria-hidden className="shrink-0" />
            <span className="sr-only">{en["ticket.peerLocked"]}</span>
          </>
        )}
        {storyPoints !== undefined && (
          <span className="ml-auto">
            {format(en["ticket.points"], { count: storyPoints })}
          </span>
        )}
      </div>
      <p className="type-body-strong line-clamp-2">{title}</p>
      {(incident || ticket.blocked || ticket.overdue) && (
        <div className="flex flex-wrap gap-1.5">
          {incident && <StatusChip status="ticket.incident" />}
          {ticket.blocked && <StatusChip status="ticket.blocked" />}
          {ticket.overdue &&
            (ticket.dueOn ? (
              <StatusChip
                status="ticket.overdue"
                missed={formatBusinessDate(ticket.dueOn)}
              />
            ) : (
              <StatusChip status="ticket.overdue" />
            ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {assignee ? (
          <Avatar agent={assignee.agentRole} size="sm" decorative />
        ) : (
          <Avatar name={learner} size="sm" decorative />
        )}
        <span className="min-w-0 truncate">{name}</span>
        {assignee && <AiBadge />}
        {ticket.dueOn && !ticket.overdue && (
          <span className="ml-auto text-ink-muted">
            {format(en["ticket.due"], {
              date: formatBusinessDate(ticket.dueOn),
            })}
          </span>
        )}
      </div>
    </article>
  );
}
