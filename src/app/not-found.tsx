import type { Metadata } from "next";

import { en } from "@/content/strings/en";
import { MisplacedSheet } from "@/design/illustrations/misplaced-sheet";
import { SystemLink, SystemMessage } from "@/features/shell/system-message";
import { SystemShell } from "@/features/shell/system-shell";

export const metadata: Metadata = { title: "Page not found" };

/** S-70 */
export default function NotFound() {
  return (
    <SystemShell>
      <SystemMessage
        illustration={<MisplacedSheet />}
        message={en["system.notFound"]}
      >
        <SystemLink href="/dashboard" variant="primary">
          {en["action.goToDashboard"]}
        </SystemLink>
        <SystemLink href="/">{en["action.goHome"]}</SystemLink>
      </SystemMessage>
    </SystemShell>
  );
}
