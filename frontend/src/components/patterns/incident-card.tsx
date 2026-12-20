import type { ReactNode } from "react";

import { en } from "@/content/strings/en";
import { HazardStripe } from "@/design/drafting/hazard-stripe";
import type { EventType, TicketView } from "@/lib/api/contracts";

import { StatusChip } from "./status-chip";

interface IncidentCardProps {
  eventType: EventType;
  ticket: TicketView;
  /** "Open incident SIM-22" in the chat (UI-43). */
  action?: ReactNode;
}

/** The announcement of an event: what happened, and the ticket that came with it (FR-75). */
export function IncidentCard({ eventType, ticket, action }: IncidentCardProps) {
  return (
    <article className="min-w-0 overflow-hidden rounded-md border border-line-strong bg-surface-raised">
      <HazardStripe />
      <div className="grid gap-2 p-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <StatusChip status="ticket.incident" />
          <span className="text-ink-muted max-md:order-last max-md:w-full">
            {en[`event.${eventType}`]}
          </span>
          <span className="type-mono-sm ml-auto text-ink-muted">
            {ticket.displayKey}
          </span>
        </div>
        <p className="type-heading-sm">{ticket.title}</p>
        <p>{ticket.description}</p>
        {action}
      </div>
    </article>
  );
}
