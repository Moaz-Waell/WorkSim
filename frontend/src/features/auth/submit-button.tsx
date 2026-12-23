"use client";

import { CircleNotchIcon } from "@phosphor-icons/react/dist/ssr/CircleNotch";

import { buttonStyles } from "@/components/ui/button-styles";
import { en } from "@/content/strings/en";
import { cn } from "@/lib/utils";

import { useHydrated } from "./use-hydrated";

interface SubmitButtonProps {
  loading?: boolean;
  /** Something is still invalid. A press then shows what, and sends nothing (R4). */
  blocked?: boolean;
  children: string;
}

/**
 * Really disabled until React runs: the browser then cannot send the form by itself, also
 * not with Enter (R10). `Button` swallows the press of a blocked button; this one needs it.
 */
export function SubmitButton({
  loading = false,
  blocked = false,
  children,
}: SubmitButtonProps) {
  const hydrated = useHydrated();
  return (
    <button
      type="submit"
      disabled={!hydrated}
      aria-disabled={blocked || loading || undefined}
      aria-busy={loading || undefined}
      className={cn(
        buttonStyles({ variant: "primary", size: "lg", blocked }),
        "w-full",
      )}
    >
      {loading && (
        <CircleNotchIcon
          aria-hidden
          className="size-4 shrink-0 motion-safe:animate-spin"
        />
      )}
      {children}
      {loading && <span className="sr-only">{en["state.loading"]}</span>}
    </button>
  );
}
