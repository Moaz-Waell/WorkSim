import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import type { CatalogEntry } from "@/lib/api/contracts";

const SHOWN_COMPETENCIES = 3;

/** One simulation (UI-17). The link is the title, and its area is the whole card. */
export function CatalogCard({ entry }: { entry: CatalogEntry }) {
  const { baselineCompetencies: competencies, enrollment } = entry;
  const more = competencies.length - SHOWN_COMPETENCIES;
  const facts = [
    ...entry.tracks.map(({ track, languages }) => [
      en[`track.${track}`],
      languages.join(", "),
    ]),
    [
      en["simulation.length"],
      format(en["catalog.sprints"], { count: entry.estimatedSprints }),
    ],
  ];
  return (
    <article className="relative flex h-full flex-col rounded-md border border-line-strong bg-surface hover:border-primary has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus">
      <div className="grid gap-1 px-4 pt-4">
        <h2 className="type-heading-sm">
          <Link
            href={`/catalog/${entry.id}`}
            // Safari leaves plain links out of the Tab order.
            tabIndex={0}
            className="outline-none after:absolute after:inset-0"
          >
            {entry.title}
          </Link>
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-ink-muted">{entry.businessDomain}</p>
          <Badge>{en[`difficulty.${entry.difficulty}`]}</Badge>
        </div>
      </div>
      <dl className="mx-4 mt-3 grid gap-1 border-t border-line pt-3">
        {facts.map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-[72px_minmax(0,1fr)] gap-2"
          >
            <dt className="text-ink-muted">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <ul
        aria-label={en["simulation.competencies"]}
        className="flex flex-wrap gap-x-1 px-4 pt-3 pb-4"
      >
        {competencies.slice(0, SHOWN_COMPETENCIES).map((name) => (
          <li key={name} className="not-last:after:content-[',']">
            {name}
          </li>
        ))}
        {more > 0 && (
          <li className="text-ink-muted">
            <span aria-hidden>
              {format(en["catalog.more"], { count: more })}
            </span>
            <span className="sr-only">
              {format(en["catalog.moreLabel"], { count: more })}
            </span>
          </li>
        )}
      </ul>
      {enrollment && (
        <p className="mt-auto flex border-t border-line px-4 py-2">
          <Badge tone="primary" icon={<CheckCircleIcon weight="bold" />}>
            {format(en["catalog.enrolled"], {
              place: enrollment.currentSprintNo
                ? format(en["catalog.inSprint"], {
                    number: enrollment.currentSprintNo,
                  })
                : en["catalog.inOnboarding"],
            })}
          </Badge>
        </p>
      )}
    </article>
  );
}
