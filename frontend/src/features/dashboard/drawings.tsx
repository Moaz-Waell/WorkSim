import { ArrowsClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ArrowsClockwise";
import { AtIcon } from "@phosphor-icons/react/dist/ssr/At";
import { BriefcaseIcon } from "@phosphor-icons/react/dist/ssr/Briefcase";
import { CalendarXIcon } from "@phosphor-icons/react/dist/ssr/CalendarX";
import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { ClockCountdownIcon } from "@phosphor-icons/react/dist/ssr/ClockCountdown";
import { CompassIcon } from "@phosphor-icons/react/dist/ssr/Compass";
import { DotsThreeVerticalIcon } from "@phosphor-icons/react/dist/ssr/DotsThreeVertical";
import { ExamIcon } from "@phosphor-icons/react/dist/ssr/Exam";
import { FlagCheckeredIcon } from "@phosphor-icons/react/dist/ssr/FlagCheckered";
import { FlaskIcon } from "@phosphor-icons/react/dist/ssr/Flask";
import { LinkSimpleIcon } from "@phosphor-icons/react/dist/ssr/LinkSimple";
import { MoonStarsIcon } from "@phosphor-icons/react/dist/ssr/MoonStars";
import { PlayCircleIcon } from "@phosphor-icons/react/dist/ssr/PlayCircle";
import { PlayIcon } from "@phosphor-icons/react/dist/ssr/Play";
import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr/SealCheck";
import { ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr/ShieldCheck";
import { SirenIcon } from "@phosphor-icons/react/dist/ssr/Siren";
import { UserCircleIcon } from "@phosphor-icons/react/dist/ssr/UserCircle";

import { StatusChip } from "@/components/patterns/status-chip";
import { Badge } from "@/components/ui/badge";
import { en } from "@/content/strings/en";
import { EmptyTable } from "@/design/illustrations/empty-table";

import type { Drawings } from "./drawings-context";

const SIZE = { size: 20, "aria-hidden": true } as const;

/**
 * Made by the page, on the server: an icon brings all its weights into the browser, and these
 * together are 20 KB of JavaScript (FU-022). `STATUS` has only "Paused" of the enrollment
 * statuses; the others can move there once another screen needs them.
 */
export const DRAWINGS: Drawings = {
  chips: {
    active: (
      <Badge tone="primary" icon={<PlayCircleIcon />}>
        {en["enrollment.active"]}
      </Badge>
    ),
    paused: <StatusChip status="enrollment.paused" />,
    onboarding: (
      <Badge icon={<CompassIcon />}>{en["enrollment.onboarding"]}</Badge>
    ),
    completed: (
      <Badge tone="success" icon={<CheckCircleIcon />}>
        {en["enrollment.completed"]}
      </Badge>
    ),
    // Not in the list (I-89).
    withdrawn: null,
  },
  // Plan §3.10. The notification centre (P8.1) uses the same ones.
  notifications: {
    review_verdict: <SealCheckIcon {...SIZE} />,
    qa_result: <FlaskIcon {...SIZE} />,
    gate_result: <ShieldCheckIcon {...SIZE} />,
    mention: <AtIcon {...SIZE} />,
    incident: <SirenIcon {...SIZE} />,
    overdue_nudge: <CalendarXIcon {...SIZE} />,
    queued_replies_released: <ClockCountdownIcon {...SIZE} />,
    sprint_transition: <FlagCheckeredIcon {...SIZE} />,
    knowledge_check_ready: <ExamIcon {...SIZE} />,
    update_from_main: <ArrowsClockwiseIcon {...SIZE} />,
    dependency_done: <LinkSimpleIcon {...SIZE} />,
    simulation_resumed: <PlayIcon {...SIZE} />,
    account: <UserCircleIcon {...SIZE} />,
  },
  more: <DotsThreeVerticalIcon />,
  resume: <PlayIcon />,
  onShift: <BriefcaseIcon {...SIZE} />,
  offShift: <MoonStarsIcon {...SIZE} />,
  emptyTable: <EmptyTable />,
};
