"use client";

import { ArrowsClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ArrowsClockwise";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react/dist/ssr/EnvelopeSimple";
import { InfoIcon } from "@phosphor-icons/react/dist/ssr/Info";
import { MoonStarsIcon } from "@phosphor-icons/react/dist/ssr/MoonStars";
import { PauseCircleIcon } from "@phosphor-icons/react/dist/ssr/PauseCircle";
import { WarningIcon } from "@phosphor-icons/react/dist/ssr/Warning";
import { WarningOctagonIcon } from "@phosphor-icons/react/dist/ssr/WarningOctagon";
import { WifiSlashIcon } from "@phosphor-icons/react/dist/ssr/WifiSlash";
import type { Icon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type BannerTone = "info" | "warning" | "danger" | "dusk";

const TONES: Record<BannerTone, { icon: Icon; fill: string; ink: string }> = {
  info: { icon: InfoIcon, fill: "bg-primary-soft", ink: "text-primary" },
  warning: { icon: WarningIcon, fill: "bg-warning-soft", ink: "text-warning" },
  danger: {
    icon: WarningOctagonIcon,
    fill: "bg-danger-soft",
    ink: "text-danger",
  },
  dusk: { icon: MoonStarsIcon, fill: "bg-dusk-soft", ink: "text-dusk" },
};

interface BannerAction {
  label: string;
  onClick: () => void;
  loading?: boolean;
  /** Blocks the action for now and says why. The button keeps the focus. */
  disabledReason?: string;
}

interface BannerProps {
  tone: BannerTone;
  /** Replaces the icon of the tone. */
  icon?: Icon;
  message: string;
  action?: BannerAction;
}

/** A lasting state of the page: an icon, one message and at most one action. */
export function Banner({ tone, icon, message, action }: BannerProps) {
  const { fill, ink, icon: toneIcon } = TONES[tone];
  const BannerIcon = icon ?? toneIcon;
  return (
    <div
      className={cn(
        "flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line-strong px-6 py-1.5 text-ink",
        fill,
      )}
    >
      <p className="flex min-w-0 flex-1 basis-60 items-start gap-2.5">
        <BannerIcon size={20} aria-hidden className={cn("shrink-0", ink)} />
        {message}
      </p>
      {action && (
        // The label may count down: nobody wants to hear every second of it.
        <div aria-live="off" className="contents">
          <Button
            variant="secondary"
            size="sm"
            loading={action.loading}
            onClick={action.onClick}
            {...("disabledReason" in action && {
              disabledReason: action.disabledReason,
            })}
          >
            {action.label}
          </Button>
        </div>
      )}
    </div>
  );
}

/** Highest priority first (§2.9). */
export const BANNER_PRIORITY = [
  "reconnecting",
  "paused",
  "offShift",
  "mainAdvanced",
  "unverifiedEmail",
] as const;

export type BannerId = (typeof BANNER_PRIORITY)[number];

const KNOWN: Record<BannerId, { tone: BannerTone; icon: Icon }> = {
  reconnecting: { tone: "danger", icon: WifiSlashIcon },
  paused: { tone: "dusk", icon: PauseCircleIcon },
  offShift: { tone: "dusk", icon: MoonStarsIcon },
  mainAdvanced: { tone: "info", icon: ArrowsClockwiseIcon },
  unverifiedEmail: { tone: "warning", icon: EnvelopeSimpleIcon },
};

export type ActiveBanners = Partial<
  Record<BannerId, Pick<BannerProps, "message" | "action">>
>;

/**
 * Shows the banners that apply, the most important one on top. Keep it mounted when none
 * applies: a live region announces only what is added to it later.
 */
export function BannerStack({ active }: { active: ActiveBanners }) {
  return (
    <div aria-live="polite">
      {BANNER_PRIORITY.map((id) => {
        const banner = active[id];
        return banner && <Banner key={id} {...KNOWN[id]} {...banner} />;
      })}
    </div>
  );
}
