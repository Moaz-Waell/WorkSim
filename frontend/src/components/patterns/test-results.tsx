import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { MinusIcon } from "@phosphor-icons/react/dist/ssr/Minus";
import { XIcon } from "@phosphor-icons/react/dist/ssr/X";
import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import type { RunView, TestOutcome } from "@/lib/api/contracts";

import { StatusChip } from "./status-chip";

const OUTCOMES: Record<TestOutcome, { icon: Icon; ink: string }> = {
  passed: { icon: CheckIcon, ink: "text-success" },
  failed: { icon: XIcon, ink: "text-danger" },
  error: { icon: XIcon, ink: "text-danger" },
  skipped: { icon: MinusIcon, ink: "text-ink-muted" },
};

interface TestResultsProps {
  run: RunView;
  /** Next to the summary, such as the button that starts the next run. */
  action?: ReactNode;
}

/** A finished run: its status, the counts, then each test as icon + word + name (UI-35). */
export function TestResults({ run, action }: TestResultsProps) {
  const count = (...outcomes: TestOutcome[]) =>
    run.results.filter(({ outcome }) => outcomes.includes(outcome)).length;
  return (
    <div className="min-w-0 border border-line-strong bg-surface">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line-strong px-3 py-2">
        <StatusChip status={`run.${run.status}`} />
        <p className="type-mono text-ink-muted">
          {format(en["run.summary"], {
            passed: count("passed"),
            failed: count("failed", "error"),
            seconds: ((run.durationMs ?? 0) / 1000).toFixed(1),
          })}
        </p>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      <ul className="divide-y divide-line">
        {run.results.map(({ name, outcome, category }) => {
          const { icon: OutcomeIcon, ink } = OUTCOMES[outcome];
          return (
            <li
              key={name}
              className="flex flex-wrap items-center gap-x-3 px-3 py-1.5"
            >
              <span className={`flex w-18 shrink-0 items-center gap-1 ${ink}`}>
                <OutcomeIcon size={14} weight="bold" aria-hidden />
                {en[`outcome.${outcome}`]}
              </span>
              <span className="type-mono min-w-0 break-words">{name}</span>
              {category && (
                <span className="text-ink-muted md:ml-auto">{category}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
