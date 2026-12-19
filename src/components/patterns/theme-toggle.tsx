"use client";

import { DesktopIcon, MoonStarsIcon, SunDimIcon } from "@phosphor-icons/react";
import { Tooltip } from "radix-ui";
import { useSyncExternalStore } from "react";

import { en } from "@/content/strings/en";
import { z } from "@/design/z";
import type { UiTheme } from "@/lib/api/contracts";
import { switchTheme, THEME_CHOICES, themeStore } from "@/lib/theme/theme";

const LABELS: Record<UiTheme, string> = {
  system: en["theme.system"],
  light: en["theme.light"],
  dark: en["theme.dark"],
};

const serverChoice = (): UiTheme => "system";

/** Cycles System → Light → Dark. */
export function ThemeToggle() {
  const choice = useSyncExternalStore(
    themeStore.subscribe,
    themeStore.get,
    serverChoice,
  );
  const next =
    THEME_CHOICES[(THEME_CHOICES.indexOf(choice) + 1) % THEME_CHOICES.length]!;

  return (
    <Tooltip.Provider delayDuration={400}>
      <Tooltip.Root>
        <Tooltip.Trigger
          type="button"
          aria-label={LABELS[choice]}
          className="inline-flex size-8 items-center justify-center rounded-sm text-ink-muted hover:bg-surface-sunken hover:text-ink active:bg-primary-soft active:text-primary-soft-fg"
          // Radix closes the tooltip on press; it stays open here to confirm the new theme.
          onPointerDown={(event) => event.preventDefault()}
          onClick={(event) => {
            event.preventDefault();
            const box = event.currentTarget.getBoundingClientRect();
            switchTheme(next, {
              x: box.left + box.width / 2,
              y: box.top + box.height / 2,
            });
          }}
        >
          {/* CSS picks the icon from <html>, so it is right before React loads. */}
          <DesktopIcon
            size={20}
            aria-hidden
            className="hidden [[data-theme-source=system]_&]:block"
          />
          <SunDimIcon
            size={20}
            aria-hidden
            className="hidden [.light[data-theme-source=account]_&]:block"
          />
          <MoonStarsIcon
            size={20}
            aria-hidden
            className="hidden [.dark[data-theme-source=account]_&]:block"
          />
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            sideOffset={6}
            collisionPadding={8}
            style={{ zIndex: z.tooltip }}
            className="type-body rounded-sm bg-surface-raised px-2 py-1 text-ink shadow-elev-2"
          >
            {LABELS[choice]}
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
