"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { Skeleton } from "@/components/patterns/skeleton";
import { TitleBlock } from "@/components/patterns/title-block";
import { buttonStyles } from "@/components/ui/button-styles";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import { DimensionLine } from "@/design/drafting/dimension-line";
import type { EnrollmentCard, SprintSummary } from "@/lib/api/contracts";
import { useShownError } from "@/lib/api/query/use-shown-error";
import { useSprints } from "@/lib/api/query/use-sprints";
import { cn } from "@/lib/utils";

import { useDrawings } from "./drawings-context";
import { EnrollmentMenu } from "./enrollment-menu";
import { LoadError } from "./panel";
import { ResumeButton } from "./resume-button";
import { SprintNumber } from "./sprint-number";

/** These labels are longer than a narrow phone is wide. */
const WRAPS = "h-auto min-h-8 max-w-full py-1 text-center whitespace-normal";

/** FR-16 */
const STAGES = 6;

export const enrollmentName = ({
  simulationTitle,
  track,
}: Pick<EnrollmentCard, "simulationTitle" | "track">) =>
  format(en["enrollment.name"], {
    simulation: simulationTitle,
    track: en[`track.${track}`],
  });

interface ProgressProps {
  done: number;
  of: number;
  /** What the end of the line stands for. */
  end: string;
  label: string;
}

/** An annotated distance, with the part that is behind the learner drawn in. */
function Progress({ done, of, end, label }: ProgressProps) {
  return (
    <div className="grid gap-2">
      <DimensionLine from="0" to={end} label={label} />
      <div aria-hidden className="h-1 bg-surface-sunken">
        <div
          className="h-full bg-primary"
          style={{ width: `${of > 0 ? (done / of) * 100 : 0}%` }}
        />
      </div>
    </div>
  );
}

function SprintProgress({ goal, donePoints, requiredPoints }: SprintSummary) {
  return (
    <>
      <div>
        <h4 className="type-label text-ink-muted">{en["enrollment.goal"]}</h4>
        <p className="type-body-lg mt-1">{goal}</p>
      </div>
      <Progress
        done={donePoints}
        of={requiredPoints}
        end={format(en["ticket.points"], { count: requiredPoints })}
        label={format(en["enrollment.points"], {
          done: donePoints,
          required: requiredPoints,
        })}
      />
    </>
  );
}

function SprintPart({
  sprints,
  sprintNo,
}: {
  sprints: ReturnType<typeof useSprints>;
  sprintNo: number | undefined;
}) {
  const error = useShownError(sprints);
  if (error) {
    return (
      <LoadError
        cause={en["loadError.sprint"]}
        error={error}
        retrying={sprints.isFetching}
        onRetry={() => void sprints.refetch()}
      />
    );
  }
  if (!sprints.data) {
    return (
      <div className="min-h-24">
        <Skeleton variant="text" />
      </div>
    );
  }
  const current = sprints.data.find((sprint) => sprint.sprintNo === sprintNo);
  return current && <SprintProgress {...current} />;
}

interface EnrollmentSheetProps {
  card: EnrollmentCard;
  /** The sprint before, when it has just advanced (MO-09). */
  advancedFrom?: number;
  onWithdraw: (card: EnrollmentCard) => void;
}

/** An open enrollment: where it stands, and the one next step. */
export function EnrollmentSheet({
  card,
  advancedFrom,
  onWithdraw,
}: EnrollmentSheetProps) {
  const { id, status, currentSprintNo, sprintCount, genesisConfirmed } = card;
  const { chips } = useDrawings();
  const heading = useId();
  const main = useRef<HTMLAnchorElement>(null);
  const [resumed, setResumed] = useState(false);
  const boarding = status === "onboarding";
  const sprints = useSprints(id, { enabled: !boarding });
  // In order, so the first one is the oldest.
  const ready = sprints.data?.find(
    ({ knowledgeCheck }) => knowledgeCheck.state === "available",
  );

  // "Resume now" has gone with the focus on it; the next step is in its place. The answer and
  // the new status can come in either order.
  useEffect(() => {
    if (resumed && document.activeElement === document.body) {
      main.current?.focus();
    }
  }, [resumed, status]);

  return (
    <article
      aria-labelledby={heading}
      className="relative grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 border border-line-strong bg-surface p-4 sm:p-5"
    >
      <TitleBlock
        title={
          <h3 id={heading} className="type-heading-lg pr-10">
            {card.simulationTitle}
          </h3>
        }
        fields={[
          { label: en["field.track"], value: en[`track.${card.track}`] },
          {
            label: en["field.status"],
            value: chips[status],
          },
          {
            label: en["enrollment.sprint"],
            // One item, because the box around it is a flex box and drops the space.
            value: (
              <span>
                {currentSprintNo ? (
                  <SprintNumber value={currentSprintNo} from={advancedFrom} />
                ) : (
                  0
                )}{" "}
                {format(en["enrollment.sprintOf"], { count: sprintCount })}
              </span>
            ),
          },
        ]}
      />
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4">
        <EnrollmentMenu
          name={enrollmentName(card)}
          onWithdraw={() => onWithdraw(card)}
        />
      </div>

      {boarding ? (
        <Progress
          done={genesisConfirmed}
          of={STAGES}
          end={String(STAGES)}
          label={format(en["enrollment.stages"], {
            done: genesisConfirmed,
            count: STAGES,
          })}
        />
      ) : (
        <SprintPart sprints={sprints} sprintNo={currentSprintNo} />
      )}
      {status === "paused" && (
        <p className="text-ink-muted">{en["enrollment.pausedNote"]}</p>
      )}

      <div className="flex flex-wrap gap-2">
        {status === "paused" ? (
          <ResumeButton
            id={id}
            aria-describedby={heading}
            onResumed={() => setResumed(true)}
          />
        ) : (
          <Link
            ref={main}
            // Not loaded ahead: the workspace is large, and onboarding comes in this pair.
            prefetch={false}
            href={boarding ? `/enrollments/${id}/onboarding` : `/w/${id}`}
            aria-describedby={heading}
            className={cn(buttonStyles(), WRAPS)}
          >
            {!boarding
              ? en["action.openWorkspace"]
              : genesisConfirmed === STAGES
                ? en["action.setShiftWindow"]
                : format(en["action.continueOnboarding"], {
                    stage: genesisConfirmed + 1,
                    count: STAGES,
                  })}
          </Link>
        )}
        {ready && (
          <Link
            // The page comes in P8.2.
            prefetch={false}
            href={`/w/${id}/knowledge-checks/${ready.knowledgeCheck.checkId}`}
            aria-describedby={heading}
            className={cn(buttonStyles({ variant: "secondary" }), WRAPS)}
          >
            {format(en["action.takeKnowledgeCheck"], {
              sprint: ready.sprintNo,
            })}
          </Link>
        )}
      </div>
    </article>
  );
}
