"use client";

import { useEffect, useRef } from "react";

import { useMe, useUpdateProfile } from "@/lib/api/query/use-me";
import { themeStore } from "@/lib/theme/theme";
import { onThemeChoice, themePending } from "@/lib/theme/theme-choice";

/**
 * Keeps the theme of the account and of this device the same while someone is signed in
 * (UI-03). Mounted once in every shell behind sign-in. The last choice wins; at sign-in the
 * account wins, whatever was chosen on the public pages.
 */
export function AccountThemeSync() {
  const { data: me } = useMe();
  const { mutate } = useUpdateProfile();
  const saving = useRef(false);
  const id = me?.id;
  const saved = me?.uiTheme;

  useEffect(() => {
    if (id === undefined || saved === undefined) return;

    const save = () => {
      const uiTheme = themeStore.get();
      saving.current = true;
      themePending.set(id);
      // TanStack Query calls these for the last of several changes only.
      mutate(
        { uiTheme },
        {
          onSuccess: () => themePending.clear(),
          onSettled: () => {
            saving.current = false;
          },
        },
      );
    };

    // While changes are on their way, the answers in between are older than the choice.
    if (!saving.current) {
      if (themePending.get() === id && themeStore.get() !== saved) {
        save();
      } else {
        themePending.clear();
        themeStore.set(saved);
      }
    }
    return onThemeChoice(save);
  }, [id, saved, mutate]);

  return null;
}
