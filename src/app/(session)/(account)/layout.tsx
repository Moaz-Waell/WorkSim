import type { ReactNode } from "react";

import { AppShell } from "@/features/shell/app-shell";

/** Settings belong to every role (§3.1, S-28); the rail shows the list of the one signed in. */
export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell allow={["learner", "administrator", "proctor"]}>
      {children}
    </AppShell>
  );
}
