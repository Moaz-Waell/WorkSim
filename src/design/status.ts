import {
  ArrowsClockwiseIcon,
  CalendarXIcon,
  ChatCircleTextIcon,
  CheckCircleIcon,
  CircleNotchIcon,
  ClockCountdownIcon,
  GitMergeIcon,
  HourglassMediumIcon,
  MemoryIcon,
  MoonStarsIcon,
  PauseCircleIcon,
  PencilSimpleLineIcon,
  ProhibitIcon,
  ScissorsIcon,
  SealCheckIcon,
  SirenIcon,
  TimerIcon,
  TreeStructureIcon,
  WarningOctagonIcon,
  XCircleIcon,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";

import type { StringKey } from "@/content/strings/en";
import type { RunStatus, Severity, Verdict } from "@/lib/api/contracts";

/** Names the colour tokens: `--success` on `--success-soft`, and so on. */
export type StatusTone =
  "neutral" | "primary" | "success" | "warning" | "danger" | "dusk";

/** A CD-03 value with its domain in front, or a flag that the UI shows like one. */
export type StatusKey =
  | `run.${RunStatus}`
  | "run.output_truncated"
  | `verdict.${Verdict}`
  | `severity.${Severity}`
  | "ticket.blocked"
  | "ticket.overdue"
  | "ticket.incident"
  | "enrollment.paused"
  | "shift.off"
  | "message.queued"
  | "pr.merged"
  | "revision.needs_update";

export interface StatusStyle {
  label: StringKey;
  tone: StatusTone;
  icon: Icon;
  /** The icon turns while the work goes on. */
  spins?: true;
  /** Carries the hazard stripe. */
  hazard?: true;
}

/** The single source for how a status looks and reads (UI_FRONTEND_PLAN.md §2.2.5). */
export const STATUS: Record<StatusKey, StatusStyle> = {
  "run.queued": {
    label: "status.run.queued",
    tone: "primary",
    icon: HourglassMediumIcon,
  },
  "run.running": {
    label: "status.run.running",
    tone: "primary",
    icon: CircleNotchIcon,
    spins: true,
  },
  "run.passed": {
    label: "status.run.passed",
    tone: "success",
    icon: CheckCircleIcon,
  },
  "run.failed": {
    label: "status.run.failed",
    tone: "danger",
    icon: XCircleIcon,
  },
  "run.time_limit_exceeded": {
    label: "status.run.time_limit_exceeded",
    tone: "danger",
    icon: TimerIcon,
  },
  "run.out_of_memory": {
    label: "status.run.out_of_memory",
    tone: "danger",
    icon: MemoryIcon,
  },
  "run.process_limit": {
    label: "status.run.process_limit",
    tone: "danger",
    icon: TreeStructureIcon,
  },
  "run.output_truncated": {
    label: "status.run.output_truncated",
    tone: "warning",
    icon: ScissorsIcon,
  },
  "verdict.approve": {
    label: "status.verdict.approve",
    tone: "success",
    icon: SealCheckIcon,
  },
  "verdict.request_changes": {
    label: "status.verdict.request_changes",
    tone: "danger",
    icon: PencilSimpleLineIcon,
  },
  "verdict.changes_requested_final": {
    label: "status.verdict.changes_requested_final",
    tone: "danger",
    icon: PencilSimpleLineIcon,
  },
  "severity.blocking": {
    label: "status.severity.blocking",
    tone: "danger",
    icon: WarningOctagonIcon,
  },
  "severity.non_blocking": {
    label: "status.severity.non_blocking",
    tone: "neutral",
    icon: ChatCircleTextIcon,
  },
  "ticket.blocked": {
    label: "status.ticket.blocked",
    tone: "warning",
    icon: ProhibitIcon,
  },
  "ticket.overdue": {
    label: "status.ticket.overdue",
    tone: "warning",
    icon: CalendarXIcon,
  },
  "ticket.incident": {
    label: "status.ticket.incident",
    tone: "danger",
    icon: SirenIcon,
    hazard: true,
  },
  "enrollment.paused": {
    label: "status.enrollment.paused",
    tone: "dusk",
    icon: PauseCircleIcon,
  },
  "shift.off": { label: "status.shift.off", tone: "dusk", icon: MoonStarsIcon },
  "message.queued": {
    label: "status.message.queued",
    tone: "warning",
    icon: ClockCountdownIcon,
  },
  "pr.merged": {
    label: "status.pr.merged",
    tone: "success",
    icon: GitMergeIcon,
  },
  "revision.needs_update": {
    label: "status.revision.needs_update",
    tone: "warning",
    icon: ArrowsClockwiseIcon,
  },
};
