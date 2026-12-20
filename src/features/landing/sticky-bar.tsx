"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { z } from "@/design/z";

/** Without a surface at the top of the page; with one, and a hairline, once it covers text. */
export function StickyBar({ children }: { children: ReactNode }) {
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const update = () =>
      bar.current?.toggleAttribute("data-scrolled", window.scrollY > 0);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <header
      ref={bar}
      style={{ zIndex: z.topbar }}
      className="sticky top-0 border-b border-transparent data-scrolled:border-line-strong data-scrolled:bg-surface"
    >
      {children}
    </header>
  );
}
