import { clsx, type ClassValue } from "clsx";

import { mergeClasses } from "./class-groups";

/** Join class names; when Tailwind classes conflict, the last one wins. */
export function cn(...inputs: ClassValue[]): string {
  return mergeClasses(clsx(inputs));
}
