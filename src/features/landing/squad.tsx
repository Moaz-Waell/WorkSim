import { AiBadge } from "@/components/patterns/ai-badge";
import { Avatar } from "@/components/ui/avatar";
import { ANCHORS, SQUAD } from "@/content/landing";
import { en } from "@/content/strings/en";
import { SquadTable } from "@/design/illustrations/squad-table";

import { Section } from "./section";

/** Section 4 of S-01: who works with the learner, and when they answer (FR-65). */
export function Squad() {
  return (
    <Section
      id={ANCHORS.squad}
      title={en["landing.squad.title"]}
      intro={en["landing.squad.note"]}
      className="border-y border-line-strong bg-surface py-20 max-md:py-14"
    >
      <div className="mt-10 grid gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr]">
        <SquadTable className="w-full max-w-120 self-center max-lg:mx-auto" />
        <ul className="divide-y divide-line border-y border-line-strong">
          {SQUAD.map(({ role, availability }) => (
            <li
              key={role}
              className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 py-3"
            >
              <Avatar agent={role} size="lg" decorative />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h3 className="type-heading-sm">{en[`role.${role}`]}</h3>
                  <AiBadge />
                  <span className="text-ink-muted md:ml-auto">
                    {en[`availability.${availability}`]}
                  </span>
                </div>
                <p className="mt-0.5">{en[`landing.squad.${role}`]}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
