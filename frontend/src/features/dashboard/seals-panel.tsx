"use client";

import { Skeleton } from "@/components/patterns/skeleton";
import { SprintSeal } from "@/components/patterns/sprint-seal/sprint-seal";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import type {
  EnrollmentCard,
  EnrollmentId,
  Instant,
  SprintSummary,
  TimeZone,
} from "@/lib/api/contracts";
import { useSprintLists } from "@/lib/api/query/use-sprints";

import { formatDate } from "./format";
import { LoadError, Panel } from "./panel";
import type { Advances } from "./use-sprint-advance";

export interface Seal {
  enrollmentId: EnrollmentId;
  simulation: string;
  sprintNo: number;
  closedAt?: Instant;
}

/** One for each closed sprint, newest first. */
export function sealsOf(
  cards: EnrollmentCard[],
  lists: (SprintSummary[] | undefined)[],
): Seal[] {
  const time = ({ closedAt }: Seal) => (closedAt ? Date.parse(closedAt) : 0);
  return cards
    .flatMap(({ id, simulationTitle }, index) =>
      (lists[index] ?? [])
        .filter(({ status }) => status === "closed")
        .map(({ sprintNo, closedAt }) => ({
          enrollmentId: id,
          simulation: simulationTitle,
          sprintNo,
          closedAt,
        })),
    )
    .toSorted((a, b) => time(b) - time(a) || b.sprintNo - a.sprintNo);
}

interface SealsProps {
  cards: EnrollmentCard[];
  advances: Advances;
  zone: TimeZone;
}

function Seals({ cards, advances, zone }: SealsProps) {
  const lists = useSprintLists(cards.map(({ id }) => id));
  // Also while it tries again: the error of a query is empty then.
  const failed = lists.filter(
    ({ data, error, isFetching, errorUpdateCount }) =>
      !data && (error || (isFetching && errorUpdateCount > 0)),
  );
  const loading = lists.some(
    (list) => list.data === undefined && !failed.includes(list),
  );
  const seals = sealsOf(
    cards,
    lists.map(({ data }) => data),
  );
  const [firstError] = failed.flatMap(({ error }) => error ?? []);
  return (
    <>
      {seals.length > 0 && (
        <ul className="divide-y divide-line">
          {seals.map(({ enrollmentId, simulation, sprintNo, closedAt }) => {
            const before = advances[enrollmentId];
            return (
              <li
                key={`${enrollmentId}:${sprintNo}`}
                className="flex items-center gap-4 px-4 py-3"
              >
                <SprintSeal
                  sprintNo={sprintNo}
                  arriving={before !== undefined && sprintNo >= before}
                />
                <div className="min-w-0">
                  <h3 className="type-heading-sm">
                    {format(en["seals.sprint"], { sprint: sprintNo })}
                  </h3>
                  <p className="break-words">{simulation}</p>
                  {closedAt && (
                    <time
                      dateTime={closedAt}
                      className="type-mono-sm text-ink-muted"
                    >
                      {formatDate(closedAt, zone)}
                    </time>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {failed.length > 0 && (
        <LoadError
          cause={en["loadError.seals"]}
          error={firstError}
          retrying={failed.some(({ isFetching }) => isFetching)}
          onRetry={() => failed.forEach(({ refetch }) => void refetch())}
        />
      )}
      {loading && (
        <div className="min-h-26 p-4">
          <Skeleton variant="text" />
        </div>
      )}
      {!loading && failed.length === 0 && seals.length === 0 && <NoSeals />}
    </>
  );
}

const NoSeals = () => (
  <p className="px-4 py-4 text-ink-muted">{en["seals.empty"]}</p>
);

interface SealsPanelProps extends Omit<SealsProps, "cards"> {
  /** `undefined` while the list of enrollments loads, or when it failed. */
  cards: EnrollmentCard[] | undefined;
  failed: boolean;
}

export function SealsPanel({ cards, failed, ...props }: SealsPanelProps) {
  return (
    <Panel title={en["seals.title"]}>
      {cards ? (
        // In onboarding there is no sprint yet, so nothing is asked.
        <Seals
          {...props}
          cards={cards.filter(({ status }) => status !== "onboarding")}
        />
      ) : failed ? (
        // The list beside it has the way to try again.
        <p className="px-4 py-4 text-ink-muted">{en["loadError.seals"]}</p>
      ) : (
        <div className="min-h-26 p-4">
          <Skeleton variant="text" />
        </div>
      )}
    </Panel>
  );
}
