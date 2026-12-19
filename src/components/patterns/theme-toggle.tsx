"use client";

import { DesktopIcon, MoonStarsIcon, SunDimIcon } from "@phosphor-icons/react";
import { useSyncExternalStore } from "react";

import { IconButton } from "@/components/ui/button";
import { en } from "@/content/strings/en";
import type { UiTheme } from "@/lib/api/contracts";
import { switchTheme, THEME_CHOICES, themeStore } from "@/lib/theme/theme";

const LABELS: Record<UiTheme, string> = {
  system: en["theme.system"],
  light: en["theme.light"],
  dark: en["theme.dark"],
};

const serverChoice = (): UiTheme => "system";

/** CSS picks the icon from <html>, so it is right before React loads. */
const icons = (
  <>
    <DesktopIcon className="hidden [[data-theme-source=system]_&]:block" />
    <SunDimIcon className="hidden [.light[data-theme-source=account]_&]:block" />
    <MoonStarsIcon className="hidden [.dark[data-theme-source=account]_&]:block" />
  </>
);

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
    <IconButton
      label={LABELS[choice]}
      icon={icons}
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
    />
  );
}
