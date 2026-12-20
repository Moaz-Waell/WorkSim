import Link from "next/link";

import { buttonStyles } from "@/components/ui/button-styles";
import { ANCHORS } from "@/content/landing";
import { en } from "@/content/strings/en";
import { Wordmark } from "@/design/glyphs/brand";

import { CONTENT, textLink } from "./section";
import { StartLink } from "./start-link";
import { StickyBar } from "./sticky-bar";

const LINKS = [
  { to: ANCHORS.story, label: en["landing.nav.story"] },
  { to: ANCHORS.evidence, label: en["landing.nav.recruiters"] },
  { to: ANCHORS.metrics, label: en["landing.nav.metrics"] },
];

/** Section 1 of S-01. Safari needs the tabIndex to reach a link with Tab. */
export function LandingHeader() {
  return (
    <StickyBar>
      <div className={`${CONTENT} flex h-13 items-center gap-8`}>
        <Link
          href="/"
          prefetch={false}
          tabIndex={0}
          className="inline-flex rounded-sm"
        >
          <Wordmark />
        </Link>
        <nav aria-label={en["nav.label"]} className="max-lg:hidden">
          <ul className="flex gap-6">
            {LINKS.map(({ to, label }) => (
              <li key={to}>
                <a
                  href={`#${to}`}
                  tabIndex={0}
                  className={textLink("inline-block py-1")}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/sign-in"
            prefetch={false}
            tabIndex={0}
            className={buttonStyles({ variant: "ghost" })}
          >
            {en["action.signIn"]}
          </Link>
          <StartLink className="max-md:hidden" />
        </div>
      </div>
    </StickyBar>
  );
}
