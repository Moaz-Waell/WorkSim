import type { ReactNode } from "react";

import { BoardColumn } from "@/components/patterns/board-column";
import { CodeBlock } from "@/components/patterns/code-block";
import { ReviewComment } from "@/components/patterns/review-comment";
import { TestResults } from "@/components/patterns/test-results";
import { TitleBlock } from "@/components/patterns/title-block";
import { Button } from "@/components/ui/button";
import { ANCHORS, REVIEW_ROUNDS, STORY_STEPS } from "@/content/landing";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import { RevisionTag } from "@/design/drafting/revision-tag";
import { Stamp } from "@/design/drafting/stamp";
import { COLUMN_GLYPHS } from "@/design/glyphs/columns";
import type { Showcase } from "@/lib/api/showcase";

import { Section, textLink } from "./section";

type Step = (typeof STORY_STEPS)[number];

/** The same patterns that the workspace uses, filled with the records of one ticket. */
function fragments({ story, learner }: Showcase): Record<Step, ReactNode> {
  const { ticket, backlog, peer, file, run, pullRequest, qaRun } = story;
  const name = learner.fullName;
  const reviewed = pullRequest.revisions.find(
    ({ comments }) => comments.length > 0,
  )!;
  const last = pullRequest.revisions.at(-1)!;
  const record = { label: en["field.ticket"], value: pullRequest.ticketKey };
  const title = <p className="type-heading-sm">{pullRequest.title}</p>;
  return {
    backlog: <BoardColumn column="backlog" tickets={backlog} learner={name} />,
    to_do: (
      <BoardColumn column="to_do" tickets={[ticket, peer]} learner={name} />
    ),
    in_progress: (
      <>
        <CodeBlock path={file.path} code={file.content} language="python" />
        <TestResults
          run={run}
          action={
            // A picture of the button: it does nothing here, so no one can reach it.
            <span inert>
              <Button size="sm" variant="secondary">
                {en["action.runTests"]}
              </Button>
            </span>
          }
        />
      </>
    ),
    code_review: (
      <>
        <TitleBlock
          title={title}
          fields={[
            record,
            {
              label: en["field.revision"],
              value: <RevisionTag rev={reviewed.revisionNo} />,
            },
            {
              label: en["field.review"],
              value: format(en["review.round"], {
                round: reviewed.round!.roundNo,
                rounds: REVIEW_ROUNDS,
              }),
            },
          ]}
        />
        {reviewed.comments.map((comment) => (
          <ReviewComment key={comment.id} comment={comment} learner={name} />
        ))}
      </>
    ),
    in_qa: <TestResults run={qaRun} />,
    done: (
      <>
        <TitleBlock
          title={title}
          fields={[
            record,
            {
              label: en["field.revision"],
              value: <RevisionTag rev={last.revisionNo} />,
            },
            {
              label: en["field.main"],
              value: format(en["main.revision"], {
                revision: story.mainRevision,
              }),
            },
          ]}
        />
        <div className="pt-3 pl-2">
          <Stamp kind="merged" />
        </div>
      </>
    ),
  };
}

/**
 * Section 3 of S-01 in its stacked form: what reduced motion keeps when P1.2 adds the
 * scroll story (MO-01). A route runs through the six columns, one station for each step.
 */
export function Story({ showcase }: { showcase: Showcase }) {
  const shown = fragments(showcase);
  return (
    <Section
      id={ANCHORS.story}
      title={en["landing.story.title"]}
      intro={format(en["landing.story.intro"], {
        ticket: showcase.story.ticket.displayKey,
      })}
      className="pt-20 pb-24 max-md:pt-14 max-md:pb-16"
    >
      <a
        href={`#${ANCHORS.squad}`}
        tabIndex={0}
        className={textLink(
          "sr-only focus:not-sr-only focus:absolute focus:mt-3 focus:bg-canvas focus:py-1 focus:underline",
        )}
      >
        {en["landing.story.skip"]}
      </a>
      <ol className="mt-12 max-md:mt-8">
        {STORY_STEPS.map((step) => {
          const Glyph = COLUMN_GLYPHS[step];
          return (
            <li
              key={step}
              data-step={step}
              className="group relative grid grid-cols-[40px_minmax(0,1fr)] gap-x-5 max-md:gap-x-3 lg:grid-cols-[40px_minmax(0,4fr)_minmax(0,7fr)] lg:gap-x-8"
            >
              <span
                aria-hidden
                className="absolute top-10 bottom-0 left-5 w-px bg-line-input group-last:hidden"
              />
              <span
                aria-hidden
                className="grid size-10 place-items-center rounded-md border border-line-input bg-surface"
              >
                <Glyph size={22} />
              </span>
              <div className="min-w-0 pb-5">
                <h3 className="type-heading-lg pt-1.5">
                  {en[`column.${step}`]}
                </h3>
                <p className="mt-2 max-w-100">{en[`landing.story.${step}`]}</p>
              </div>
              <div className="grid min-w-0 content-start gap-3 pb-16 group-last:pb-0 max-lg:col-start-2 max-md:pb-12">
                {shown[step]}
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
