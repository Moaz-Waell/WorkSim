"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { useRailCollapsed } from "./use-rail-collapsed";

interface NavItemProps {
  href: string;
  label: string;
  icon: ReactNode;
  /** The bold icon of the current page (§2.6). */
  activeIcon: ReactNode;
  /** The start page of an area: only the page itself is current, not those below it. */
  exact?: boolean;
  /** Locks the item and says why. On its own pages it is open, of course. */
  lockedReason?: string;
  lockIcon?: ReactNode;
  /** In the narrow rail of the workspace. */
  compact?: boolean;
}

export function NavItem({
  href,
  label,
  icon,
  activeIcon,
  exact = false,
  lockedReason: reason,
  lockIcon,
  compact = false,
}: NavItemProps) {
  const pathname = usePathname();
  const collapsed = useRailCollapsed() || compact;
  const current =
    pathname === href || (!exact && pathname.startsWith(`${href}/`));

  const lockedReason = current ? undefined : reason;

  const className = cn(
    "flex h-10 w-10 items-center gap-3 rounded-sm px-2.5 text-left rail-open:w-full",
    current && "type-body-strong bg-primary-soft text-primary-soft-fg",
    !current && lockedReason && "cursor-default text-ink-subtle",
    !current &&
      !lockedReason &&
      "text-ink-muted hover:bg-surface-sunken hover:text-ink active:bg-primary-soft",
  );
  const content = (
    <>
      <span aria-hidden className="inline-flex shrink-0 [&>svg]:size-5">
        {current ? activeIcon : icon}
      </span>
      <span className="sr-only rail-open:not-sr-only">{label}</span>
      {lockedReason && (
        <span
          aria-hidden
          className="ml-auto hidden rail-open:inline-flex [&>svg]:size-4"
        >
          {lockIcon}
        </span>
      )}
    </>
  );

  return (
    <li>
      <Tooltip
        label={lockedReason ?? (collapsed ? label : undefined)}
        side="right"
      >
        {lockedReason ? (
          // It stays in the tab order, so that the reason can be read.
          <button type="button" aria-disabled className={className}>
            {content}
          </button>
        ) : (
          <Link
            href={reason ? pathname : href}
            // Safari leaves plain links out of the Tab order.
            tabIndex={0}
            aria-current={current ? "page" : undefined}
            // The tooltip only repeats the name, so it is not read twice.
            aria-describedby={undefined}
            className={className}
          >
            {content}
          </Link>
        )}
      </Tooltip>
    </li>
  );
}
