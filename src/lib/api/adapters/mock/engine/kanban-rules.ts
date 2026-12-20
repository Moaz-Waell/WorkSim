import type {
  KanbanColumn,
  TicketOwner,
  TransitionCode,
} from "../../../contracts";

export const COLUMNS: readonly KanbanColumn[] = [
  "backlog",
  "to_do",
  "in_progress",
  "code_review",
  "in_qa",
  "done",
];

/** The roles that Appendix A names as actors. */
export type Actor = "learner" | "scrum_master" | "tech_lead" | "system";

/** What the rules need to know about a ticket. Absent flags count as false. */
export interface TicketFacts {
  column: KanbanColumn;
  owner: TicketOwner;
  blocked: boolean;
  /** The learner's tickets In Progress, and the limit (FR-23). */
  inProgress: number;
  wipLimit: number;
  /** T1: planned for the sprint, or picked as alternative work (FR-25). */
  planned?: boolean;
  /** T3 */
  openPr?: boolean;
  /** T4: on the current state of the working copy (FR-43). */
  latestRunPassed?: boolean;
  /** T5: the gate failed, changes were requested, the PR was withdrawn or needs an update. */
  returned?: boolean;
  /** T6: the gate passed and the verdict is Approve. */
  approved?: boolean;
  /** T7: the snapshot is merged into `main`. */
  merged?: boolean;
  /** T8: the hidden suite failed, or `main` has moved on. */
  failedQa?: boolean;
  /**
   * P1: the next step of the authored path. Absent before sprint planning starts the path, at
   * its end, and while an event or a pause holds the ticket (SEQ-19).
   */
  peerStep?: PeerStep;
  /** P1: business minutes since the ticket came into its column. */
  minutesInColumn?: number;
}

/** The move that the authored path of a peer ticket has next. */
export interface PeerStep {
  to: KanbanColumn;
  /** How long the ticket stays in the column before it. */
  afterBusinessMinutes: number;
}

/** The code of a transition, or the requirement that forbids the move (UI-23). */
export type RuleCode = TransitionCode | "FR-22" | "FR-23" | "Appendix A";

export type Decision =
  { allowed: true; code: TransitionCode } | { allowed: false; rule: RuleCode };

interface Transition {
  code: TransitionCode;
  from: KanbanColumn;
  to: KanbanColumn;
  actors: readonly Actor[];
  /** Checked in order; the first that does not hold names the rule. */
  guards: readonly {
    rule: RuleCode;
    holds: (ticket: TicketFacts) => boolean;
  }[];
}

/** SRS Appendix A, T1 to T8, row by row. */
export const TRANSITIONS: readonly Transition[] = [
  {
    code: "T1",
    from: "backlog",
    to: "to_do",
    actors: ["scrum_master"],
    guards: [{ rule: "T1", holds: ({ planned }) => Boolean(planned) }],
  },
  {
    code: "T2",
    from: "to_do",
    to: "in_progress",
    actors: ["learner"],
    guards: [
      { rule: "T2", holds: ({ blocked }) => !blocked },
      {
        rule: "FR-23",
        holds: ({ inProgress, wipLimit }) => inProgress < wipLimit,
      },
    ],
  },
  {
    code: "T3",
    from: "in_progress",
    to: "to_do",
    actors: ["learner"],
    guards: [{ rule: "T3", holds: ({ openPr }) => !openPr }],
  },
  {
    code: "T4",
    from: "in_progress",
    to: "code_review",
    actors: ["system"],
    guards: [
      { rule: "T4", holds: ({ latestRunPassed }) => Boolean(latestRunPassed) },
    ],
  },
  {
    code: "T5",
    from: "code_review",
    to: "in_progress",
    actors: ["system", "tech_lead", "learner"],
    guards: [{ rule: "T5", holds: ({ returned }) => Boolean(returned) }],
  },
  {
    code: "T6",
    from: "code_review",
    to: "in_qa",
    actors: ["system"],
    guards: [{ rule: "T6", holds: ({ approved }) => Boolean(approved) }],
  },
  {
    code: "T7",
    from: "in_qa",
    to: "done",
    actors: ["system"],
    guards: [{ rule: "T7", holds: ({ merged }) => Boolean(merged) }],
  },
  {
    code: "T8",
    from: "in_qa",
    to: "in_progress",
    actors: ["system"],
    guards: [{ rule: "T8", holds: ({ failedQa }) => Boolean(failedQa) }],
  },
];

const allow = (code: TransitionCode): Decision => ({ allowed: true, code });
const reject = (rule: RuleCode): Decision => ({ allowed: false, rule });

/**
 * P1 (PeerScheduleGuard): only the scheduler moves a peer ticket, only to the next column on
 * its authored path, and only once the authored time has passed. T2 to T8 do not apply. For
 * the learner it is a question of ownership, whatever the target (UC-15 A4).
 */
function checkPeerMove(
  actor: Actor,
  { peerStep, minutesInColumn = 0 }: TicketFacts,
  to: KanbanColumn,
): Decision {
  if (actor === "learner") return reject("FR-22");
  const due =
    peerStep?.to === to && minutesInColumn >= peerStep.afterBusinessMinutes;
  return actor === "system" && due ? allow("P1") : reject("P1");
}

/** Appendix A with ownership (FR-22) and the work-in-progress limit (FR-23). */
export function checkMove(
  actor: Actor,
  ticket: TicketFacts,
  to: KanbanColumn,
): Decision {
  // Sprint planning moves the peer tickets too (T1, UC-19); their schedule starts there.
  const planning =
    actor === "scrum_master" && ticket.column === "backlog" && to === "to_do";
  if (ticket.owner === "peer" && !planning) {
    return checkPeerMove(actor, ticket, to);
  }
  if (actor === "learner") {
    const forbidden = to === "in_qa" || to === "done";
    if (forbidden && to !== ticket.column) return reject("FR-22");
  }

  const transition = TRANSITIONS.find(
    (entry) => entry.from === ticket.column && entry.to === to,
  );
  if (!transition) return reject("Appendix A");

  if (!transition.actors.includes(actor)) return reject(transition.code);
  const broken = transition.guards.find(({ holds }) => !holds(ticket));
  return broken ? reject(broken.rule) : allow(transition.code);
}

const canFlag = (actor: Actor) => actor === "learner" || actor === "system";

/** F1. The length of the reason is checked with the form (422), not here. */
export function checkFlag(actor: Actor, ticket: TicketFacts): Decision {
  if (actor === "learner" && ticket.owner === "peer") return reject("FR-22");
  const flaggable =
    ticket.column === "to_do" || ticket.column === "in_progress";
  return canFlag(actor) && flaggable ? allow("F1") : reject("F1");
}

/** F2 */
export function checkClearFlag(actor: Actor, ticket: TicketFacts): Decision {
  if (actor === "learner" && ticket.owner === "peer") return reject("FR-22");
  return canFlag(actor) && ticket.blocked ? allow("F2") : reject("F2");
}

/** Where the learner may drop the ticket now (G-UI-2). */
export const allowedMoves = (ticket: TicketFacts): KanbanColumn[] =>
  COLUMNS.filter((to) => checkMove("learner", ticket, to).allowed);
