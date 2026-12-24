import type { CSSProperties, ReactNode } from "react";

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
import {
  LIFT,
  project,
  SHEET,
  STATIONS,
  TABLE,
  wayLines,
  type Point,
} from "@/design/illustrations/sprint-machine";
import type { Showcase } from "@/lib/api/showcase";
import { cn } from "@/lib/utils";

import { StoryMotion } from "./motion/story-motion";
import { drawingInSlot } from "./scene/scene-progress";
import { SceneSlot } from "./scene/scene-slot";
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

/** Where the card of a step is on the sheet, in percent. */
function cardOnSheet(step: Step) {
  const { x, y, h } = STATIONS.find(({ column }) => column === step)!;
  const at = project([x, y, h + LIFT]);
  return {
    left: `${(at.x / SHEET.width) * 100}%`,
    top: `${(at.y / SHEET.height) * 100}%`,
  };
}

const drawn = (points: readonly Point[], close = false) =>
  `M${points
    .map(project)
    .map(({ x, y }) => `${x} ${y}`)
    .join("L")}${close ? "Z" : ""}`;

const plane = (x: number, y: number, w: number, d: number) =>
  drawn(
    [
      [x, y],
      [x + w, y],
      [x + w, y + d],
      [x, y + d],
    ],
    true,
  );

/**
 * The table of the Sprint Machine as a flat drawing. It fills the slot beside the pinned
 * story while the canvas is not there; the glyphs of the list stand on it as stations.
 */
function DrawnRoute() {
  return (
    <svg
      viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="round"
      className={cn("size-full text-ink-muted", drawingInSlot)}
    >
      <path
        d={plane(0, 0, TABLE.width, TABLE.depth)}
        fill="var(--surface)"
        className="text-line-strong"
        stroke="currentColor"
      />
      {STATIONS.slice(1).map(({ column }, from) => {
        const { way, marks } = wayLines(from);
        return (
          <g key={column}>
            <path d={drawn(way)} strokeDasharray="4 4" />
            <path
              d={drawn(way)}
              pathLength={1}
              strokeDasharray={1}
              data-way={from}
              className="text-ink"
              stroke="currentColor"
            />
            <path d={marks.map((mark) => drawn(mark)).join("")} />
          </g>
        );
      })}
      {STATIONS.map(({ column, x, y, h }) => (
        <g key={column}>
          <path d={plane(x - 1, y - 1, 2, 2)} fill="var(--surface-sunken)" />
          <path
            d={drawn([
              [x, y],
              [x, y, h + LIFT],
            ])}
            strokeDasharray="3 4"
          />
        </g>
      ))}
    </svg>
  );
}

/*
 * The pinned form (MO-01) is the same list with other classes, which count only inside
 * [data-pinned]. All steps lie on one another. The left column is as wide as in the list:
 * 40 + 32 px and 4 of 11 parts of the rest. The slot takes its upper part.
 */
const SLOT =
  "[--slot:calc((100cqw-104px)*4/11+72px)] [--slot-height:calc(var(--slot)*7/9)]";

const STEP = cn(
  "group/step group-data-pinned/story:[grid-area:1/1] group-data-pinned/story:grid-rows-[var(--slot-height)_auto]",
  "group-data-pinned/story:not-data-active:pointer-events-none",
);

/**
 * The text and the panel of a step change together. A step that is not shown is only
 * transparent, so that screen readers still have all six.
 */
const SHOWN = cn(
  "group-data-pinned/story:[transition:opacity_var(--dur-base)_var(--ease-standard)]",
  "group-data-pinned/story:group-not-data-active/step:opacity-0 group-data-pinned/story:group-not-data-active/step:[transition-duration:var(--dur-instant)]",
);

/** The upper part of the left column, over the slot. */
const OVER_SLOT =
  "group-data-pinned/story:absolute group-data-pinned/story:top-(--at-top) group-data-pinned/story:col-[1/3] group-data-pinned/story:row-[1/2]";

const STATION = cn(
  OVER_SLOT,
  "group-data-pinned/story:left-(--at-left) group-data-pinned/story:-translate-1/2",
  "group-data-pinned/story:group-data-active/step:border-primary group-data-pinned/story:group-data-active/step:bg-primary-soft group-data-pinned/story:group-data-active/step:text-primary-soft-fg",
  "group-has-[[data-scene]]/story:opacity-0",
);

