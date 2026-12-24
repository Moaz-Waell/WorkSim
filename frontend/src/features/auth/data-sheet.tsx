"use client";

import { useRef } from "react";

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
  // On the text, and not on "Close": its tooltip would take the first Escape.
  const list = useRef<HTMLUListElement>(null);
  return (
    <Sheet open onOpenChange={(open) => !open && close()}>
      <SheetContent
        title={en["auth.data.title"]}
        description={en["auth.data.intro"]}
        initialFocus={list}
      >
        <ul
          ref={list}
          tabIndex={-1}
          className="grid list-disc outline-none gap-3 pl-5"
        >
          {FACTS.map((key) => (
            <li key={key}>{en[key]}</li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
