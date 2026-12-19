"use client";

import { useEffect } from "react";

import { connectTheme } from "@/lib/theme/theme";

/** Keeps <html> in step with the theme and motion settings after the inline script. */
export function ThemeSync() {
  useEffect(() => connectTheme(), []);
  return null;
}
