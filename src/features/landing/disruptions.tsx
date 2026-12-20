import { IncidentCard } from "@/components/patterns/incident-card";
import { en } from "@/content/strings/en";
import type { Showcase } from "@/lib/api/showcase";

import { Section } from "./section";

/** Section 6 of S-01: the three event types with the priority Must (FR-71). */
export function Disruptions({ incidents }: Pick<Showcase, "incidents">) {
  return (
    <Section
      id="disruptions"
      title={en["landing.events.title"]}
      intro={en["landing.events.intro"]}
      className="border-t border-line-strong bg-surface-sunken pt-16 pb-20 max-md:pt-12 max-md:pb-14"
    >
      <ul className="mt-8 divide-y divide-line-strong border-y border-line-strong">
        {incidents.map(({ eventType, ticket }) => (
          <li
            key={eventType}
            className="grid items-center gap-x-12 gap-y-4 py-6 lg:grid-cols-[7fr_5fr]"
          >
            <IncidentCard eventType={eventType} ticket={ticket} />
            <div>
              <h3 className="type-heading-sm">{en["landing.events.yours"]}</h3>
              <p className="mt-1">{en[`landing.event.${eventType}`]}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
