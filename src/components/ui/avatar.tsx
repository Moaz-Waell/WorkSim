import { Avatar as Radix } from "radix-ui";

import { cn } from "@/lib/utils";

const SIZES = { sm: "size-6", md: "size-8", lg: "size-10" };

/** First letters of the first and last name. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0]!, words.at(-1)!] : words;
  return picked.map((word) => [...word][0]!.toLocaleUpperCase()).join("");
}

interface AvatarProps {
  name: string;
  /** Initials show while the photo loads, and when there is none. */
  src?: string;
  size?: keyof typeof SIZES;
  /** Set when the name is written next to it, so that it is not read twice. */
  decorative?: boolean;
}

export function Avatar({
  name,
  src,
  size = "md",
  decorative = false,
}: AvatarProps) {
  return (
    <Radix.Root
      {...(decorative
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": name })}
      className={cn(
        "inline-grid shrink-0 place-items-center overflow-hidden rounded-pill border border-line-strong bg-primary-soft text-primary-soft-fg",
        SIZES[size],
      )}
    >
      {src && (
        <Radix.Image src={src} alt="" className="size-full object-cover" />
      )}
      <Radix.Fallback
        className={size === "sm" ? "type-mono-sm" : "type-body-strong"}
      >
        {initialsOf(name)}
      </Radix.Fallback>
    </Radix.Root>
  );
}
