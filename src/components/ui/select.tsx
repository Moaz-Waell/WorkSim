"use client";

import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown";
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { Select as Radix } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { useFieldControl } from "./field";
import { useLayer } from "./layer";
import {
  controlHeights,
  controlStyles,
  floatingStyles,
  optionStyles,
  overlayMotion,
  type ControlSize,
} from "./styles";

export interface Option {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps extends Pick<
  ComponentProps<typeof Radix.Root>,
  "value" | "defaultValue" | "onValueChange" | "name" | "required" | "disabled"
> {
  options: Option[];
  placeholder?: string;
  size?: ControlSize;
  /** For identifiers, which are shown in mono. */
  mono?: boolean;
  /** Passed to the trigger. */
  triggerProps?: ComponentProps<"button"> & { "data-force"?: string };
}

export function Select({
  options,
  placeholder,
  size = "md",
  mono = false,
  triggerProps,
  ...root
}: SelectProps) {
  const layer = useLayer();
  return (
    <Radix.Root {...root}>
      <Radix.Trigger
        {...useFieldControl()}
        {...triggerProps}
        className={cn(
          controlStyles,
          controlHeights[size],
          "flex items-center justify-between gap-2 text-left data-placeholder:text-ink-subtle",
          mono && "type-mono",
        )}
      >
        <span className="truncate">
          <Radix.Value placeholder={placeholder} />
        </span>
        <CaretDownIcon
          size={16}
          aria-hidden
          className="shrink-0 text-ink-muted"
        />
      </Radix.Trigger>
      <Radix.Portal>
        <Radix.Content
          position="popper"
          sideOffset={4}
          collisionPadding={8}
          style={{ zIndex: layer }}
          className={cn(
            floatingStyles,
            overlayMotion.floating,
            "max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width)",
          )}
        >
          <Radix.Viewport className="p-1">
            {options.map(({ value, label, disabled }) => (
              <Radix.Item
                key={value}
                value={value}
                disabled={disabled}
                className={cn(optionStyles, mono && "type-mono")}
              >
                <Radix.ItemText>{label}</Radix.ItemText>
                <Radix.ItemIndicator className="absolute right-2 text-primary">
                  <CheckIcon size={16} weight="bold" aria-hidden />
                </Radix.ItemIndicator>
              </Radix.Item>
            ))}
          </Radix.Viewport>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
