import {
  ApiError,
  type BoardView,
  type EnrollmentId,
  type TicketId,
  type TicketView,
} from "../../contracts";
import type { KanbanApi } from "../../ports";

import {
  allowedMoves,
  checkClearFlag,
  checkFlag,
  checkMove,
  type Decision,
  type TicketFacts,
} from "./engine/kanban-rules";
import type { Context, SimEngine } from "./engine/sim-engine";
import type { ActivityRow, EnrollmentRow, TicketRow } from "./engine/tables";

/** FR-23: the default. */
const WIP_LIMIT = 2;
/** FR-24 */
const MIN_REASON = 10;

/** Someone else's enrollment looks like one that does not exist (R-3). */
function ownEnrollment(
  { tables, user }: Context,
  id: EnrollmentId | undefined,
): EnrollmentRow {
  const enrollment = id ? tables.enrollments[id] : undefined;
  if (enrollment?.learnerId !== user.id) throw new ApiError("NotFound");
  return enrollment;
}

function ownTicket(context: Context, id: TicketId) {
  const ticket = context.tables.tickets[id];
  const enrollment = ownEnrollment(context, ticket?.enrollmentId);
  return { ticket: ticket!, enrollment };
}

/** Where P1 allows the peer ticket to go next, and how long it has waited for it. */
function peerFacts(
  { tables, now, clockOf }: Context,
  { enrollmentId, peerPlan, kanbanColumn, heldByEventId }: TicketRow,
): Pick<TicketFacts, "peerStep" | "minutesInColumn"> {
  if (!peerPlan) return {};
  const enrollment = tables.enrollments[enrollmentId]!;
  const { stages, columnSince } = peerPlan;
  // Backlog is not a stage: the path starts with sprint planning.
  const index = stages.findIndex(({ column }) => column === kanbanColumn);
  const minutes = stages[index]?.businessMinutes;
  const next = stages[index + 1];
  const running = enrollment.status === "active" && !heldByEventId;
  return {
    minutesInColumn: clockOf(enrollment).businessMinutesBetween(
      Date.parse(columnSince),
      now,
    ),
    ...(running &&
      minutes !== undefined &&
      next && {
        peerStep: { to: next.column, afterBusinessMinutes: minutes },
      }),
  };
}

/** What the rules need to know. The scheduler (P4.2) uses it too. */
export function factsOf(context: Context, ticket: TicketRow): TicketFacts {
  const inProgress = Object.values(context.tables.tickets).filter(
    ({ sprintId, owner, kanbanColumn }) =>
      sprintId === ticket.sprintId &&
      owner === "learner" &&
      kanbanColumn === "in_progress",
  ).length;
  return {
    ...ticket.facts,
    ...peerFacts(context, ticket),
    column: ticket.kanbanColumn,
    owner: ticket.owner,
    blocked: Boolean(ticket.blockedReason),
    inProgress,
    wipLimit: WIP_LIMIT,
  };
}

