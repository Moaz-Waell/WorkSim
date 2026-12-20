import Link from "next/link";

import { buttonStyles, type ButtonSize } from "@/components/ui/button-styles";
import { en } from "@/content/strings/en";
import { cn } from "@/lib/utils";

interface StartLinkProps {
  size?: ButtonSize;
  className?: string;
}

/** The one thing that the landing page asks for. */
export function StartLink({ size, className }: StartLinkProps) {
  return (
    <Link
      href="/register"
      prefetch={false}
      tabIndex={0}
      className={cn(buttonStyles({ size }), className)}
    >
      {en["action.startFirstSprint"]}
    </Link>
  );
}
