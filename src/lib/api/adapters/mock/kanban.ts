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
  if (enrollment?.userId !== user.id) throw new ApiError("NotFound");
  return enrollment;
}

function ownTicket(context: Context, id: TicketId) {
  const ticket = context.tables.tickets[id];
  const sprint = ticket && context.tables.sprints[ticket.sprintId];
  const enrollment = ownEnrollment(context, sprint?.enrollmentId);
  return { ticket: ticket!, enrollment };
}

function factsOf({ tables }: Context, ticket: TicketRow): TicketFacts {
  const inProgress = Object.values(tables.tickets).filter(
    ({ sprintId, owner, column }) =>
      sprintId === ticket.sprintId &&
      owner === "learner" &&
      column === "in_progress",
  ).length;
  return {
    ...ticket.facts,
    column: ticket.column,
    owner: ticket.owner,
    blocked: Boolean(ticket.blocked),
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
  const zone = user.shiftVersions.at(-1)?.timeZone ?? "UTC";
  const blocker = ticket.blocked?.byTicketId
    ? tables.tickets[ticket.blocked.byTicketId]
    : undefined;
  const parent = ticket.parentId ? tables.tickets[ticket.parentId] : undefined;
  return {
    id: ticket.id,
    key: ticket.key,
    type: ticket.type,
    title: ticket.title,
    description: ticket.description,
    acceptanceCriteria: ticket.acceptanceCriteria,
    points: ticket.points,
    column: ticket.column,
    owner: ticket.owner,
    assignee: ticket.assignee,
    required: ticket.required,
    dueOn: ticket.dueOn,
    overdue:
      ticket.column !== "done" &&
      Boolean(ticket.dueOn && ticket.dueOn < localDate(now, zone)),
    blocked: ticket.blocked && {
      reason: ticket.blocked.reason,
      byTicketKey: blocker?.key,
    },
    parentKey: parent?.key,
  };
}

function enforce(decision: Decision) {
  if (decision.allowed) return decision.code;
  throw new ApiError("RuleViolation", { rule: decision.rule });
}

function record(
  { tables, now }: Context,
  ticket: TicketRow,
  entry: Pick<ActivityRow, "kind" | "code" | "from" | "to">,
): void {
  const id = `activity-${Object.keys(tables.activity).length + 1}`;
  const at = new Date(now).toISOString();
  tables.activity[id] = { id, ticketId: ticket.id, at, ...entry };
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
            row.number === enrollment.currentSprint,
        );
        if (!sprint) throw new ApiError("NotFound");
        const { id, number, goal, status } = sprint;
        const tickets = Object.values(tables.tickets).filter(
          ({ sprintId }) => sprintId === id,
        );
        return {
          enrollmentId: enrollment.id,
          sprint: { id, number, goal, status },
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
        const code = enforce(decision);
        const from = ticket.column;
        record(context, ticket, { kind: "transition", code, from, to });
        ticket.column = to;
        return toView(context, ticket);
      }),

    flagBlocked: (ticketId, { reason, blockingTicketId }) =>
      engine.write("kanban.flagBlocked", (context) => {
        const { ticket, enrollment } = ownTicket(context, ticketId);
        const code = enforce(checkFlag("learner", factsOf(context, ticket)));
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
        ticket.blocked = {
          reason: reason.trim(),
          byTicketId: blockingTicketId,
        };
        record(context, ticket, { kind: "flag_set", code });
        return toView(context, ticket);
      }),

    clearFlag: (ticketId) =>
      engine.write("kanban.clearFlag", (context) => {
        const { ticket } = ownTicket(context, ticketId);
        const decision = checkClearFlag("learner", factsOf(context, ticket));
        const code = enforce(decision);
        delete ticket.blocked;
        record(context, ticket, { kind: "flag_cleared", code });
        return toView(context, ticket);
      }),
  };
}
