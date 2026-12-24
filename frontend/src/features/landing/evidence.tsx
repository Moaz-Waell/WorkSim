import { MetricList } from "@/components/patterns/metric-list";
import { RecordMark } from "@/components/patterns/record-mark";
import { TitleBlock } from "@/components/patterns/title-block";
import { Avatar } from "@/components/ui/avatar";
import { ANCHORS } from "@/content/landing";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import { CornerTicks } from "@/design/drafting/corner-ticks";
import { Stamp } from "@/design/drafting/stamp";
import type { Showcase } from "@/lib/api/showcase";

import { Section } from "./section";

/** Section 7 of S-01. The link to the formulas joins with `/methodology` (P9.2, FU-027). */
export function Evidence({
  portfolio,
  completed,
}: Pick<Showcase, "portfolio" | "completed">) {
  return (
    <Section
      id={ANCHORS.evidence}
      title={en["landing.evidence.title"]}
      intro={en["landing.evidence.intro"]}
      reveal
      className="border-t border-line-strong py-24 max-md:py-16"
    >
      <div className="relative mt-10 border border-line-strong bg-surface p-8 max-md:p-4">
        <CornerTicks className="max-md:hidden" />
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5">
          <div className="flex min-w-0 items-start gap-3">
            <Avatar name={portfolio.fullName} size="lg" decorative />
            <div className="min-w-0">
              <h3 className="type-heading-lg">{portfolio.fullName}</h3>
              <p className="text-ink-muted">{portfolio.bio}</p>
            </div>
          </div>
          <div className="pr-2">
            <Stamp kind="recorded" />
          </div>
        </div>
        <div className="mt-6">
          <TitleBlock
            title={
              <p className="type-heading-sm">{completed.simulationTitle}</p>
            }
            fields={[
              {
                label: en["field.track"],
                value: en[`track.${completed.track}`],
              },
              {
                label: en["field.status"],
                value: en["enrollment.completed"],
              },
              {
                label: en["field.events"],
                value: format(en["portfolio.eventsHandled"], {
                  count: completed.eventsHandled,
                }),
              },
            ]}
          />
        </div>
        <h3
          id={ANCHORS.metrics}
          tabIndex={-1}
          className="type-heading-md mt-8 scroll-mt-20"
        >
          {en["landing.evidence.metrics"]}
        </h3>
        <div className="mt-3">
          <MetricList metrics={completed.metrics} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
          <RecordMark at={completed.completedAt!} />
          <p className="text-ink-muted">
            {format(en["landing.evidence.sample"], {
              name: portfolio.fullName,
            })}
          </p>
        </div>
      </div>
    </Section>
  );
}
