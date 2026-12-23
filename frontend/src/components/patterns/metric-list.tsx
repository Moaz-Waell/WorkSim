import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import type { MetricValue } from "@/lib/api/contracts";

/** 87.5 or 88: one decimal where there is one. */
const shown = (value: number) => String(Math.round(value * 10) / 10);

/** The competency metrics as a ruled table of code, name and value out of 100. */
export function MetricList({ metrics }: { metrics: MetricValue[] }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] overflow-hidden border border-line-strong">
      {metrics.map(({ metric, value }) => (
        <div
          key={metric}
          className="-mt-px -ml-px grid grid-cols-[1fr_auto] items-end gap-x-4 border-t border-l border-line-strong bg-surface px-4 py-3"
        >
          <dt className="grid">
            <span className="type-mono-sm text-ink-muted">
              {en[`metric.${metric}.code`]}
            </span>
            {en[`metric.${metric}.name`]}
          </dt>
          <dd>
            {value === undefined ? (
              <span className="text-ink-muted">{en["metric.none"]}</span>
            ) : (
              <>
                <span className="type-heading-xl tabular-nums" aria-hidden>
                  {shown(value)}
                </span>
                <span className="sr-only">
                  {format(en["metric.outOf"], { value: shown(value) })}
                </span>
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
