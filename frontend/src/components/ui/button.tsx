"use client";

import { CircleNotchIcon } from "@phosphor-icons/react/dist/ssr/CircleNotch";
import type { ComponentProps, MouseEvent, ReactNode } from "react";

import { en } from "@/content/strings/en";
import { cn } from "@/lib/utils";

import {
  buttonStyles,
  type ButtonSize,
  type ButtonVariant,
} from "./button-styles";
import { Tooltip } from "./tooltip";

interface ButtonProps extends ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Leading icon, 16 px. The spinner takes its place while loading. */
  icon?: ReactNode;
  loading?: boolean;
  /** Blocks the button and says why in a tooltip (UI-36). It stays focusable. */
  disabledReason?: string;
}

/** Stops the action, and stops Radix from closing a tooltip that explains it. */
const block = (event: MouseEvent) => {
  event.preventDefault();
  event.stopPropagation();
};

/**
 * Padding while loading without an icon: the spinner and its gap use the space of the
 * normal padding, so the width stays the same.
 */
const LOADING_PADDING: Record<ButtonSize, string> = {
  sm: "gap-1 px-1",
  md: "gap-1 px-1",
  lg: "gap-1 px-1.5",
};

function Spinner({ className }: { className?: string }) {
  return (
    <CircleNotchIcon
      aria-hidden
      className={cn("shrink-0 motion-safe:animate-spin", className)}
    />
  );
}

export function Button(allProps: ButtonProps) {
  const {
    variant = "primary",
    size = "md",
    icon,
    loading = false,
    disabled,
    disabledReason,
    className,
    children,
    onClick,
    ...props
  } = allProps;
  const inert = loading || Boolean(disabledReason);
  const button = (
    <button
      type="button"
      {...props}
      // Native "disabled" drops focus and hides the reason, so it is used only without one.
      disabled={disabled && !inert}
      aria-disabled={inert || undefined}
      aria-busy={loading || undefined}
      onClick={inert ? block : onClick}
      {...(disabledReason && {
        onPointerDown: (event) => event.preventDefault(),
      })}
      className={cn(
        buttonStyles({
          variant,
          size,
          blocked: disabled || Boolean(disabledReason),
        }),
        loading && !icon && variant !== "link" && LOADING_PADDING[size],
        className,
      )}
    >
      {loading && variant !== "link" && (
        <Spinner className={icon || size === "lg" ? "size-4" : "size-3"} />
      )}
      {!loading && icon && (
        <span
          aria-hidden
          className="inline-flex size-4 shrink-0 [&>svg]:size-4"
        >
          {icon}
        </span>
      )}
      {children}
      {loading && <span className="sr-only">{en["state.loading"]}</span>}
    </button>
  );
  // Also wrapped while the reason is undefined: without it, React would replace the button
  // when the reason goes away, and the keyboard focus would be lost.
  return "disabledReason" in allProps ? (
    <Tooltip label={disabledReason}>{button}</Tooltip>
  ) : (
    button
  );
}

interface IconButtonProps extends Omit<
  ButtonProps,
  "children" | "icon" | "aria-label"
> {
  /** The accessible name and the tooltip (§2.6). */
  label: string;
  icon: ReactNode;
  /** Keys shown in the tooltip, for example `["mod", "K"]`. */
  shortcut?: string[];
}

export function IconButton({
  label,
  icon,
  shortcut,
  variant = "ghost",
  size = "md",
  loading = false,
  disabled,
  disabledReason,
  className,
  onClick,
  ...props
}: IconButtonProps) {
  const inert = loading || Boolean(disabledReason);
  return (
    <Tooltip label={disabledReason ?? label} shortcut={shortcut}>
      <button
        type="button"
        {...props}
        aria-label={label}
        // Without a shortcut or reason the tooltip only repeats the name, so it is not read twice.
        {...(!shortcut &&
          !disabledReason && { "aria-describedby": props["aria-describedby"] })}
        disabled={disabled && !inert}
        aria-disabled={inert || undefined}
        aria-busy={loading || undefined}
        onClick={inert ? block : onClick}
        className={cn(
          buttonStyles({
            variant,
            size,
            square: true,
            blocked: disabled || Boolean(disabledReason),
          }),
          className,
        )}
      >
        {loading ? (
          <Spinner className="size-5" />
        ) : (
          <span aria-hidden className="inline-flex [&>svg]:size-5">
            {icon}
          </span>
        )}
      </button>
    </Tooltip>
  );
}
