import { DesktopIcon } from "@phosphor-icons/react/dist/ssr/Desktop";
import { MoonStarsIcon } from "@phosphor-icons/react/dist/ssr/MoonStars";
import { SunDimIcon } from "@phosphor-icons/react/dist/ssr/SunDim";

import { ThemeToggleButton } from "./theme-toggle-button";

/** Cycles System → Light → Dark. The icons are drawn on the server and cost no script. */
export function ThemeToggle() {
  return (
    <ThemeToggleButton
      icons={
        // CSS picks the icon from <html>, so it is right before React loads.
        <>
          <DesktopIcon className="hidden [[data-theme-source=system]_&]:block" />
          <SunDimIcon className="hidden [.light[data-theme-source=account]_&]:block" />
          <MoonStarsIcon className="hidden [.dark[data-theme-source=account]_&]:block" />
        </>
      }
    />
  );
}
