"use client";

import { Sheet, SheetContent } from "@/components/ui/sheet";
import { en } from "@/content/strings/en";

const FACTS = [
  "auth.data.account",
  "auth.data.password",
  "auth.data.work",
  "auth.data.messages",
] as const;

/** What the consent is about (R4). It says what the simulation stores and promises nothing. */
export default function DataSheet({ close }: { close: () => void }) {
  return (
    <Sheet open onOpenChange={(open) => !open && close()}>
      <SheetContent
        title={en["auth.data.title"]}
        description={en["auth.data.intro"]}
      >
        <ul className="grid list-disc gap-3 pl-5">
          {FACTS.map((key) => (
            <li key={key}>{en[key]}</li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
