import type { Metadata } from "next";

import { en, type StringKey } from "@/content/strings/en";
import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Workspace" };

function Panel({ name, className }: { name: StringKey; className?: string }) {
  return (
    <section aria-label={en[name]} className={className}>
      <h2 className="type-heading-sm flex h-10 items-center border-b border-line px-4">
        {en[name]}
      </h2>
    </section>
  );
}

/** S-24 is built in P4.1. The columns have the default split of §2.4. */
export default function WorkspacePage() {
  return (
    <>
      <div className="border-b border-line-strong bg-surface px-4 py-2">
        <ScreenTitle name="Workspace" />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[32fr_46fr_22fr] divide-x divide-line-strong">
        <Panel name="panel.board" />
        <div className="grid grid-rows-[68fr_32fr] divide-y divide-line-strong bg-surface">
          <Panel name="panel.editor" />
          <Panel name="panel.console" className="bg-surface-sunken" />
        </div>
        <Panel name="panel.chat" className="bg-surface" />
      </div>
    </>
  );
}
