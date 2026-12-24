import { en } from "@/content/strings/en";
import { CornerTicks } from "@/design/drafting/corner-ticks";
import { GridPaper } from "@/design/drafting/grid-paper";
import { SprintMachine } from "@/design/illustrations/sprint-machine";

import { SceneHost } from "./scene/scene-host";
import { drawingInSlot } from "./scene/scene-progress";
import { SceneSlot } from "./scene/scene-slot";
import { CONTENT } from "./section";
import { StartLink } from "./start-link";

/**
 * Section 2 of S-01: the promise on the left, the Sprint Machine on the right. The sheet
 * starts behind the header. The drawing is the poster of the 3D scene. The headline stays
 * still: it is painted before any script could split it (P1.2, R2). The link to a sample portfolio joins in P9.2 (FU-027).
 */
export function Hero({ ticketKey }: { ticketKey: string }) {
  return (
    <section
      aria-labelledby="hero"
      data-section="hero"
      className="relative -mt-13 border-b border-line-strong pt-13"
    >
      <GridPaper />
      <CornerTicks className="max-md:hidden" />
      <div
        className={`${CONTENT} relative grid items-center gap-x-6 gap-y-8 py-14 max-md:py-10 lg:grid-cols-12`}
      >
        <div className="grid justify-items-start gap-5 lg:col-span-7">
          <p className="type-label text-ink-muted">{en["landing.label"]}</p>
          <h1 id="hero" className="type-display-2xl">
            {en["landing.headline"]}
          </h1>
          <p className="type-body-lg max-w-130 text-ink-muted">
            {en["landing.sub"]}
          </p>
          <StartLink size="lg" />
        </div>
        <SceneSlot
          name="hero"
          className="relative flex justify-center lg:col-span-5 lg:-mr-4 lg:-ml-14"
        >
          <SprintMachine ticketKey={ticketKey} className={drawingInSlot} />
        </SceneSlot>
        <SceneHost />
      </div>
    </section>
  );
}
