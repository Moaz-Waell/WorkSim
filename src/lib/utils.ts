import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** Teaches tailwind-merge the utilities that src/styles adds to Tailwind. */
const twMerge = extendTailwindMerge<"type">({
  extend: {
    theme: {
      radius: ["pill"],
      shadow: ["elev-1", "elev-2", "elev-3", "elev-drag"],
    },
    classGroups: { type: [{ type: [() => true] }] },
  },
});

/** Join class names; when Tailwind classes conflict, the last one wins. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
