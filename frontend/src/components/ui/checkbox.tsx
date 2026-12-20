"use client";

import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { MinusIcon } from "@phosphor-icons/react/dist/ssr/Minus";
import { Checkbox as Radix } from "radix-ui";
import { useId, type ComponentProps, type ReactNode } from "react";

interface CheckboxProps extends Omit<
  ComponentProps<typeof Radix.Root>,
  "children" | "className"
> {
  label: ReactNode;
  /** Keeps the name for screen readers, for example in a table row. */
  hideLabel?: boolean;
}

/** The target is 24 px; the drawn box is 16 px. */
export function Checkbox({
  label,
  hideLabel = false,
  ...props
}: CheckboxProps) {
  const generatedId = useId();
  const id = props.id ?? generatedId;
  return (
    <span className="inline-flex items-center gap-1.5">
      <Radix.Root
        {...props}
        id={id}
        className="group inline-grid size-6 shrink-0 place-items-center rounded-sm"
      >
        <span className="grid size-4 place-items-center rounded-xs border border-line-input bg-surface text-primary-fg group-hover:border-ink-muted group-disabled:border-line group-disabled:bg-surface-sunken group-disabled:text-ink-subtle group-aria-invalid:border-danger group-aria-invalid:shadow-[inset_0_0_0_1px_var(--danger)] group-enabled:group-data-[state=checked]:border-primary group-enabled:group-data-[state=checked]:bg-primary group-enabled:group-data-[state=indeterminate]:border-primary group-enabled:group-data-[state=indeterminate]:bg-primary">
          <Radix.Indicator>
            <CheckIcon
              size={12}
              weight="bold"
              aria-hidden
              className="hidden group-data-[state=checked]:block"
            />
            <MinusIcon
              size={12}
              weight="bold"
              aria-hidden
              className="hidden group-data-[state=indeterminate]:block"
            />
          </Radix.Indicator>
        </span>
      </Radix.Root>
      <label
        htmlFor={id}
        className={
          hideLabel ? "sr-only" : props.disabled ? "text-ink-subtle" : undefined
        }
      >
        {label}
      </label>
    </span>
  );
}
