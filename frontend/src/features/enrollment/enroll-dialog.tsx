"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import type { CatalogEntry, TrackView } from "@/lib/api/contracts";
import { useEnroll } from "@/lib/api/query/use-enroll";

import { EnrollError } from "./enroll-error";
import { EnrollProgress } from "./enroll-progress";
import { onboardingPath } from "./paths";

interface EnrollDialogProps {
  entry: Pick<CatalogEntry, "id" | "versionNo">;
  offer: TrackView;
  open: boolean;
  onClose: () => void;
  /** After the dialog has left the page and the focus has gone back. */
  onGone: () => void;
}

function Gone({ onGone }: { onGone: () => void }) {
  const latest = useRef(onGone);
  useEffect(() => {
    latest.current = onGone;
  });
  // Radix gives the focus back in a timer of its own, which starts at the same moment.
  useEffect(() => () => void setTimeout(() => latest.current(), 20), []);
  return null;
}

/** M-01: what the learner agrees to, before an enrollment is created (UI-18). */
export default function EnrollDialog({
  entry,
  offer,
  open,
  onClose,
  onGone,
}: EnrollDialogProps) {
  const router = useRouter();
  const enroll = useEnroll();
  const [phase, setPhase] = useState<"asking" | "running" | "leaving">(
    "asking",
  );
  // A second click can come before React has drawn the button as busy.
  const sent = useRef(false);
  const track = en[`track.${offer.track}`];
  const facts = [
    [en["field.track"], track],
    [en["simulation.languages"], offer.languages.join(", ")],
    [en["simulation.testTools"], offer.testTools.join(", ")],
  ];

  const confirm = () => {
    if (sent.current) return;
    sent.current = true;
    setPhase("running");
    enroll.mutate(
      { simulationId: entry.id, track: offer.track },
      {
        // Busy until the next page is there. The dialog is not in the address, so Back
        // comes to the page without it.
        onSuccess: ({ id }) => {
          setPhase("leaving");
          router.push(onboardingPath(id));
        },
        onError: () => {
          sent.current = false;
          setPhase("asking");
        },
      },
    );
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (next) return;
        enroll.reset();
        onClose();
      }}
      title={format(en["enroll.title"], { track })}
      consequence={en["enroll.rule.track"]}
      confirmLabel={format(en["enroll.action"], { track })}
      busy={phase !== "asking"}
      onConfirm={confirm}
    >
      <Gone onGone={onGone} />
      <dl className="divide-y divide-line border-y border-line-strong">
        {facts.map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 py-2"
          >
            <dt className="text-ink-muted">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p>{format(en["enroll.version"], { number: entry.versionNo })}</p>
      <ul
        aria-label={en["enroll.rules"]}
        className="grid list-disc gap-1 pl-5 marker:text-ink-subtle"
      >
        <li>{en["enroll.rule.perSimulation"]}</li>
        <li>{en["enroll.rule.total"]}</li>
      </ul>
      {/* There from the start, or its text would not be announced. */}
      <p role="status" className="sr-only">
        {phase === "running" ? en["enroll.running"] : ""}
      </p>
      {phase === "running" && <EnrollProgress />}
      {phase === "asking" && enroll.error && (
        <EnrollError error={enroll.error} />
      )}
    </ConfirmDialog>
  );
}
