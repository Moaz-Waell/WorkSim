"use client";

import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { ClockCountdownIcon } from "@phosphor-icons/react/dist/ssr/ClockCountdown";
import { GitMergeIcon } from "@phosphor-icons/react/dist/ssr/GitMerge";
import { HourglassMediumIcon } from "@phosphor-icons/react/dist/ssr/HourglassMedium";
import { MoonStarsIcon } from "@phosphor-icons/react/dist/ssr/MoonStars";
import { XCircleIcon } from "@phosphor-icons/react/dist/ssr/XCircle";
import { useState, type ReactNode } from "react";

import { Avatar } from "@/components/ui/avatar";
import { Badge, CountBadge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  dialogWidths,
  type DialogKind,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Kbd } from "@/components/ui/kbd";
import { ModalFrame, modalTitleStyles } from "@/components/ui/modal";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  popoverStyles,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Select } from "@/components/ui/select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  SortableHeader,
  Table,
  TableCell,
  TableEmptyRow,
  TableErrorRow,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { tooltipStyles } from "@/components/ui/styles";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { Group, Section, ThemePair } from "./frame";
import { PHOTO, SQUAD_ROLES, TABLE_ROWS } from "./specimens";

function TooltipSection() {
  return (
    <Section id="tooltip" title="Tooltip and Kbd">
      <ThemePair>
        {() => (
          <>
            <Group title="tooltip, alone and with keys">
              <div inert className="flex flex-wrap gap-3">
                <div className={tooltipStyles}>Project Docs</div>
                <div className={tooltipStyles}>
                  Search or run a command <Kbd keys={["mod", "K"]} />
                </div>
              </div>
            </Group>
            <Group title="kbd">
              <div className="flex flex-wrap gap-4">
                <Kbd keys={["mod", "K"]} />
                <Kbd keys={["shift", "alt", "F"]} />
                <Kbd keys={["?"]} />
              </div>
            </Group>
          </>
        )}
      </ThemePair>
      <div>
        <Tooltip label="Search or run a command" shortcut={["mod", "K"]}>
          <Button variant="secondary">Tooltip with keys</Button>
        </Tooltip>
      </div>
    </Section>
  );
}

const shiftWindow = (
  <>
    <p className="type-body-strong">Shift window</p>
    <p className="mt-1 text-ink-muted">09:00 to 17:00, Africa/Cairo</p>
  </>
);

function PopoverSection() {
  return (
    <Section id="popover" title="Popover">
      <ThemePair>
        {() => <div className={popoverStyles}>{shiftWindow}</div>}
      </ThemePair>
      <div>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="secondary">Open popover</Button>
          </PopoverTrigger>
          <PopoverContent aria-label="Shift window" align="start">
            {shiftWindow}
            <PopoverClose asChild>
              <Button variant="secondary" size="sm" className="mt-3">
                Close
              </Button>
            </PopoverClose>
          </PopoverContent>
        </Popover>
      </div>
    </Section>
  );
}

interface DialogSpecimen {
  kind: DialogKind;
  title: string;
  description: string;
  consequence?: string;
  confirm: string;
  danger?: boolean;
  body?: ReactNode;
}

const DIALOGS: DialogSpecimen[] = [
  {
    kind: "confirm",
    title: "Withdraw from simulation",
    consequence: "Your board and branches close for good.",
    description: "Finished work stays on your portfolio.",
    confirm: "Withdraw from simulation",
    danger: true,
  },
  {
    kind: "form",
    title: "Flag as Blocked",
    description: "The Scrum Master answers during your shift.",
    confirm: "Flag as Blocked",
    body: (
      <>
        <Field label="Reason" counter={{ value: 0, min: 20 }}>
          <Textarea />
        </Field>
        <Field label="Who can help">
          <Select options={SQUAD_ROLES} placeholder="Choose a role" />
        </Field>
      </>
    ),
  },
  {
    kind: "focus-task",
    title: "Knowledge check",
    description: "Five questions about this sprint. There is no time limit.",
    confirm: "Start",
  },
];

