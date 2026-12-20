import Link from "next/link";

import { ThemeToggle } from "@/components/patterns/theme-toggle";
import { en } from "@/content/strings/en";

import { CONTENT, textLink } from "./section";

const LINKS = [
  { href: "/sign-in", label: en["action.signIn"] },
  { href: "/register", label: en["action.register"] },
];

/** Section 8 of S-01. The link to `/methodology` joins with that page (P9.2, FU-027). */
export function LandingFooter() {
  return (
    <footer className="border-t border-line-strong bg-surface">
      <div
        className={`${CONTENT} flex flex-wrap items-center gap-x-8 gap-y-4 py-6`}
      >
        <p className="max-w-none flex-1 basis-80 text-ink-muted">
          {en["landing.footer"]}
        </p>
        <ul className="flex gap-6">
          {LINKS.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                prefetch={false}
                tabIndex={0}
                className={textLink("inline-block py-1")}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <ThemeToggle />
      </div>
    </footer>
  );
}
