"use client";

import { useSyncExternalStore, type ReactNode } from "react";

import { IconButton } from "@/components/ui/button";
import { en } from "@/content/strings/en";
import type { UiTheme } from "@/lib/api/contracts";
import { THEME_CHOICES, themeStore } from "@/lib/theme/theme";
import { switchTheme } from "@/lib/theme/theme-choice";

const LABELS: Record<UiTheme, string> = {
  system: en["theme.system"],
  light: en["theme.light"],
  dark: en["theme.dark"],
};

const serverChoice = (): UiTheme => "system";

/** Cycles System → Light → Dark. */
export function ThemeToggleButton({ icons }: { icons: ReactNode }) {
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