/** The layout of an open dialog or sheet, drawn inside the page. */
function PanelPicture({
  title,
  children,
  footer,
  className,
}: {
  title: string;
  children: ReactNode;
  footer: ReactNode;
  className: string;
}) {
  return (
    <div
      inert
      className={cn(
        "flex flex-col bg-surface-raised text-ink shadow-elev-3",
        className,
      )}
    >
      <ModalFrame
        title={<h4 className={modalTitleStyles}>{title}</h4>}
        footer={footer}
      >
        {children}
      </ModalFrame>
    </div>
  );
}

function BusyDialog() {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog onOpenChange={() => setBusy(false)}>
      <DialogTrigger asChild>
        <Button variant="secondary">Open busy dialog</Button>
      </DialogTrigger>
      <DialogContent
        kind="confirm"
        title="Publish version"
        consequence="New enrollments use this version."
        busy={busy}
        footer={
          <>
            <Button variant="secondary" onClick={() => setBusy(false)}>
              Stop publishing
            </Button>
            <Button loading={busy} onClick={() => setBusy(true)}>
              Publish version
            </Button>
          </>
        }
      />
    </Dialog>
  );
}

function DialogSection() {
  return (
    <Section id="dialog" title="Dialog">
      <ThemePair>
        {() =>
          DIALOGS.map((dialog) => (
            <Group key={dialog.kind} title={dialog.kind}>
              <PanelPicture
                title={dialog.title}
                className={cn("rounded-lg", dialogWidths[dialog.kind])}
                footer={
                  <>
                    <Button variant="secondary">Cancel</Button>
                    <Button variant={dialog.danger ? "danger" : "primary"}>
                      {dialog.confirm}
                    </Button>
                  </>
                }
              >
                <div className="grid gap-2">
                  {dialog.consequence && (
                    <p className="type-body-strong">{dialog.consequence}</p>
                  )}
                  <p>{dialog.description}</p>
                </div>
                {dialog.body}
              </PanelPicture>
            </Group>
          ))
        }
      </ThemePair>
      <div className="flex flex-wrap gap-3">
        {DIALOGS.map((dialog) => (
          <Dialog key={dialog.kind}>
            <DialogTrigger asChild>
              <Button variant="secondary">Open {dialog.kind} dialog</Button>
            </DialogTrigger>
            <DialogContent
              kind={dialog.kind}
              title={dialog.title}
              description={dialog.description}
              consequence={dialog.consequence}
              footer={
                <>
                  <DialogClose asChild>
                    <Button variant="secondary">Cancel</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button variant={dialog.danger ? "danger" : "primary"}>
                      {dialog.confirm}
                    </Button>
                  </DialogClose>
                </>
              }
            >
              {dialog.body}
            </DialogContent>
          </Dialog>
        ))}
        <BusyDialog />
      </div>
    </Section>
  );
}

function SheetSection() {
  return (
    <Section id="sheet" title="Sheet">
      <ThemePair>
        {() => (
          <PanelPicture
            title="Project Docs"
            className="ml-auto min-h-64 w-full max-w-[420px] rounded-l-lg"
            footer={<Button variant="secondary">Done</Button>}
          >
            <p>Documents from Project Genesis, read only.</p>
          </PanelPicture>
        )}
      </ThemePair>
      <div className="flex flex-wrap gap-3">
        {(["sm", "lg"] as const).map((size) => (
          <Sheet key={size}>
            <SheetTrigger asChild>
              <Button variant="secondary">
                Open {size === "sm" ? 420 : 560} px sheet
              </Button>
            </SheetTrigger>
            <SheetContent
              size={size}
              title="Project Docs"
              description="Documents from Project Genesis, read only."
              footer={
                <SheetClose asChild>
                  <Button variant="secondary">Done</Button>
                </SheetClose>
              }
            />
          </Sheet>
        ))}
      </div>
    </Section>
  );
}

function AvatarSection() {
  return (
    <Section id="avatar" title="Avatar">
      <ThemePair>
        {() => (
          <div className="flex flex-wrap items-center gap-4">
            {[undefined, PHOTO].flatMap((src) =>
              (["sm", "md", "lg"] as const).map((size) => (
                <Avatar
                  key={`${size}-${src ? "photo" : "initials"}`}
                  name="Ana Souza"
                  src={src}
                  size={size}
                />
              )),
            )}
          </div>
        )}
      </ThemePair>
    </Section>
  );
}

