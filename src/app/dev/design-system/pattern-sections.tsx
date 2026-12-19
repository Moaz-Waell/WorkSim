"use client";

import { useState, type ReactNode } from "react";

import {
  Banner,
  BannerStack,
  type ActiveBanners,
  type BannerId,
} from "@/components/patterns/banner";
import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { EmptyState } from "@/components/patterns/empty-state";
import { ErrorState } from "@/components/patterns/error-state";
import { Skeleton } from "@/components/patterns/skeleton";
import { StatusChip } from "@/components/patterns/status-chip";
import { TitleBlock } from "@/components/patterns/title-block";
import { toast } from "@/components/patterns/toast";
import { ToastCard } from "@/components/patterns/toast-view";
import { TypedConfirm } from "@/components/patterns/typed-confirm";
import { Button } from "@/components/ui/button";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import { EmptyTable } from "@/design/illustrations/empty-table";
import { JammedPlotter } from "@/design/illustrations/jammed-plotter";
import { useRecentMessages } from "@/lib/messages/recent-messages";

import { Group, Section, ThemePair } from "./frame";
import { SKELETONS, TOASTS } from "./specimens";

const nothing = () => {};

function ToastSection() {
  const count = useRecentMessages(({ messages }) => messages.length);
  return (
    <Section id="toast" title="Toast">
      <ThemePair>
        {() => (
          <div inert className="grid max-w-89 gap-2">
            {TOASTS.map(({ kind, text }) => (
              <ToastCard
                key={kind}
                kind={kind}
                text={text}
                onDismiss={nothing}
              />
            ))}
          </div>
        )}
      </ThemePair>
      <div className="flex flex-wrap items-center gap-3">
        {TOASTS.map(({ kind, text }) => (
          <Button
            key={kind}
            variant="secondary"
            onClick={() => toast[kind](text)}
          >
            Show {kind} toast
          </Button>
        ))}
        <p data-recent-messages className="text-ink-muted tabular-nums">
          Recent messages: {count}
        </p>
      </div>
    </Section>
  );
}

const BANNERS: ActiveBanners = {
  reconnecting: { message: en["banner.reconnecting"] },
  paused: {
    message: en["banner.paused"],
    action: { label: en["action.resumeNow"], onClick: nothing },
  },
  offShift: {
    message: format(en["banner.offShift"], { time: "09:00, Africa/Cairo" }),
  },
  mainAdvanced: {
    message: format(en["banner.mainAdvanced"], {
      revision: 42,
      ticket: "SIM-11",
    }),
    action: { label: en["action.updateFromMain"], onClick: nothing },
  },
  unverifiedEmail: {
    message: en["banner.unverifiedEmail"],
    action: { label: en["action.resendLink"], onClick: nothing },
  },
};

/** The banners appear in priority order, whatever the order of the clicks. */
function LiveBanners() {
  const [active, setActive] = useState<ActiveBanners>({});
  const add = (id: BannerId) =>
    setActive((current) => ({
      ...current,
      [id]: {
        message: BANNERS[id]!.message,
        action: {
          label: BANNERS[id]!.action?.label ?? en["action.dismiss"],
          onClick: () => setActive((shown) => ({ ...shown, [id]: undefined })),
        },
      },
    }));
  return (
    <div data-live-banners className="grid gap-3">
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => add("unverifiedEmail")}>
          Add unverified email
        </Button>
        <Button variant="secondary" onClick={() => add("paused")}>
          Add paused
        </Button>
        <Button variant="secondary" onClick={() => add("reconnecting")}>
          Add reconnecting
        </Button>
      </div>
      <BannerStack active={active} />
    </div>
  );
}

function BannerSection() {
  return (
    <Section id="banner" title="Banner">
      <ThemePair>
        {() => (
          <>
            <Group title="variants: info, warning, danger, dusk">
              <div className="border-x border-t border-line-strong">
                {(["info", "warning", "danger", "dusk"] as const).map(
                  (tone) => (
                    <Banner
                      key={tone}
                      tone={tone}
                      message="One message, then one action."
                      action={{ label: "Open", onClick: nothing }}
                    />
                  ),
                )}
              </div>
            </Group>
            <Group title="stack: every banner, in priority order">
              <div className="border-x border-t border-line-strong">
                <BannerStack active={BANNERS} />
              </div>
            </Group>
          </>
        )}
      </ThemePair>
      <LiveBanners />
    </Section>
  );
}

