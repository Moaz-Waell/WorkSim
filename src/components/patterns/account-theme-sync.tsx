"use client";

import { useEffect } from "react";

import { useMe, useUpdateProfile } from "@/lib/api/query/use-me";
import { themePending, themeStore } from "@/lib/theme/theme";

/**
 * Keeps the theme of the account and of this device the same (UI-03). Mount it once in the
 * shells behind sign-in; public pages ask for no profile. localStorage stays the copy for
 * the first paint.
 */
export function AccountThemeSync() {
  const saved = useMe().data?.uiTheme;
  const { mutate } = useUpdateProfile();

  useEffect(() => {
    if (saved === undefined) return;

    const save = () => {
      const uiTheme = themeStore.get();
      if (!themePending.get()) return;
      mutate(
        { uiTheme },
        {
          onSuccess: () => {
            if (themeStore.get() === uiTheme) themePending.set(false);
          },
        },
      );
    };

    if (themePending.get()) {
      if (themeStore.get() === saved) themePending.set(false);
      else save();
    } else {
      themeStore.set(saved);
    }
    return themeStore.subscribe(save);
  }, [saved, mutate]);

  return null;
}
