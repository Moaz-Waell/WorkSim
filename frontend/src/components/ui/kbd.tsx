"use client";

import { useSyncExternalStore } from "react";

import { en } from "@/content/strings/en";

/** Keys that differ per platform. Any other key is shown as written. */
const KEYS: Record<string, { mac: [string, string]; other: string }> = {
  mod: { mac: ["⌘", en["key.command"]], other: en["key.ctrl"] },
  alt: { mac: ["⌥", en["key.option"]], other: en["key.alt"] },
  shift: { mac: ["⇧", en["key.shift"]], other: en["key.shift"] },
};

export function keyLabel(
  key: string,
  mac: boolean,
): { text: string; name: string } {
  const known = KEYS[key];
  if (!known) return { text: key, name: key };
  const [text, name] = mac ? known.mac : [known.other, known.other];
  return { text, name };
}

const isMac = () => /mac|iphone|ipad/i.test(navigator.platform);
const never = () => () => {};

/** A shortcut such as `["mod", "K"]`: ⌘ K on a Mac, Ctrl K elsewhere (UI-69). */
export function Kbd({ keys }: { keys: string[] }) {
  const mac = useSyncExternalStore(never, isMac, () => false);
  return (
    <span className="inline-flex gap-1">
      {keys.map((key) => {
        const { text, name } = keyLabel(key, mac);
        return (
          <kbd
            key={key}
            className="type-mono-sm inline-flex h-5 min-w-5 items-center justify-center rounded-xs border border-line-strong bg-surface px-1 text-ink-muted"
          >
            {text === name ? (
              text
            ) : (
              <>
                <span aria-hidden>{text}</span>
                <span className="sr-only">{name}</span>
              </>
            )}
          </kbd>
        );
      })}
    </span>
  );
}
