"use client";

import { ArchiveIcon } from "@phosphor-icons/react/dist/ssr/Archive";

import { en } from "@/content/strings/en";
import type { PanelProps } from "@/features/shell/popover-button";

import { useEnrollmentMenu } from "./enrollment-menu-context";

export default function EnrollmentMenuPanel({ close }: PanelProps) {
  const { withdraw } = useEnrollmentMenu();
  return (
    <div className="p-1">
      <button
        type="button"
        onClick={() => {
          close();
          withdraw();
        }}
        className="flex h-10 w-full items-center gap-3 rounded-sm px-3 text-left hover:bg-surface-sunken focus-visible:-outline-offset-2 active:bg-primary-soft"
      >
        <ArchiveIcon size={20} aria-hidden className="text-ink-muted" />
        {en["action.withdrawEnrollment"]}
      </button>
    </div>
  );
}
