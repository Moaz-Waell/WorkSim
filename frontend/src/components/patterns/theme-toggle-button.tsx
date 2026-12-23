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

  return (
    <IconButton
      label={LABELS[choice]}
      icon={icons}
      // Radix closes the tooltip on press; it stays open here to confirm the new theme.
      onPointerDown={(event) => event.preventDefault()}
      onClick={(event) => {
        event.preventDefault();
        // Not `choice`: right after hydration it is still the one of the server (FU-033).
        const current = THEME_CHOICES.indexOf(themeStore.get());
        const next = THEME_CHOICES[(current + 1) % THEME_CHOICES.length]!;
        const box = event.currentTarget.getBoundingClientRect();
        switchTheme(next, {
          x: box.left + box.width / 2,
          y: box.top + box.height / 2,
        });
      }}
    />
  );
}
