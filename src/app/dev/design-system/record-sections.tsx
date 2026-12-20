import { CodeBlock } from "@/components/patterns/code-block";
import { BoardColumn } from "@/components/patterns/board-column";
import { IncidentCard } from "@/components/patterns/incident-card";
import { MetricList } from "@/components/patterns/metric-list";
import { RecordMark } from "@/components/patterns/record-mark";
import { ReviewComment } from "@/components/patterns/review-comment";
import { ShiftWeek } from "@/components/patterns/shift-week";
import { TestResults } from "@/components/patterns/test-results";
import { TicketCard } from "@/components/patterns/ticket-card";
import { en } from "@/content/strings/en";
import type { TicketView } from "@/lib/api/contracts";
import { readShowcase } from "@/lib/api/showcase";

import { Group, Section, ThemePair } from "./frame";

const CARDS: { title: string; matches: (ticket: TicketView) => boolean }[] = [
  { title: "learner", matches: ({ displayKey }) => displayKey === "SIM-14" },
  { title: "peer", matches: ({ displayKey }) => displayKey === "SIM-15" },
  { title: "blocked", matches: ({ blocked }) => Boolean(blocked) },
  {
    title: "overdue",
    matches: ({ type, overdue }) => type === "story" && overdue,
  },
  {
    title: "incident, overdue",
    matches: ({ type, overdue }) => type === "incident" && overdue,
  },
];

/** The patterns that show a record, with the records of the read-only engine. */
export async function RecordSections() {
  const { learner, story, board, incidents, completed } = await readShowcase();
  const name = learner.fullName;
  return (
    <>
      <Section id="ticket-card" title="Ticket card">
        <ThemePair>
          {() => (
            <>
              {CARDS.map(({ title, matches }) => (
                <Group key={title} title={title}>
                  <div className="max-w-72">
                    <TicketCard ticket={board.find(matches)!} learner={name} />
                  </div>
                </Group>
              ))}
              <Group title="column">
                <div className="max-w-80">
                  <BoardColumn
                    column="to_do"
                    tickets={[story.ticket, story.peer]}
                    learner={name}
                  />
                </div>
              </Group>
            </>
          )}
        </ThemePair>
      </Section>
      <Section id="records" title="Code, tests and review">
        <ThemePair>
          {() => (
            <>
              <CodeBlock
                path={story.file.path}
                code={story.file.content}
                language="python"
              />
              <Group title="visible run">
                <TestResults run={story.run} />
              </Group>
              <Group title="hidden suite: names and categories only">
                <TestResults run={story.qaRun} />
              </Group>
              {story.pullRequest.revisions
                .flatMap(({ comments }) => comments)
                .map((comment) => (
                  <ReviewComment
                    key={comment.id}
                    comment={comment}
                    learner={name}
                  />
                ))}
            </>
          )}
        </ThemePair>
      </Section>
      <Section id="evidence" title="Incident, shift and metrics">
        <ThemePair>
          {() => (
            <>
              <IncidentCard {...incidents[0]!} />
              <ShiftWeek shift={learner.shiftWindow!} />
              <MetricList metrics={[...completed.metrics, { metric: "mt7" }]} />
              <Group title={en["marker.recordedAt"]}>
                <RecordMark at={completed.completedAt!} />
              </Group>
            </>
          )}
        </ThemePair>
      </Section>
    </>
  );
}
