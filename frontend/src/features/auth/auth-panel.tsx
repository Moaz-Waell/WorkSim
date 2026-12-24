import { en } from "@/content/strings/en";
import { CornerTicks } from "@/design/drafting/corner-ticks";
import { GridPaper } from "@/design/drafting/grid-paper";
import { SquadTable } from "@/design/illustrations/squad-table";

const POINTS = [
  "auth.panel.tickets",
  "auth.panel.squad",
  "auth.panel.record",
] as const;

/** The quiet sheet next to every form (§3.4): the squad, and what the learner will do. */
export function AuthPanel() {
  return (
    <aside
      aria-label={en["auth.panelLabel"]}
      className="border-l border-line-strong bg-surface p-6 max-lg:hidden"
    >
      <div className="relative flex size-full items-center justify-center border border-line-strong p-8">
        <GridPaper />
        <CornerTicks />
        <div className="relative grid max-w-120 gap-6">
          <SquadTable className="mx-auto max-w-96" />
          <ul className="grid divide-y divide-line border-y border-line-strong bg-surface">
            {POINTS.map((key) => (
              <li key={key} className="type-body-lg py-3">
                {en[key]}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}
