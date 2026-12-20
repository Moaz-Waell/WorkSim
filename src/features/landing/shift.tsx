import { Banner } from "@/components/patterns/banner";
import { ShiftWeek } from "@/components/patterns/shift-week";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import { DeskAtNight } from "@/design/illustrations/desk-at-night";
import type { ShiftWindow } from "@/lib/api/contracts";

import { Section } from "./section";

/** Section 5 of S-01: business time, the queue after hours, and the pause. */
export function Shift({ shift }: { shift: ShiftWindow }) {
  return (
    <Section
      id="shift"
      title={en["landing.shift.title"]}
      intro={en["landing.shift.intro"]}
      className="py-24 max-md:py-16"
    >
      <div className="mt-10 grid items-start gap-x-12 gap-y-10 lg:grid-cols-[7fr_5fr]">
        <div className="min-w-0">
          <ShiftWeek shift={shift} />
          <div className="mt-3 border-x border-t border-line-strong">
            <Banner
              tone="dusk"
              message={format(en["banner.offShift"], {
                time: `${shift.shiftStart.slice(0, 5)}, ${shift.timezone}`,
              })}
            />
          </div>
        </div>
        <div className="grid gap-8">
          <div>
            <h3 className="type-heading-md">{en["landing.shift.off"]}</h3>
            <p className="mt-1">{en["landing.shift.offText"]}</p>
          </div>
          <div>
            <h3 className="type-heading-md">{en["landing.shift.pause"]}</h3>
            <p className="mt-1">{en["landing.shift.pauseText"]}</p>
          </div>
          <DeskAtNight />
        </div>
      </div>
    </Section>
  );
}