const BADGES: [BadgeTone, string, ReactNode?][] = [
  ["neutral", "Rev 2"],
  ["primary", "Running", <HourglassMediumIcon key="icon" />],
  ["success", "Passed", <CheckCircleIcon key="icon" />],
  ["success", "Merged", <GitMergeIcon key="icon" />],
  ["warning", "Queued", <ClockCountdownIcon key="icon" />],
  ["danger", "Failed", <XCircleIcon key="icon" />],
  ["dusk", "Off Shift", <MoonStarsIcon key="icon" />],
];

function BadgeSection() {
  return (
    <Section id="badge" title="Badge">
      <ThemePair>
        {() => (
          <div className="flex flex-wrap items-center gap-3">
            {BADGES.map(([tone, text, icon]) => (
              <Badge key={text} tone={tone} icon={icon}>
                {text}
              </Badge>
            ))}
            <CountBadge count={3} label="3 unread" />
            <CountBadge count={128} label="128 unread" />
          </div>
        )}
      </ThemePair>
    </Section>
  );
}

const COLUMNS = 4;

function UsersHead({
  sort = "none",
  onSort = () => {},
}: {
  sort?: "ascending" | "descending" | "none";
  onSort?: (next: "ascending" | "descending") => void;
}) {
  return (
    <thead>
      <tr>
        <TableHeader className="w-10">
          <span className="sr-only">Selected</span>
        </TableHeader>
        <SortableHeader sort={sort} onSort={onSort}>
          Name
        </SortableHeader>
        <TableHeader>Role</TableHeader>
        <TableHeader className="text-right">Tickets</TableHeader>
      </tr>
    </thead>
  );
}

function UsersTable({ density }: { density: "dense" | "comfortable" }) {
  const [sort, setSort] = useState<"ascending" | "descending">("ascending");
  const [selected, setSelected] = useState("Ben Okafor");
  const direction = sort === "ascending" ? 1 : -1;
  const rows = [...TABLE_ROWS].sort(
    (a, b) => a.name.localeCompare(b.name) * direction,
  );
  return (
    <Table
      caption={`Users, ${density}`}
      density={density}
      containerClassName="max-h-44"
    >
      <UsersHead sort={sort} onSort={setSort} />
      <tbody>
        {rows.map(({ name, role, tickets }) => (
          <TableRow
            key={name}
            selected={name === selected}
            data-force={name === "Chloe Martin" ? "hover" : undefined}
          >
            <TableCell className="px-2">
              <Checkbox
                label={`Select ${name}`}
                hideLabel
                checked={name === selected}
                onCheckedChange={(next) => setSelected(next ? name : "")}
              />
            </TableCell>
            <TableCell>{name}</TableCell>
            <TableCell>{role}</TableCell>
            <TableCell numeric>{tickets}</TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

function TableSection() {
  return (
    <Section id="table" title="Table">
      <ThemePair>
        {() => (
          <>
            {(["comfortable", "dense"] as const).map((density) => (
              <Group
                key={density}
                title={`${density}: sorted, a selected row, a hovered row`}
              >
                <UsersTable density={density} />
              </Group>
            ))}
            <Group title="no rows">
              <Table caption="Users, no rows">
                <UsersHead />
                <tbody>
                  <TableEmptyRow
                    columns={COLUMNS}
                    action={<Button variant="secondary">Clear filters</Button>}
                  >
                    No user matches these filters.
                  </TableEmptyRow>
                </tbody>
              </Table>
            </Group>
            <Group title="error">
              <Table caption="Users, error">
                <UsersHead />
                <tbody>
                  <TableErrorRow columns={COLUMNS} onRetry={() => {}}>
                    The list did not load. Try again.
                  </TableErrorRow>
                </tbody>
              </Table>
            </Group>
          </>
        )}
      </ThemePair>
    </Section>
  );
}

export function PanelSections() {
  return (
    <>
      <TooltipSection />
      <PopoverSection />
      <DialogSection />
      <SheetSection />
      <AvatarSection />
      <BadgeSection />
      <TableSection />
    </>
  );
}
