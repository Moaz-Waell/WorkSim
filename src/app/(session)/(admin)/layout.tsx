import type { ReactNode } from "react";

import { AppShell } from "@/features/shell/app-shell";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AppShell allow={["administrator"]}>{children}</AppShell>;
}