/** The date in the learner's time zone, as "2026-12-14". */
const localDate = (now: number, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

function toView({ tables, user, now }: Context, ticket: TicketRow): TicketView {
  const zone = user.shiftVersions.at(-1)?.timezone ?? "UTC";
  const keyOf = (id?: TicketId) =>
    (id ? tables.tickets[id] : undefined)?.displayKey;
  return {
    id: ticket.id,
    displayKey: ticket.displayKey,
    type: ticket.type,
    title: ticket.title,
    description: ticket.description,
    acceptanceCriteria: ticket.acceptanceCriteria,
    storyPoints: ticket.storyPoints,
    kanbanColumn: ticket.kanbanColumn,
    owner: ticket.owner,
    assignee: ticket.assignee,
    required: ticket.required,
    dueOn: ticket.dueOn,
    overdue:
      ticket.kanbanColumn !== "done" &&
      Boolean(ticket.dueOn && ticket.dueOn < localDate(now, zone)),
    blocked: ticket.blockedReason
      ? {
          reason: ticket.blockedReason,
          byTicketKey: keyOf(ticket.blockedByTicketId),
        }
      : undefined,
    parentKey: keyOf(ticket.parentTicketId),
  };
}

function enforce(decision: Decision) {
  if (decision.allowed) return decision.code;
  throw new ApiError("RuleViolation", { rule: decision.rule });
}

function record(
  { tables, now }: Context,
  ticket: TicketRow,
  entry: Pick<ActivityRow, "kind" | "transition" | "fromColumn" | "toColumn">,
): void {
  const id = `activity-${Object.keys(tables.activity).length + 1}`;
  tables.activity[id] = {
    id,
    ticketId: ticket.id,
    actor: "learner",
    occurredAt: new Date(now).toISOString(),
    ...entry,
  };
}

const invalid = (field: string, message: string) =>
  new ApiError("ValidationError", { fieldErrors: { [field]: message } });

/** The standup comes with the chat (P6.2). */
export function mockKanban(
  engine: SimEngine,
): Omit<KanbanApi, "answerStandup"> {
  return {
    board: (enrollmentId) =>
      engine.read("kanban.board", (context): BoardView => {
        const enrollment = ownEnrollment(context, enrollmentId);
        const { tables } = context;
        const sprint = Object.values(tables.sprints).find(
          (row) =>
            row.enrollmentId === enrollment.id &&
            row.sprintNo === enrollment.currentSprintNo,
        );
        if (!sprint) throw new ApiError("NotFound");
        const { id, sprintNo, goal, status } = sprint;
        const tickets = Object.values(tables.tickets).filter(
          ({ sprintId }) => sprintId === id,
        );
        return {
          enrollmentId: enrollment.id,
          sprint: { id, sprintNo, goal, status },
          tickets: tickets.map((ticket) => toView(context, ticket)),
          wipLimit: WIP_LIMIT,
          allowedMoves: Object.fromEntries(
            tickets.map((ticket) => [
              ticket.id,
              allowedMoves(factsOf(context, ticket)),
            ]),
          ),
        };
      }),

    moveTicket: (ticketId, { to }) =>
      engine.write("kanban.moveTicket", (context) => {
        const { ticket } = ownTicket(context, ticketId);
        const decision = checkMove("learner", factsOf(context, ticket), to);
        const transition = enforce(decision);
        const fromColumn = ticket.kanbanColumn;
        record(context, ticket, {
          kind: "transition",
          transition,
          fromColumn,
          toColumn: to,
        });
        ticket.kanbanColumn = to;
        return toView(context, ticket);
      }),

    flagBlocked: (ticketId, { reason, blockingTicketId }) =>
      engine.write("kanban.flagBlocked", (context) => {
        const { ticket, enrollment } = ownTicket(context, ticketId);
        const transition = enforce(
          checkFlag("learner", factsOf(context, ticket)),
        );
        if (reason.trim().length < MIN_REASON) {
          throw invalid("reason", `Write at least ${MIN_REASON} characters.`);
        }
        if (blockingTicketId) {
          const blocker = ownTicket(context, blockingTicketId);
          const usable =
            blocker.enrollment.id === enrollment.id &&
            blocker.ticket.id !== ticket.id;
          if (!usable) {
            throw invalid(
              "blockingTicketId",
              "Choose another ticket of this simulation.",
            );
          }
        }
        ticket.blockedReason = reason.trim();
        ticket.blockedByTicketId = blockingTicketId;
        record(context, ticket, { kind: "flag_set", transition });
        return toView(context, ticket);
      }),

    clearFlag: (ticketId) =>
      engine.write("kanban.clearFlag", (context) => {
        const { ticket } = ownTicket(context, ticketId);
        const decision = checkClearFlag("learner", factsOf(context, ticket));
        const transition = enforce(decision);
        delete ticket.blockedReason;
        delete ticket.blockedByTicketId;
        record(context, ticket, { kind: "flag_cleared", transition });
        return toView(context, ticket);
      }),
  };
}
