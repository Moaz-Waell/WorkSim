"use client";

import { Switch as Radix } from "radix-ui";
import { useId, useState, type ComponentProps } from "react";

import { en } from "@/content/strings/en";
import { cn } from "@/lib/utils";

interface SwitchProps extends Omit<
  ComponentProps<typeof Radix.Root>,
  "children" | "className"
> {
  label: string;
  /** The state in words (UI-55), for example "Public" and "Private". */
  onLabel?: string;
  offLabel?: string;
}

export function Switch({
  label,
  onLabel = en["state.on"],
  offLabel = en["state.off"],
  checked,
  defaultChecked = false,
  onCheckedChange,
  ...props
}: SwitchProps) {
  const id = useId();
  const [internal, setInternal] = useState(defaultChecked);
  const isOn = checked ?? internal;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2",
        props.disabled && "text-ink-subtle",
      )}
    >
      <label htmlFor={id}>{label}</label>
      <Radix.Root
        {...props}
        id={id}
        checked={isOn}
        onCheckedChange={(next) => {
          setInternal(next);
          onCheckedChange?.(next);
        }}
        aria-describedby={`${id}-state`}
        className="group inline-flex h-6 w-10 shrink-0 items-center rounded-pill border border-line-input bg-surface px-0.75 hover:border-ink-muted disabled:border-line disabled:bg-surface-sunken enabled:data-[state=checked]:border-primary enabled:data-[state=checked]:bg-primary enabled:data-[state=checked]:hover:bg-primary-hover"
      >
        <Radix.Thumb className="block size-4 rounded-pill bg-ink-muted group-disabled:bg-ink-subtle data-[state=checked]:translate-x-4 group-enabled:data-[state=checked]:bg-primary-fg" />
      </Radix.Root>
      <span id={`${id}-state`} className="type-body-strong text-ink-muted">
        {isOn ? onLabel : offLabel}
      </span>
    </span>
  );
}
