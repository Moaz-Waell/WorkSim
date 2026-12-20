import type { PrView, RevisionView } from "../../contracts";
import type { ReviewApi } from "../../ports";

import type { Context, SimEngine } from "./engine/sim-engine";
import type { RevisionRow } from "./engine/tables";
import { ownEnrollment } from "./ownership";

function toRevision({ tables }: Context, row: RevisionRow): RevisionView {
  const { id, pullRequestId, ...revision } = row;
  const round = Object.values(tables.rounds).find(
    ({ prRevisionId }) => prRevisionId === id,
  );
  const comments = Object.values(tables.comments).filter(
    (comment) =>
      comment.pullRequestId === pullRequestId &&
      comment.reviewRoundId === round?.id,
  );
  const failed = Object.values(tables.runs)
    .filter((run) => run.kind === "qa" && run.prRevisionId === id)
    .flatMap(({ results }) => results)
    .filter(({ outcome }) => outcome === "failed" || outcome === "error");
  return {
    ...revision,
    ...(round && {
      round: { roundNo: round.roundNo, kind: round.kind },
      verdict: round.recordedVerdict,
    }),
    comments: comments.map(
      ({ id, filePath, line, severity, downgraded, body, ...rest }) => ({
        id,
        filePath,
        line,
        severity,
        downgraded,
        body,
        replies: rest.replies,
        resolved: rest.resolved,
      }),
    ),
    // The timeline comes with the review pipeline (P7.1).
    events: [],
    failedHiddenTests: failed.map(({ name, category }) => ({ name, category })),
  };
}

/** Reading only. Submitting, replies and the pipeline come in P7.1. */
export function mockReview(engine: SimEngine): Pick<ReviewApi, "pullRequest"> {
  return {
    pullRequest: (prId) =>
      engine.read("review.pullRequest", (context): PrView => {
        const { tables } = context;
        const row = tables.pullRequests[prId];
        ownEnrollment(context, row?.enrollmentId);
        const { id, ticketId, status } = row!;
        const ticket = tables.tickets[ticketId]!;
        return {
          id,
          ticketId,
          ticketKey: ticket.displayKey,
          title: ticket.title,
          status,
          revisions: Object.values(tables.revisions)
            .filter(({ pullRequestId }) => pullRequestId === id)
            .toSorted((a, b) => a.revisionNo - b.revisionNo)
            .map((revision) => toRevision(context, revision)),
        };
      }),
  };
}
