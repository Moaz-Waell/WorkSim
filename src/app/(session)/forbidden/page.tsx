import type { Metadata } from "next";

import { en } from "@/content/strings/en";
import { LockedSheet } from "@/design/illustrations/locked-sheet";
import { RoleHomeLink } from "@/features/shell/role-home-link";
import { SystemMessage } from "@/features/shell/system-message";
import { SystemShell } from "@/features/shell/system-shell";

export const metadata: Metadata = {
  title: "No access",
  robots: { index: false },
};

/** S-74 (FR-09) */
export default function ForbiddenPage() {
  return (
    <SystemShell>
      <SystemMessage
        illustration={<LockedSheet />}
        message={en["system.forbidden"]}
      >
        <RoleHomeLink />
      </SystemMessage>
    </SystemShell>
  );
}