function SkeletonSection() {
  const [loads, setLoads] = useState(0);
  return (
    <Section id="skeleton" title="Skeleton">
      <ThemePair>
        {() => (
          <>
            {SKELETONS.map(({ variant, count }) => (
              <Group key={variant} title={variant}>
                <Skeleton variant={variant} count={count} />
              </Group>
            ))}
          </>
        )}
      </ThemePair>
      <div className="grid justify-items-start gap-3">
        <Button variant="secondary" onClick={() => setLoads(loads + 1)}>
          Load a card
        </Button>
        <div data-live-skeleton className="w-64">
          {loads > 0 && <Skeleton key={loads} variant="card" />}
        </div>
      </div>
    </Section>
  );
}

function StateSection() {
  const action = <Button variant="secondary">Go to dashboard</Button>;
  return (
    <>
      <Section id="empty-state" title="Empty state">
        <ThemePair>
          {() => (
            <>
              <Group title="inline">
                <div className="border border-line bg-surface">
                  <EmptyState
                    illustration={<EmptyTable draw={false} />}
                    message="No tickets in this sprint yet."
                    action={
                      <Button variant="secondary">Open the backlog</Button>
                    }
                  />
                </div>
              </Group>
              <Group title="page">
                <EmptyState
                  variant="page"
                  illustration={<EmptyTable draw={false} />}
                  message="You have no simulation yet."
                  headingLevel={4}
                  action={action}
                />
              </Group>
            </>
          )}
        </ThemePair>
      </Section>
      <Section id="error-state" title="Error state">
        <ThemePair>
          {() => (
            <>
              <Group title="inline">
                <div className="border border-line bg-surface">
                  <ErrorState
                    cause="The board did not load."
                    remedy="Check your connection, then try again."
                    onRetry={nothing}
                  />
                </div>
              </Group>
              <Group title="page, for a 500 with its reference">
                <ErrorState
                  variant="page"
                  illustration={<JammedPlotter draw={false} />}
                  cause="Something went wrong on our side."
                  remedy="Try again. If it keeps happening, contact support with the reference below."
                  status={500}
                  reference="abc123"
                  headingLevel={4}
                  onRetry={nothing}
                />
              </Group>
            </>
          )}
        </ThemePair>
      </Section>
    </>
  );
}

const TICKET_FIELDS = [
  { label: "Ticket", value: "SIM-14" },
  { label: "Base", value: "main@r42" },
  { label: "Status", value: <StatusChip status="run.passed" /> },
];

function TitleBlockSection() {
  return (
    <Section id="title-block" title="Title block">
      <ThemePair>
        {() => (
          <TitleBlock
            title={<h4 className="type-heading-xl">Pull request 7</h4>}
            fields={[...TICKET_FIELDS, { label: "Date", value: "14 Dec" }]}
          />
        )}
      </ThemePair>
    </Section>
  );
}

function Openable({
  children,
}: {
  children: (open: boolean, onOpenChange: (open: boolean) => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return children(open, setOpen);
}

function ConfirmSection() {
  const trigger = (label: string) => (
    <Button variant="secondary">{label}</Button>
  );
  return (
    <Section id="confirm-dialog" title="Confirm dialogs">
      <div className="flex flex-wrap gap-3">
        <Openable>
          {(open, onOpenChange) => (
            <ConfirmDialog
              open={open}
              onOpenChange={onOpenChange}
              trigger={trigger("Submit a PR")}
              title="Submit SIM-14 for review?"
              fields={TICKET_FIELDS}
              consequence="Your code goes through the automated gate, then to the Tech Lead."
              confirmLabel="Submit PR"
              onConfirm={() => {
                onOpenChange(false);
                toast.success("PR submitted. The gate is running.");
              }}
            />
          )}
        </Openable>
        <Openable>
          {(open, onOpenChange) => (
            <ConfirmDialog
              open={open}
              onOpenChange={onOpenChange}
              trigger={trigger("Withdraw")}
              title="Withdraw from simulation"
              consequence="Your board and branches close for good."
              description="Finished work stays on your portfolio."
              confirmLabel="Withdraw from simulation"
              danger
              onConfirm={() => onOpenChange(false)}
            />
          )}
        </Openable>
        <Openable>
          {(open, onOpenChange) => (
            <TypedConfirm
              open={open}
              onOpenChange={onOpenChange}
              trigger={trigger("Delete an account")}
              title="Delete account"
              consequence="Your account and all its records are erased."
              confirmLabel="Delete account"
              onConfirm={() => onOpenChange(false)}
            />
          )}
        </Openable>
      </div>
    </Section>
  );
}

export function PatternSections() {
  return (
    <>
      <ToastSection />
      <BannerSection />
      <SkeletonSection />
      <StateSection />
      <TitleBlockSection />
      <ConfirmSection />
    </>
  );
}