/** The line from the card to the panel of its step: it starts at the box, or at the 3D card. */
function DimensionToPanel() {
  return (
    <span
      aria-hidden
      data-dimension
      className={cn(
        OVER_SLOT,
        SHOWN,
        "hidden h-3 -translate-y-1/2 items-center text-primary group-data-pinned/story:flex",
        "-right-8 left-[calc(var(--at-left)+20px)] group-has-[[data-scene]]/story:left-[calc(var(--at-left)+11%)]",
      )}
    >
      <span className="h-3 w-px bg-current" />
      <span className="h-px flex-1 bg-current" />
      <span className="size-0 border-y-3 border-l-6 border-y-transparent border-l-current" />
      <span className="h-3 w-px bg-current" />
    </span>
  );
}

/**
 * Section 3 of S-01. The server draws the stacked list, which reduced motion, small windows
 * and pages without JavaScript keep. `StoryMotion` pins it and lets one ticket scroll
 * through the six columns.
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
      reveal
      className="pt-20 pb-24 max-md:pt-14 max-md:pb-16"
    >
      <StoryMotion labelledBy={ANCHORS.story}>
        <a
          href={`#${ANCHORS.squad}`}
          tabIndex={0}
          className={textLink(
            "sr-only focus:not-sr-only focus:absolute focus:z-1 focus:mt-3 focus:bg-canvas focus:py-1 focus:underline",
          )}
        >
          {en["landing.story.skip"]}
        </a>
        <div className="group-data-pinned/story:@container group-data-pinned/story:relative group-data-pinned/story:w-full">
          <SceneSlot
            name="story"
            className={cn(
              SLOT,
              "absolute top-0 left-0 hidden h-(--slot-height) w-(--slot) group-data-pinned/story:block",
            )}
          >
            <DrawnRoute />
          </SceneSlot>
          <ol
            className={cn(
              SLOT,
              "mt-12 group-data-pinned/story:mt-0 group-data-pinned/story:grid max-md:mt-8",
            )}
          >
            {STORY_STEPS.map((step) => {
              const Glyph = COLUMN_GLYPHS[step];
              const { left, top } = cardOnSheet(step);
              return (
                <li
                  key={step}
                  data-step={step}
                  style={
                    { "--at-left": left, "--at-top": top } as CSSProperties
                  }
                  className={cn(
                    "group relative grid grid-cols-[40px_minmax(0,1fr)] gap-x-5 max-md:gap-x-3 lg:grid-cols-[40px_minmax(0,4fr)_minmax(0,7fr)] lg:gap-x-8",
                    STEP,
                  )}
                >
                  <span
                    aria-hidden
                    className="absolute top-10 bottom-0 left-5 w-px bg-line-input group-last:hidden group-data-pinned/story:hidden"
                  />
                  <span
                    aria-hidden
                    data-station-box
                    className={cn(
                      "grid size-10 place-items-center rounded-md border border-line-input bg-surface",
                      STATION,
                    )}
                  >
                    <Glyph size={22} />
                  </span>
                  <DimensionToPanel />
                  <div
                    data-copy
                    className={cn(
                      "min-w-0 pb-5 group-data-pinned/story:col-[1/3] group-data-pinned/story:row-[2] group-data-pinned/story:pb-0",
                      SHOWN,
                    )}
                  >
                    <h3 className="type-heading-lg pt-1.5">
                      {en[`column.${step}`]}
                    </h3>
                    <p className="mt-2 max-w-100">
                      {en[`landing.story.${step}`]}
                    </p>
                  </div>
                  <div
                    data-panel
                    className={cn(
                      "grid min-w-0 content-start gap-3 pb-16 group-last:pb-0 group-data-pinned/story:col-[3] group-data-pinned/story:row-[1/3] group-data-pinned/story:pb-0 max-lg:col-start-2 max-md:pb-12",
                      SHOWN,
                    )}
                  >
                    {shown[step]}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </StoryMotion>
    </Section>
  );
}
