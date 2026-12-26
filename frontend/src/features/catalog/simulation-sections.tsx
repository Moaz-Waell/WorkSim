import type { ReactNode } from "react";

import { AiBadge } from "@/components/patterns/ai-badge";
import { TitleBlock } from "@/components/patterns/title-block";
import { Avatar } from "@/components/ui/avatar";
import { SQUAD } from "@/content/landing";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import { CornerTicks } from "@/design/drafting/corner-ticks";
import { GridPaper } from "@/design/drafting/grid-paper";
import {
  ProductDrawing,
  type ProductKind,
} from "@/design/illustrations/product-drawing";
import type { CatalogEntry } from "@/lib/api/contracts";

/** The domain is free text of an administrator: one that is not here gets a neutral part. */
const KINDS = new Map<string, ProductKind>([
  ["Logistics", "parcel"],
  ["Food & Retail", "meal"],
  ["Healthcare", "calendar"],
  ["Fintech", "receipt"],
  ["Education", "books"],
  ["Entertainment", "ticket"],
]);

export function SimulationHeader({ entry }: { entry: CatalogEntry }) {
  return (
    <header className="grid border border-line-strong bg-surface lg:grid-cols-[7fr_5fr]">
      <div className="grid content-between gap-6 p-6">
        <div className="grid gap-3">
          <h1 className="type-display-lg text-balance">{entry.title}</h1>
          <p className="type-body-lg max-w-[60ch]">{entry.description}</p>
        </div>
        <TitleBlock
          title={null}
          fields={[
            { label: en["catalog.domain"], value: entry.businessDomain },
            {
              label: en["catalog.difficulty"],
              value: en[`difficulty.${entry.difficulty}`],
            },
            {
              label: en["simulation.length"],
              value: format(en["catalog.sprints"], {
                count: entry.estimatedSprints,
              }),
            },
          ]}
        />
      </div>
      <div className="relative grid place-items-center border-line-strong p-4 max-lg:border-t lg:border-l">
        <GridPaper />
        <CornerTicks />
        <ProductDrawing
          kind={KINDS.get(entry.businessDomain)}
          className="relative"
        />
      </div>
    </header>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid content-start gap-4">
      <h2 className="type-heading-lg">{title}</h2>
      {children}
    </section>
  );
}

export function WhatYouBuild({ entry }: { entry: CatalogEntry }) {
  return (
    <Section title={en["simulation.build"]}>
      <dl className="grid gap-x-12 gap-y-4 lg:grid-cols-2">
        {entry.tracks.map(({ track, summary }) => (
          <div key={track} className="grid content-start gap-1">
            <dt className="type-body-strong text-ink-muted">
              {en[`track.${track}`]}
            </dt>
            <dd className="type-body-lg max-w-[60ch]">{summary}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

export function Competencies({ names }: { names: string[] }) {
  return (
    <Section title={en["simulation.competencies"]}>
      <p className="text-ink-muted">{en["simulation.competenciesNote"]}</p>
      <ul className="divide-y divide-line border-y border-line-strong">
        {names.map((name) => (
          <li key={name} className="py-2">
            {name}
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** FR-30, FR-28, FR-79 and FR-81, in this order. */
const FACTS = ["sprints", "deadlines", "checks"] as const;

export function Progress() {
  return (
    <Section title={en["simulation.progress"]}>
      <dl className="grid gap-4">
        {FACTS.map((fact) => (
          <div key={fact} className="grid gap-1">
            <dt className="type-heading-sm">
              {en[`simulation.progress.${fact}`]}
            </dt>
            <dd className="max-w-[65ch]">
              {en[`simulation.progress.${fact}Text`]}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

export function Squad() {
  return (
    <Section title={en["simulation.squad"]}>
      <p>{en["simulation.squadNote"]}</p>
      <ul className="grid gap-x-8 border-y border-line-strong py-2 md:grid-cols-2 xl:grid-cols-4">
        {SQUAD.map(({ role, availability }) => (
          <li key={role} className="flex items-center gap-3 py-2">
            <Avatar agent={role} size="lg" decorative />
            <div>
              <p className="flex items-center gap-2">
                <span className="type-body-strong">{en[`role.${role}`]}</span>
                <AiBadge />
              </p>
              <p className="text-ink-muted">
                {en[`availability.${availability}`]}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
