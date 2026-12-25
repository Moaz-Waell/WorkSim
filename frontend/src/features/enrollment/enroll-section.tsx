"use client";

import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import type { CatalogEntry, TrackView } from "@/lib/api/contracts";
import { useMe } from "@/lib/api/query/use-me";
import { onDemand } from "@/lib/on-demand";

import { enrollmentPath } from "./paths";

const EnrollDialog = onDemand(() => import("./enroll-dialog"));
const preload = () => void EnrollDialog.preload().catch(() => {});

/** FR-14. Only a preview: the server decides when the learner enrolls (FE-R6). */
const MAX_OPEN = 2;

interface EnrollSectionProps {
  entry: CatalogEntry;
  /** Without a filter: it tells how many enrollments are open. */
  catalog: CatalogEntry[];
}

/** The tracks of a simulation, each with its way in, or the reason why there is none (R7). */
export function EnrollSection({ entry, catalog }: EnrollSectionProps) {
  const { data: me } = useMe();
  const heading = useRef<HTMLHeadingElement>(null);
  const [chosen, setChosen] = useState<TrackView>();
  const [open, setOpen] = useState(false);

  const current = entry.enrollment;
  const reason =
    me?.emailVerified === false
      ? en["enroll.verifyFirst"]
      : catalog.filter(({ enrollment }) => enrollment).length >= MAX_OPEN
        ? en["enroll.limitReached"]
        : undefined;

  /** The button that opened the dialog can be gone. Then the focus goes to the heading. */
  const keepFocus = () => {
    if (document.activeElement === document.body) heading.current?.focus();
  };
  // After a refusal the catalog is asked again. Its answer takes the buttons away, and it can
  // come before the dialog has closed (`onGone`) or after (here).
  const enrolled = current !== undefined;
  const asked = chosen !== undefined && !open;
  useEffect(() => {
    if (enrolled && asked) keepFocus();
  }, [enrolled, asked]);

  const ask = (offer: TrackView) => (event: MouseEvent<HTMLButtonElement>) => {
    // Safari does not focus a clicked button, and the focus has to come back to it.
    event.currentTarget.focus();
    setChosen(offer);
    setOpen(true);
  };

  return (
    <section aria-labelledby="tracks" className="grid gap-4">
      <h2
        id="tracks"
        ref={heading}
        tabIndex={-1}
        className="type-heading-lg w-fit outline-none"
      >
        {en["simulation.tracks"]}
      </h2>
      {current && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm bg-primary-soft px-4 py-3 text-primary-soft-fg">
          <p className="type-body-strong">
            {format(en["enroll.already"], {
              track: en[`track.${current.track}`],
            })}
          </p>
          <Link
            href={enrollmentPath(current)}
            // Safari leaves plain links out of the Tab order.
            tabIndex={0}
            className={buttonStyles()}
          >
            {en["enroll.open"]}
          </Link>
        </div>
      )}
      <div className="grid divide-line-strong border border-line-strong bg-surface max-lg:divide-y lg:grid-cols-2 lg:divide-x">
        {entry.tracks.map((offer) => (
          <TrackSheet key={offer.track} offer={offer}>
            {!current && (
              <EnrollButton
                offer={offer}
                reason={reason}
                onClick={ask(offer)}
              />
            )}
          </TrackSheet>
        ))}
      </div>
      {chosen && (
        <EnrollDialog
          entry={entry}
          offer={chosen}
          open={open}
          onClose={() => setOpen(false)}
          onGone={keepFocus}
        />
      )}
    </section>
  );
}

function TrackSheet({
  offer: { track, languages, testTools },
  children,
}: {
  offer: TrackView;
  children: ReactNode;
}) {
  return (
    <div className="grid content-between gap-5 p-5">
      <div className="grid gap-3">
        <h3 className="type-heading-md">
          {format(en["simulation.track"], { track: en[`track.${track}`] })}
        </h3>
        <dl className="grid gap-2">
          {[
            [en["simulation.languages"], languages],
            [en["simulation.testTools"], testTools],
          ].map(([label, names]) => (
            <div
              key={label as string}
              className="grid grid-cols-[96px_minmax(0,1fr)] gap-3"
            >
              <dt className="text-ink-muted">{label}</dt>
              <dd>{(names as string[]).join(", ")}</dd>
            </div>
          ))}
        </dl>
      </div>
      {children}
    </div>
  );
}

function EnrollButton({
  offer,
  reason,
  onClick,
}: {
  offer: TrackView;
  reason: string | undefined;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Button
        size="lg"
        disabledReason={reason}
        aria-describedby={reason && id}
        onClick={onClick}
        onPointerEnter={preload}
        onFocus={preload}
      >
        {format(en["enroll.action"], { track: en[`track.${offer.track}`] })}
      </Button>
      {reason && (
        <p id={id} className="text-ink-muted">
          {reason}
        </p>
      )}
    </div>
  );
}
