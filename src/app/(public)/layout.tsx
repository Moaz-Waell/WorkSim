import type { ReactNode } from "react";

import { en } from "@/content/strings/en";
import { SystemShell } from "@/features/shell/system-shell";

/**
 * For `/portfolio/[slug]` and `/verify/[certId]` (§3.2): no navigation, and almost no
 * script. The link to `/methodology` joins the footer together with that page (P9.2).
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col [&>main]:flex-1">
      <SystemShell>{children}</SystemShell>
      <footer className="border-t border-line-strong bg-surface px-6 py-4 max-md:px-4">
        <p className="text-ink-muted">{en["public.footer"]}</p>
      </footer>
    </div>
  );
}
