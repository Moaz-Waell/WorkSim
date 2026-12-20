import { createServerMockApi, SHOWCASE } from "./adapters/mock/server";
import type {
  FileView,
  PortfolioEnrollment,
  PrView,
  ProfileView,
  PublicPortfolioView,
  RunView,
  TicketView,
} from "./contracts";

/** FR-71: the types with the priority Must. */
type MustEvent = (typeof SHOWCASE.incidents)[number]["eventType"];

export interface Showcase {
  learner: ProfileView;
  /** One ticket from Backlog to Done, with the records it left. */
  story: {
    ticket: TicketView;
    /** The Backlog while the ticket was still in it. */
    backlog: TicketView[];
    peer: TicketView;
    file: FileView;
    run: RunView;
    pullRequest: PrView;
    qaRun: RunView;
    mainRevision: number;
  };
  /** Every ticket of the running sprint. */
  board: TicketView[];
  incidents: { eventType: MustEvent; ticket: TicketView }[];
  portfolio: PublicPortfolioView;
  completed: PortfolioEnrollment;
}

function found<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`The showcase has no ${what}`);
  return value;
}

/**
 * The demo records of the landing page, for server components only. They go through the
 * ports like everything else, but always over the read-only engine (§4.3.4), also in an http
 * build: they are examples and belong to no account.
 */
export async function readShowcase(): Promise<Showcase> {
  const api = createServerMockApi();
  const [learner, catalog, file, run, qaRun, pullRequest, portfolio] =
    await Promise.all([
      api.auth.me(),
      api.enrollment.catalog({}),
      api.workspace.file(SHOWCASE.copyId, SHOWCASE.file),
      api.workspace.runStatus(SHOWCASE.visibleRunId),
      api.workspace.runStatus(SHOWCASE.qaRunId),
      api.review.pullRequest(SHOWCASE.pullRequestId),
      api.metrics.publicPortfolio(SHOWCASE.slug),
    ]);
  const current = found(
    catalog.find(({ enrollment }) => enrollment)?.enrollment,
    "open enrollment",
  );
  const [workspace, board, finishedBoard] = await Promise.all([
    api.workspace.workspace(current.id),
    api.kanban.board(current.id),
    api.kanban.board(SHOWCASE.finishedEnrollmentId),
  ]);
  const tickets = [...board.tickets, ...finishedBoard.tickets];
  const ticketOf = (key: string) =>
    found(
      tickets.find(({ displayKey }) => displayKey === key),
      key,
    );

  return {
    learner,
    story: {
      ticket: ticketOf(SHOWCASE.storyTicket),
      backlog: [
        // Before the sprint was planned, it had no due date.
        { ...ticketOf(SHOWCASE.storyTicket), dueOn: undefined },
        ...board.tickets.filter(
          ({ kanbanColumn, owner }) =>
            kanbanColumn === "backlog" && owner === "learner",
        ),
      ],
      peer: found(
        board.tickets.find(
          ({ kanbanColumn, owner }) =>
            kanbanColumn === "to_do" && owner === "peer",
        ),
        "peer ticket",
      ),
      file,
      run,
      pullRequest,
      qaRun,
      mainRevision: workspace.mainRevision,
    },
    board: board.tickets,
    incidents: SHOWCASE.incidents.map(({ eventType, displayKey }) => ({
      eventType,
      ticket: ticketOf(displayKey),
    })),
    portfolio,
    completed: found(
      portfolio.enrollments.find(({ status }) => status === "completed"),
      "completed enrollment",
    ),
  };
}
